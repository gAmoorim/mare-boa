class ErroHttp extends Error {
    constructor(status, mensagem, extras = {}) {
        super(mensagem)
        this.status = status;
        this.extras = extras;
    }
}

function responderErro(res, erro) {
    if (erro instanceof ErroHttp) {
        return res.status(erro.status).json({ erro: erro.message, ... erro.extras})
    }
    console.error(erro)
    return res.status(500).json({ erro: 'Erro interno do servidor'})
}

module.exports = { ErroHttp, responderErro}