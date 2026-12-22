const bcrypt = require('bcrypt');
const { queryBuscarUsuarioPorId, queryAtualizarNome, queryAtualizarSenha, queryExcluirUsuario} = require('../database/querys/queryUsuarios');
const { validarCodigo } = require('../services/codigoService');
const { definirCookieSessao, limparCookieSessao } = require('../utils/cookieUtil');
const { ErroHttp, responderErro } = require('../utils/erroHttpUtil');
const { gerarToken, dadosPublicos } = require('../utils/tokenUtil');
const { senhaValida } = require('../utils/validacaoUtil');

// Quem tem senha confirma com ela; contas só com Google confirmam com o código por email
async function confirmarIdentidade(usuario, {senha, codigo}) {
    if (usuario.senha_hash) {
      if (typeof senha !== 'string' || !senha) throw new ErroHttp(400, 'Informe a senha atual');
      if (!(await bcrypt.compare(senha, usuario.senha_hash))) throw new ErroHttp(401, 'Senha incorreta');
      return;
    }

    const codigoTexto = String(codigo ?? '')
    if ((!/^\d{6}$/.test(codigoTexto))) {
        throw new ErroHttp(400, 'Informe o código enviado por email (peça em /auth/reenviar-codigo com finalidade login_google)');
    }
    await validarCodigo(usuario.id, 'login_google', codigoTexto)
}

async function controllerAtualizarMeusDados(req ,res) {
    try {
        const nome = req.body?.nome;
        if (typeof nome !== 'string' || nome.trim().length === 0 || nome.trim().length > 100) {
            throw new ErroHttp(404, 'Nome inválido')          
        }

        const usuario = await queryAtualizarNome(req.usuario.id, nome.trim())
        if (!usuario) throw new ErroHttp(404, 'Usuário não encontrado')

        // Token novo, para o nome dentro dele não ficar desatualizado
        definirCookieSessao(res, gerarToken(usuario));
        return res.status(200).json({ usuario: dadosPublicos(usuario) });    
    } catch (erro) {
        return responderErro(res, erro);
    }
}

async function controllerDefinirSenha(req, res) {
    try {
        const { senha_atual, nova_senha, codigo } = req.body ?? {}
        if (!senhaValida(nova_senha)) throw new ErroHttp(400, 'A senha deve ter de 8 a 72 caracteres');

        const usuario = await queryBuscarUsuarioPorId(req.usuario.id);
        if (!usuario) throw new ErroHttp(404, 'Usuário não encontrado');

        await confirmarIdentidade(usuario, { senha: senha_atual, codigo });
        await queryAtualizarSenha(usuario.id, await bcrypt.hash(nova_senha, 10));

        const atualizado = await queryBuscarUsuarioPorId(usuario.id);
        definirCookieSessao(res, gerarToken(atualizado));

        return res.status(200).json({ mensagem: 'Senha atualizada com sucesso' });
    } catch (erro) {
        return responderErro(res, erro)
    }
}

async function controllerExcluirConta(req, res) {
  try {
    const { senha, codigo } = req.body ?? {};

    const usuario = await queryBuscarUsuarioPorId(req.usuario.id);
    if (!usuario) throw new ErroHttp(404, 'Usuário não encontrado');

    await confirmarIdentidade(usuario, { senha, codigo });
    await queryExcluirUsuario(usuario.id); // alertas e códigos saem em cascata

    limparCookieSessao(res);
    return res.status(204).send();
  } catch (erro) {
    return responderErro(res, erro);
  }
}

async function controllerObterMeusDados(req, res) {
    try {
        const usuario = await queryBuscarUsuarioPorId(req.usuario.id)
        if (!usuario) return res.status(404).json({ erro: 'Usuário não encontrado' });

        res.set('Cache-Control', 'no-store')
        return res.status(200).json({
            ...dadosPublicos(usuario),
            tem_senha: Boolean(usuario.senha_hash),
            tem_google: Boolean(usuario.google_id)
        })
    } catch (erro) {
        return responderErro(res, erro);
    }
}

module.exports = 
{
  controllerObterMeusDados,
  controllerAtualizarMeusDados,
  controllerDefinirSenha,
  controllerExcluirConta
}