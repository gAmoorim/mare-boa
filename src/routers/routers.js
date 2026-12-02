const express = require('express')
const { controllerListarEsportes } = require('../controllers/controllerEsportes');
const { controllerStatusSistema } = require('../controllers/controllerStatus');
const { controllerAtualizarPrevisoes, controllerRecalcularNotas } = require('../controllers/controllerJobs');
const { middlewareSegredoJob } = require('../middlewares/middlewareSegredoJob');
const { controllerListarPraias, controllerPrevisaoPraia, controllerMelhorJanela, controllerPrevisaoSemana, controllerObterPraia, controllerCompararPraias } = require('../controllers/controllerPraias');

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

module.exports = routers