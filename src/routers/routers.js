const express = require('express')
const { Router } = require('express');
const { controllerListarEsportes } = require('../controllers/controllerEsportes');
const { controllerStatusSistema } = require('../controllers/controllerStatus');
const { controllerAtualizarPrevisoes } = require('../controllers/controllerJobs');
const { middlewareSegredoJob } = require('../middlewares/middlewareSegredoJob');

const routers = express()

routers.get('/esportes', controllerListarEsportes);
routers.get('/status', controllerStatusSistema);
routers.post('/jobs/atualizar', middlewareSegredoJob, controllerAtualizarPrevisoes);


module.exports = routers