const express = require('express')
const cors = require('cors')
const routers = require('./routers/routers')

const app = express()

app.use(routers)

module.exports = app