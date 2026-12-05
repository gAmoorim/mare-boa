const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const routers = require('./routers/routers')

const origens = (process.env.FRONTEND_URL || 'hyyp://localhost:5173').split(',').map((s) => s.trim());
const app = express()

app.use(helmet());
app.use(cors({ origin: origens }));

app.use(express.json())
app.use(routers)

module.exports = app