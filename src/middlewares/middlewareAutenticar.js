const jwt = require('jsonwebtoken')

function middlewareAutenticar(req, res, next) {
    const [tipo, token] = (req.get('authorization') ?? '').split(' ');
    if (tipo !== 'Bearer' || !token) {
        return res.status(401).json({ erro: 'Token não informado'})
    }

    try {
        const dados = jwt.verify(token, process.env.JWT_SECRET, {algorithms: ['HS256']});
        req.usuario = { id: dados.id, nome: dados.nome, tipo: dados.tipo }
        return next()
    } catch{
        return res.status(401).json({ erro: 'Token inválido ou expirado' });
    }
}

module.exports = { middlewareAutenticar }