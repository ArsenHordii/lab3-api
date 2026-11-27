// Початкові дані: npm run seed
import mongoose from 'mongoose'
import { config } from '../src/config.js'
import Subject from '../src/models/Subject.js'
import Task from '../src/models/Task.js'

const day = (n) => new Date(Date.now() + n * 86400000)

await mongoose.connect(config.mongoUrl)
await Promise.all([Subject.deleteMany({}), Task.deleteMany({})])
await Promise.all([Subject.syncIndexes(), Task.syncIndexes()])

const [web, db, qa, arch, sec] = await Subject.insertMany([
  { name: 'Web-додатки', teacher: 'Мельник В. Д.', credits: 5, semester: 7 },
  { name: 'Бази даних', credits: 4, semester: 5 },
  { name: 'Якість ПЗ', credits: 4, semester: 7 },
  { name: 'Архітектура ПЗ', credits: 5, semester: 6 },
  { name: 'Безпека ПЗ', credits: 3, semester: 7 },
])

const tasks = await Task.insertMany([
  { title: 'Лабораторна №3: REST API та OpenAPI', subject: web._id, deadline: day(4), priority: 'high', status: 'in_progress', description: 'Express + MongoDB, Swagger UI, тести Postman.' },
  { title: 'Лабораторна №2: інтерактивний інтерфейс', subject: web._id, deadline: day(-3), priority: 'medium', status: 'done' },
  { title: 'Нормалізація схеми БД до 3НФ', subject: db._id, deadline: day(3), priority: 'high', status: 'todo' },
  { title: 'Індекси в MongoDB', subject: db._id, deadline: day(9), priority: 'low', status: 'todo' },
  { title: 'Тест-кейси для модуля авторизації', subject: qa._id, deadline: day(-1), priority: 'high', status: 'todo' },
  { title: 'Діаграма класів UML', subject: arch._id, deadline: day(12), priority: 'medium', status: 'in_progress' },
  { title: 'Аналіз вразливостей OWASP Top 10', subject: sec._id, deadline: day(7), priority: 'medium', status: 'todo' },
  { title: 'Конспект: патерни проєктування', subject: arch._id, deadline: day(-6), priority: 'low', status: 'done' },
])

console.log(`База ${mongoose.connection.name}: дисциплін — 5, завдань — ${tasks.length}`)
await mongoose.disconnect()
