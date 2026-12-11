const { env } = require('./config/env')
const { sequelize } = require('./models')
const app = require('./app')

async function start() {
  try {
    await sequelize.authenticate()
    console.log('MySQL connection established successfully.')

    app.listen(env.port, () => {
      console.log(`EduManage API server running on http://localhost:${env.port}`)
    })
  } catch (err) {
    console.error('Failed to start server:', err.message)
    process.exit(1)
  }
}

start()
