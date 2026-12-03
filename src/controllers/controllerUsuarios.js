const { queryBuscarUsuarioPorId } = require('../database/querys/queryUsuarios');
const { responderErro } = require('../utils/erroHttpUtil');
const { dadosPublicos } = require('../utils/tokenUtil');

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

module.exports = { controllerObterMeusDados }