const bcrypt = require('bcrypt')
const {
    queryBuscarUsuarioPorEmail,
    queryBuscarUsuarioPorGoogleId, queryCriarUsuarioGoogle,
    queryCriarUsuario, queryVincularGoogle,
    queryMarcarEmailVerificado, queryIncrementarVersaoToken,
    queryAtualizarSenha
} = require('../database/querys/queryUsuarios')
const { criarEEnviarCodigo, podeReenviar, validarCodigo } = require('../services/codigoService');
const { ErroHttp, responderErro } = require('../utils/erroHttpUtil');
const { gerarToken, dadosPublicos } = require('../utils/tokenUtil');
const { normalizarEmail, emailValido, senhaValida } = require('../utils/validacaoUtil');
const { verificarIdTokenGoogle } = require('../services/googleService')
const { definirCookieSessao, limparCookieSessao } = require('../utils/cookieUtil');

// Hash de mentira, gerado uma vez: faz o login gastar o mesmo tempo
// quando o email não existe, para não revelar quais emails estão cadastrados
const HASH_FALSO = bcrypt.hashSync('senha-falsa-para-igualar-o-tempo', 10)

async function controllerRegistrarUsuario(req, res) {
    try {
        const { nome, senha } = req.body ?? {};
        const email = normalizarEmail(req.body?.email);

        if (!nome || !email || !senha) throw new ErroHttp(400, 'Informe nome, email e senha')
        if (typeof nome !== 'string' || nome.trim().length === 0 || nome.trim().length > 100) {
            throw new ErroHttp(400, 'Nome inválido');
        }
        if (!emailValido(email)) throw new ErroHttp(400, 'Email inválido');
        if (!senhaValida(senha)) throw new ErroHttp(400, 'A senha deve ter de 8 a 72 caracteres')
        
        if (await queryBuscarUsuarioPorEmail(email)) throw new ErroHttp(409, 'Email já cadastrado')    
        
        const senha_hash = await bcrypt.hash(senha, 10)

        let usuario;
        try {
            usuario = await queryCriarUsuario({ nome: nome.trim(), email, senha_hash })
        } catch (erro) {
            if (erro.code === '23505') throw new ErroHttp(409, 'Email já cadastrado')
            throw erro;    
        }

        // Se o envio falhar, a conta já existe e o usuário pede um novo código
        let codigoEnviado = true;
        try {
            await criarEEnviarCodigo(usuario, 'verificar_email');
        } catch (erro) {
          console.error(erro);
          codigoEnviado = false;
        }

        return res.status(201).json({ usuario: dadosPublicos(usuario), codigo_enviado: codigoEnviado })
    } catch (erro) {
        return responderErro(res, erro)
    }
}

async function controllerVerificarEmail(req, res) {
    try {
        const email = normalizarEmail(req.body?.email);
        const codigo = String(req.body?.codigo ?? '');

        if (!email || !codigo) throw new ErroHttp(400, 'Informe email e código');
        if (!/^\d{6}$/.test(codigo)) throw new ErroHttp(400, 'Código inválido ou expirado');

        const usuario = await queryBuscarUsuarioPorEmail(email)
        if (!usuario) throw new ErroHttp(400, 'Código inválido ou expirado');
        if (usuario.email_verificado) throw new ErroHttp(400, 'Email já verificado');

        await validarCodigo(usuario.id, 'verificar_email', codigo)
        await queryMarcarEmailVerificado(usuario.id)

        const verificado = { ...usuario, email_verificado: true };
        definirCookieSessao(res, gerarToken(verificado))
        return res.status(200).json({ usuario: dadosPublicos(verificado) });
    } catch (erro) {
        return responderErro(res, erro)
    }
}

async function controllerReenviarCodigo(req, res) {
  try {
    const email = normalizarEmail(req.body?.email);
    const { finalidade } = req.body ?? {};

    if (!email || !finalidade) throw new ErroHttp(400, 'Informe email e finalidade');
    // 'redefinir_senha' entra na próxima parte
    if (!['verificar_email', 'login_google'].includes(finalidade)) {
      throw new ErroHttp(400, 'Finalidade inválida');
    }

    const usuario = await queryBuscarUsuarioPorEmail(email);
    const elegivel = usuario && (finalidade === 'verificar_email'
      ? !usuario.email_verificado
      : Boolean(usuario.google_id));

    if (elegivel && (await podeReenviar(usuario.id, finalidade))) {
      try {
        await criarEEnviarCodigo(usuario, finalidade);
      } catch (erro) {
        console.error(erro);
      }
    }

    // Resposta sempre igual, para não revelar se o email existe
    return res.status(200).json({ mensagem: 'Se o email estiver cadastrado, enviamos um novo código' });
  } catch (erro) {
    return responderErro(res, erro);
  }
}

async function controllerLogin(req, res) {
  try {
    const { senha } = req.body ?? {};
    const email = normalizarEmail(req.body?.email);

    if (!email || !senha || typeof senha !== 'string') throw new ErroHttp(400, 'Informe email e senha');

    const usuario = await queryBuscarUsuarioPorEmail(email);
    if (!usuario) {
      await bcrypt.compare(senha, HASH_FALSO);
      throw new ErroHttp(401, 'Email ou senha inválidos');
    }

    if (!usuario.senha_hash) {
      throw new ErroHttp(400, 'Esta conta foi criada com o Google. Entre com o Google ou defina uma senha');
    }

    if (!(await bcrypt.compare(senha, usuario.senha_hash))) {
      throw new ErroHttp(401, 'Email ou senha inválidos');
    }

    // Só revela que falta verificar depois de a senha estar certa
    if (!usuario.email_verificado) {
      throw new ErroHttp(403, 'Email não verificado', { email_nao_verificado: true });
    }

    definirCookieSessao(res, gerarToken(usuario));
    return res.status(200).json({ usuario: dadosPublicos(usuario) });
  } catch (erro) {
    return responderErro(res, erro);
  }
}

async function controllerLoginGoogle(req, res) {
  try {
    const idToken = req.body?.id_token;
    if (!idToken || typeof idToken !== 'string') throw new ErroHttp(400, 'Informe o id_token do Google');

    const dados = await verificarIdTokenGoogle(idToken);
    if (!dados || !dados.sub || !dados.email) throw new ErroHttp(401, 'Token do Google inválido');
    if (dados.email_verified !== true) throw new ErroHttp(401, 'O email da conta Google não está verificado');

    const email = normalizarEmail(dados.email);
    const nome = String(dados.name || email.split('@')[0]).trim().slice(0, 100);

    let usuario = await queryBuscarUsuarioPorGoogleId(dados.sub);

    if (!usuario) {
      const porEmail = await queryBuscarUsuarioPorEmail(email);

      if (porEmail) {
        if (porEmail.google_id && porEmail.google_id !== dados.sub) {
          throw new ErroHttp(409, 'Este email já está vinculado a outra conta Google');
        }
        await queryVincularGoogle(porEmail.id, dados.sub, !porEmail.email_verificado);
        usuario = { ...porEmail, google_id: dados.sub, email_verificado: true };
      } else {
        try {
          usuario = await queryCriarUsuarioGoogle({ nome, email, google_id: dados.sub });
        } catch (erro) {
          if (erro.code === '23505') throw new ErroHttp(409, 'Não foi possível criar a conta. Tente novamente');
          throw erro;
        }
      }
    }

    try {
      await criarEEnviarCodigo(usuario, 'login_google');
    } catch (erro) {
      console.error(erro);
      throw new ErroHttp(502, 'Não foi possível enviar o código. Tente novamente');
    }

    return res.status(200).json({ mensagem: 'Enviamos um código para o seu email', email: usuario.email });
  } catch (erro) {
    return responderErro(res, erro);
  }
}

async function controllerConfirmarCodigoGoogle(req, res) {
  try {
    const email = normalizarEmail(req.body?.email)
    const codigo = String(req.body?.codigo ?? '');

    if (!email || !codigo) throw new ErroHttp(400, 'Informe email e código');
    if (!/^\d{6}$/.test(codigo)) throw new ErroHttp(400, 'Código inválido ou expirado');

    const usuario = await queryBuscarUsuarioPorEmail(email);
    if (!usuario || !usuario.google_id) throw new ErroHttp(400, 'Código inválido ou expirado');

    await validarCodigo(usuario.id, 'login_google', codigo)

    definirCookieSessao(res, gerarToken(usuario));
    return res.status(200).json({ usuario: dadosPublicos(usuario) });
  } catch (erro) {
    return responderErro(res, erro)
  }
}

async function controllerEsqueciSenha(req, res) {
  try {
    const email = normalizarEmail(req.body?.email);
    if (!email || !emailValido(email)) throw new ErroHttp(400, 'Informe um email válido');

    const usuario = await queryBuscarUsuarioPorEmail(email);
    if (usuario && (await podeReenviar(usuario.id, 'redefinir_senha'))) {
      try {
        await criarEEnviarCodigo(usuario, 'redefinir_senha');
      } catch (erro) {
        console.error(erro);
      }
    }

    return res.status(200).json({
      mensagem: 'Se o email estiver cadastrado, enviamos um código para redefinir a senha',
    });
  } catch (erro) {
    return responderErro(res, erro);
  }
}

async function controllerRedefinirSenha(req, res) {
  try {
    const email = normalizarEmail(req.body?.email);
    const codigo = String(req.body?.codigo ?? '');
    const { nova_senha } = req.body ?? {};

    if (!email || !codigo || !nova_senha) throw new ErroHttp(400, 'Informe email, código e nova senha');
    if (!/^\d{6}$/.test(codigo)) throw new ErroHttp(400, 'Código inválido ou expirado');
    // A senha é validada antes de gastar o código
    if (!senhaValida(nova_senha)) throw new ErroHttp(400, 'A senha deve ter de 8 a 72 caracteres');

    const usuario = await queryBuscarUsuarioPorEmail(email);
    if (!usuario) throw new ErroHttp(400, 'Código inválido ou expirado');

    await validarCodigo(usuario.id, 'redefinir_senha', codigo);

    const senha_hash = await bcrypt.hash(nova_senha, 10);
    await queryAtualizarSenha(usuario.id, senha_hash);

    return res.status(200).json({ mensagem: 'Senha redefinida com sucesso' });
  } catch (erro) {
    return responderErro(res, erro);
  }
}

async function controllerSair(req, res) {
  try {
      await queryIncrementarVersaoToken(req.usuario.id);
      limparCookieSessao(res);
      return res.status(204).send();
  } catch (erro) {
    return responderErro(res, erro);
  }
}

module.exports = {
  controllerRegistrarUsuario,
  controllerVerificarEmail,
  controllerReenviarCodigo,
  controllerLogin,
  controllerLoginGoogle,
  controllerConfirmarCodigoGoogle,
  controllerEsqueciSenha,
  controllerRedefinirSenha,
  controllerSair
}