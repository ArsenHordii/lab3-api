// Генерує колекцію Postman v2.1 з тестами: node scripts/build-postman.mjs
import { writeFileSync } from 'node:fs'

const req = (name, method, path, { body, tests = [], pre = [] } = {}) => ({
  name,
  event: [
    ...(pre.length ? [{ listen: 'prerequest', script: { type: 'text/javascript', exec: pre } }] : []),
    { listen: 'test', script: { type: 'text/javascript', exec: tests } },
  ],
  request: {
    method,
    header: body ? [{ key: 'Content-Type', value: 'application/json' }] : [],
    ...(body && { body: { mode: 'raw', raw: JSON.stringify(body, null, 2), options: { raw: { language: 'json' } } } }),
    url: {
      raw: `{{baseUrl}}${path}`,
      host: ['{{baseUrl}}'],
      path: path.split('?')[0].split('/').filter(Boolean),
      ...(path.includes('?') && {
        query: path.split('?')[1].split('&').map((kv) => ({ key: kv.split('=')[0], value: kv.split('=')[1] })),
      }),
    },
  },
})

const status = (code) => `pm.test('Статус ${code}', () => pm.response.to.have.status(${code}));`
const errorFormat = [
  "pm.test('Помилка в єдиному форматі', () => {",
  '  const e = pm.response.json().error;',
  "  pm.expect(e).to.have.property('status', pm.response.code);",
  "  pm.expect(e.message).to.be.a('string').and.not.empty;",
  '});',
]

const collection = {
  info: {
    name: 'Study Tracker API — ЛР №3',
    description: 'Тести REST API трекера навчальних завдань. Запуск: npm run test:api (Newman) або імпорт у Postman.',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  event: [
    {
      listen: 'test',
      script: {
        type: 'text/javascript',
        exec: ["pm.test('Час відповіді < 500 мс', () => pm.expect(pm.response.responseTime).to.be.below(500));"],
      },
    },
  ],
  item: [
    {
      name: '1. Сервіс',
      item: [
        req('Health check', 'GET', '/health', {
          tests: [status(200), "pm.test('База даних підключена', () => pm.expect(pm.response.json().db.state).to.eql(1));"],
        }),
        req('OpenAPI специфікація', 'GET', '/openapi.json', {
          tests: [status(200), "pm.test('Версія OpenAPI 3.0.3', () => pm.expect(pm.response.json().openapi).to.eql('3.0.3'));"],
        }),
      ],
    },
    {
      name: '2. Дисципліни',
      item: [
        req('Створити дисципліну', 'POST', '/subjects', {
          pre: ["pm.collectionVariables.set('subjectName', 'Хмарні технології ' + Date.now());"],
          body: { name: '{{subjectName}}', teacher: 'Мельник В. Д.', credits: 4, semester: 8 },
          tests: [
            status(201),
            'const s = pm.response.json();',
            "pm.test('Повернуто _id та назву', () => { pm.expect(s._id).to.match(/^[a-f0-9]{24}$/); pm.expect(s.name).to.eql(pm.collectionVariables.get('subjectName')); });",
            "pm.test('Заголовок Location', () => pm.expect(pm.response.headers.get('Location')).to.eql('/api/subjects/' + s._id));",
            "pm.collectionVariables.set('subjectId', s._id);",
          ],
        }),
        req('Дубль назви → 409', 'POST', '/subjects', {
          body: { name: '{{subjectName}}' },
          tests: [status(409), ...errorFormat],
        }),
        req('Невалідні дані → 400', 'POST', '/subjects', {
          body: { name: 'A', credits: 20 },
          tests: [
            status(400),
            ...errorFormat,
            "pm.test('Деталі по полях name і credits', () => { const f = pm.response.json().error.details.map(d => d.field); pm.expect(f).to.include.members(['name', 'credits']); });",
          ],
        }),
        req('Список дисциплін', 'GET', '/subjects', {
          tests: [
            status(200),
            "pm.test('Масив містить створену дисципліну з taskCount', () => { const s = pm.response.json().find(x => x._id === pm.collectionVariables.get('subjectId')); pm.expect(s).to.be.an('object'); pm.expect(s.taskCount).to.eql(0); });",
          ],
        }),
        req('Отримати дисципліну', 'GET', '/subjects/{{subjectId}}', { tests: [status(200)] }),
        req('Оновити дисципліну (PATCH)', 'PATCH', '/subjects/{{subjectId}}', {
          body: { credits: 5 },
          tests: [status(200), "pm.test('Кредити оновлено до 5', () => pm.expect(pm.response.json().credits).to.eql(5));"],
        }),
        req('Некоректний id → 400', 'GET', '/subjects/123', { tests: [status(400), ...errorFormat] }),
        req('Неіснуюча дисципліна → 404', 'GET', '/subjects/000000000000000000000000', { tests: [status(404), ...errorFormat] }),
      ],
    },
    {
      name: '3. Завдання',
      item: [
        req('Створити завдання', 'POST', '/tasks', {
          body: { title: 'Розгорнути API на Render', subject: '{{subjectId}}', deadline: '2026-12-20', priority: 'high' },
          tests: [
            status(201),
            'const t = pm.response.json();',
            "pm.test('Значення за замовчуванням status = todo', () => pm.expect(t.status).to.eql('todo'));",
            "pm.test('Дисципліну підставлено (populate)', () => pm.expect(t.subject.name).to.eql(pm.collectionVariables.get('subjectName')));",
            "pm.collectionVariables.set('taskId', t._id);",
          ],
        }),
        req('Завдання з неіснуючою дисципліною → 404', 'POST', '/tasks', {
          body: { title: 'Тест', subject: '000000000000000000000000', deadline: '2026-12-20' },
          tests: [status(404), ...errorFormat],
        }),
        req('Валідація завдання → 400', 'POST', '/tasks', {
          body: { title: 'Ок', subject: '{{subjectId}}', priority: 'urgent' },
          tests: [
            status(400),
            ...errorFormat,
            "pm.test('Помилки для title, deadline, priority', () => { const f = pm.response.json().error.details.map(d => d.field); pm.expect(f).to.include.members(['title', 'deadline', 'priority']); });",
          ],
        }),
        req('Список із фільтром і пагінацією', 'GET', '/tasks?status=todo&sort=deadline&page=1&limit=3', {
          tests: [
            status(200),
            'const r = pm.response.json();',
            "pm.test('Структура сторінки', () => pm.expect(r).to.include.all.keys('data', 'page', 'limit', 'total', 'pages'));",
            "pm.test('Не більше 3 елементів', () => pm.expect(r.data.length).to.be.at.most(3));",
            "pm.test('Усі зі статусом todo', () => r.data.forEach(t => pm.expect(t.status).to.eql('todo')));",
            "pm.test('Відсортовано за дедлайном', () => { const d = r.data.map(t => t.deadline); pm.expect(d).to.eql([...d].sort()); });",
          ],
        }),
        req('Фільтр за дисципліною', 'GET', '/tasks?subject={{subjectId}}', {
          tests: [status(200), "pm.test('Знайдено 1 завдання дисципліни', () => pm.expect(pm.response.json().total).to.eql(1));"],
        }),
        req('Отримати завдання', 'GET', '/tasks/{{taskId}}', {
          tests: [status(200), "pm.test('Правильний id', () => pm.expect(pm.response.json()._id).to.eql(pm.collectionVariables.get('taskId')));"],
        }),
        req('Змінити статус (PATCH)', 'PATCH', '/tasks/{{taskId}}', {
          body: { status: 'in_progress' },
          tests: [status(200), "pm.test('Статус in_progress', () => pm.expect(pm.response.json().status).to.eql('in_progress'));"],
        }),
        req('Невідомий статус у фільтрі → 400', 'GET', '/tasks?status=archived', { tests: [status(400), ...errorFormat] }),
        req('Видалити дисципліну із завданнями → 409', 'DELETE', '/subjects/{{subjectId}}', { tests: [status(409), ...errorFormat] }),
        req('Видалити завдання', 'DELETE', '/tasks/{{taskId}}', { tests: [status(204)] }),
        req('Видалене завдання → 404', 'GET', '/tasks/{{taskId}}', { tests: [status(404), ...errorFormat] }),
      ],
    },
    {
      name: '4. Статистика та очищення',
      item: [
        req('Статистика', 'GET', '/stats', {
          tests: [
            status(200),
            'const s = pm.response.json();',
            "pm.test('Сума за статусами дорівнює total', () => pm.expect(s.byStatus.todo + s.byStatus.in_progress + s.byStatus.done).to.eql(s.total));",
          ],
        }),
        req('Видалити дисципліну (force)', 'DELETE', '/subjects/{{subjectId}}?force=true', { tests: [status(204)] }),
        req('Неіснуючий маршрут → 404', 'GET', '/unknown', { tests: [status(404), ...errorFormat] }),
      ],
    },
  ],
  variable: [
    { key: 'subjectId', value: '' },
    { key: 'subjectName', value: '' },
    { key: 'taskId', value: '' },
  ],
}

const environment = {
  name: 'Study Tracker — local',
  values: [{ key: 'baseUrl', value: 'http://localhost:3003/api', enabled: true }],
}

writeFileSync('postman/study-tracker.postman_collection.json', JSON.stringify(collection, null, 2))
writeFileSync('postman/local.postman_environment.json', JSON.stringify(environment, null, 2))
const count = collection.item.reduce((a, f) => a + f.item.length, 0)
console.log(`Колекцію збережено: ${count} запитів у ${collection.item.length} папках`)
