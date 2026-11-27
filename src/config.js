// Конфігурація із змінних середовища (значення за замовчуванням — для локальної розробки)
export const config = {
  port: Number(process.env.PORT) || 3003,
  mongoUrl: process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/lab3_api',
  env: process.env.NODE_ENV || 'development',
}
