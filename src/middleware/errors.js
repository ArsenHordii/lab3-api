import mongoose from 'mongoose'

// Помилка з HTTP-статусом, яку можна кинути з будь-якого контролера
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message)
    this.status = status
    this.details = details
  }
}

// Перевірка параметра :id на коректний ObjectId
export function validateId(req, _res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return next(new HttpError(400, `Некоректний ідентифікатор: ${req.params.id}`))
  }
  next()
}

export function notFound(req, _res, next) {
  next(new HttpError(404, `Маршрут ${req.method} ${req.originalUrl} не знайдено`))
}

// Єдиний формат відповіді з помилкою: { error: { status, message, details? } }
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let status = err.status || 500
  let message = err.message
  let details = err.details

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400
    message = 'Помилка валідації даних'
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }))
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400
    message = `Некоректне значення поля ${err.path}`
  } else if (err.code === 11000) {
    status = 409
    message = `Запис із таким значенням вже існує: ${JSON.stringify(err.keyValue)}`
  } else if (err.type === 'entity.parse.failed') {
    status = 400
    message = 'Некоректний JSON у тілі запиту'
  }

  if (status >= 500) console.error(err)
  res.status(status).json({ error: { status, message, ...(details && { details }) } })
}
