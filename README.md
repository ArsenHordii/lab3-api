# Study Tracker API — лабораторна робота №3 «Основи серверної логіки»

Дисципліна: Web-базовані інтелектуальні додатки та сервіси. Виконав: Гордій А. А.

REST API трекера навчальних завдань на **Node.js + Express 5** з базою даних **MongoDB** (Mongoose),
специфікацією **OpenAPI 3.0** (Swagger UI) та автотестами **Postman** (запуск через Newman).

## Можливості
- Ресурси `subjects` (дисципліни) і `tasks` (завдання) з посиланням `task.subject → subject._id`
- CRUD, фільтрація (`status`, `priority`, `subject`, `q`, `from`, `to`), сортування, пагінація
- Агрегована статистика (`$facet`, `$group`, `$lookup`)
- Валідація даних Mongoose, єдиний формат помилок, коди 400/404/409
- Журнал запитів із часом відповіді

## Запуск
```bash
npm install
cp .env.example .env      # налаштування PORT, MONGO_URL
npm run seed              # початкові дані
npm start                 # http://localhost:3003/api
```
Документація: http://localhost:3003/api/docs · специфікація: `openapi.yaml` (`npm run lint:api`).

## Тестування (Postman)
Колекція `postman/study-tracker.postman_collection.json` і оточення `postman/local.postman_environment.json`
імпортуються в Postman або запускаються з консолі:
```bash
npm run test:api          # Newman + HTML-звіт у reports/newman-report.html
```

## Структура
```
src/
  app.js, server.js, config.js
  models/        Subject.js, Task.js
  controllers/   subjects.js, tasks.js
  routes/        index.js
  middleware/    errors.js, logger.js
openapi.yaml     специфікація OpenAPI 3.0.3
postman/         колекція та оточення Postman
scripts/         seed.js, build-postman.mjs
```
