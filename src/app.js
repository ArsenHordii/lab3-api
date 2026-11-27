import express from 'express'
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import swaggerUi from 'swagger-ui-express'
import apiRouter from './routes/index.js'
import { requestLogger } from './middleware/logger.js'
import { errorHandler, notFound } from './middleware/errors.js'

const openapi = parse(readFileSync(new URL('../openapi.yaml', import.meta.url), 'utf8'))

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '100kb' }))
app.use(requestLogger)

// Документація OpenAPI: JSON-специфікація та інтерактивний Swagger UI
app.get('/api/openapi.json', (_req, res) => res.json(openapi))
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapi, { customSiteTitle: 'Study Tracker API — документація' }))
app.get('/', (_req, res) => res.redirect('/api/docs'))

app.use('/api', apiRouter)
app.use(notFound)
app.use(errorHandler)

export default app
