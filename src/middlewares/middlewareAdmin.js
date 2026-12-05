const { queryBuscarUsuarioPorId } = require('../database/querys/queryUsuarios')

async function middlewareAdmin(req, res, next) {
    try {
        const usuario = await queryBuscarUsuarioPorId(req.usuario.id);
        if (!usuario || usuario.tipo !== 'admin') {
            return res.status(403).json({ erro: 'Acesso restrito a administradores' });
        }
        return next();
    } catch (erro) {
        console.error(erro);
        return res.status(500).json({ erro: 'Erro interno do servidor'})
    }
}

module.exports = { middlewareAdmin }