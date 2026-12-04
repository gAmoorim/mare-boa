const express = require('express')
const { controllerListarEsportes } = require('../controllers/controllerEsportes');
const { controllerStatusSistema } = require('../controllers/controllerStatus');
const { controllerAtualizarPrevisoes, controllerRecalcularNotas, controllerProcessarAlertas } = require('../controllers/controllerJobs');
const { middlewareSegredoJob } = require('../middlewares/middlewareSegredoJob');
const { controllerListarPraias, controllerPrevisaoPraia, controllerMelhorJanela, controllerPrevisaoSemana, controllerObterPraia, controllerCompararPraias } = require('../controllers/controllerPraias');
const { controllerRegistrarUsuario, controllerVerificarEmail, controllerReenviarCodigo, controllerLogin, controllerLoginGoogle, controllerConfirmarCodigoGoogle, controllerRedefinirSenha, controllerEsqueciSenha } = require('../controllers/controllerAuth');
const { controllerObterMeusDados, controllerAtualizarMeusDados, controllerDefinirSenha, controllerExcluirConta } = require('../controllers/controllerUsuarios');
const { middlewareAutenticar } = require('../middlewares/middlewareAutenticar');
const {
  controllerCriarAlerta, controllerListarAlertas, controllerAtualizarAlerta,
  controllerAlternarAlerta, controllerExcluirAlerta, controllerDescadastrarAlerta,
} = require('../controllers/controllerAlertas');

const routers = express()

routers.get('/esportes', controllerListarEsportes);
routers.get('/status', controllerStatusSistema);
routers.post('/jobs/atualizar', middlewareSegredoJob, controllerAtualizarPrevisoes);
routers.post('/jobs/recalcular-notas', middlewareSegredoJob, controllerRecalcularNotas);
routers.get('/praias', controllerListarPraias);
routers.get('/praias/:slug/previsao', controllerPrevisaoPraia);
routers.get('/praias/:slug/janela', controllerMelhorJanela);
routers.get('/praias/:slug/semana', controllerPrevisaoSemana);
routers.get('/praias/:slug', controllerObterPraia)
routers.get('/comparar', controllerCompararPraias)

routers.post('/login', controllerLogin);
routers.post('/usuarios/registro', controllerRegistrarUsuario);
routers.post('/auth/verificar-email', controllerVerificarEmail);
routers.post('/auth/reenviar-codigo', controllerReenviarCodigo);
routers.get('/usuarios/me', middlewareAutenticar, controllerObterMeusDados);
routers.post('/auth/google', controllerLoginGoogle);
routers.post('/auth/google/confirmar', controllerConfirmarCodigoGoogle);
routers.post('/auth/esqueci-senha', controllerEsqueciSenha);
routers.post('/auth/redefinir-senha', controllerRedefinirSenha);
routers.put('/usuarios/me', middlewareAutenticar, controllerAtualizarMeusDados);
routers.put('/usuarios/me/senha', middlewareAutenticar, controllerDefinirSenha);
routers.delete('/usuarios/me', middlewareAutenticar, controllerExcluirConta);

routers.post('/jobs/alertas', middlewareSegredoJob, controllerProcessarAlertas);
routers.get('/alertas', middlewareAutenticar, controllerListarAlertas);
routers.post('/alertas', middlewareAutenticar, controllerCriarAlerta);
routers.put('/alertas/:id', middlewareAutenticar, controllerAtualizarAlerta);
routers.patch('/alertas/:id/ativo', middlewareAutenticar, controllerAlternarAlerta);
routers.delete('/alertas/:id', middlewareAutenticar, controllerExcluirAlerta);
routers.get('/alertas/descadastrar/:token', controllerDescadastrarAlerta);

module.exports = routers