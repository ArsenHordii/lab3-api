import mongoose from 'mongoose'
import app from './app.js'
import { config } from './config.js'

await mongoose.connect(config.mongoUrl)
console.log(`MongoDB підключено: ${mongoose.connection.host}/${mongoose.connection.name}`)

const server = app.listen(config.port, () => {
  console.log(`Study Tracker API (${config.env}) слухає http://localhost:${config.port}`)
  console.log(`Документація OpenAPI: http://localhost:${config.port}/api/docs`)
})

// коректне завершення роботи
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    server.close()
    await mongoose.disconnect()
    process.exit(0)
  })
}
