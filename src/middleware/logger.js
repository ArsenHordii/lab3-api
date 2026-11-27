// Журнал запитів: метод, шлях, статус відповіді та час обробки в мілісекундах
export function requestLogger(req, res, next) {
  const start = process.hrtime.bigint()
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6
    const time = new Date().toLocaleTimeString('uk-UA')
    console.log(`${time}  ${req.method.padEnd(6)} ${req.originalUrl}  →  ${res.statusCode}  ${ms.toFixed(1)} ms`)
  })
  next()
}
