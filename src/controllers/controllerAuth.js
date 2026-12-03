const bcrypt = require('bcrypt')
const {
    queryBuscarUsuarioPorEmail,
    queryCriarUsuario,
    queryMarcarEmailVerificado
} = require('../database/querys/queryUsuarios')
const { criarEEnviarCodigo, podeReenviar, validarCodigo } = require('../services/codigoService');
const { ErroHttp, responderErro } = require('../utils/erroHttpUtil');
const { gerarToken, dadosPublicos } = require('../utils/tokenUtil');
const { normalizarEmail, emailValido, senhaValida } = require('../utils/validacaoUtil');

// Hash de mentira, gerado uma vez: faz o login gastar o mesmo tempo
// quando o email não existe, para não revelar quais emails estão cadastrados
const HASH_FALSO = bcrypt.hashSync('senha-falsa-para-igualar-o-tempo', 10)

async function controllerRegistarUsuario(req, res) {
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
    } catch (error) {
        
    }
}