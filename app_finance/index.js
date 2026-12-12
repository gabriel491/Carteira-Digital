const dotenv = require('dotenv')
dotenv.config()

const express = require('express')
const connectToDatabase = require('./src/database/connect')
const routes = require('./modules/express')
const app = express()

app.use(routes)

const PORT = process.env.PORT || 3000

if (require.main === module) {
  connectToDatabase().then(() => {
    app.listen(PORT, () => {
      console.log(`Servidor rodando na porta ${PORT}`)
    })
  }).catch((error) => {
    console.error("Não foi possível iniciar a API:", error.message)
    process.exit(1)
  })
}

module.exports = app
