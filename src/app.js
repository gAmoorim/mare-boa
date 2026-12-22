const express = require('express')
const cookieParser = require('cookie-parser')
const { middlewareOrigem } = require('./middlewares/middlewareOrigem')
const cors = require('cors')
const helmet = require('helmet')
const routers = require('./routers/routers')

const origens = (process.env.FRONTEND_URL || 'http://localhost:5173').split(',').map((s) => s.trim());
const app = express()

app.use(helmet());
app.use(cors({ origin: origens }));
app.use(cookieParser());
app.use(express.json());
app.use(middlewareOrigem);
app.use(routers);

module.exports = app