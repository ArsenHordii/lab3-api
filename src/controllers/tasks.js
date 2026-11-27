import mongoose from 'mongoose'
import Task, { PRIORITIES, STATUSES } from '../models/Task.js'
import Subject from '../models/Subject.js'
import { HttpError } from '../middleware/errors.js'

const ALLOWED = ['title', 'description', 'subject', 'deadline', 'priority', 'status']
const pick = (body) => Object.fromEntries(Object.entries(body || {}).filter(([k]) => ALLOWED.includes(k)))

const SORTS = {
  deadline: { deadline: 1 },
  '-deadline': { deadline: -1 },
  createdAt: { createdAt: 1 },
  '-createdAt': { createdAt: -1 },
  title: { title: 1 },
}

async function ensureSubject(id) {
  if (id === undefined) return
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Некоректний ідентифікатор дисципліни')
  if (!(await Subject.exists({ _id: id }))) throw new HttpError(404, 'Вказану дисципліну не знайдено')
}

// GET /api/tasks?status=&priority=&subject=&q=&from=&to=&sort=&page=&limit=
export async function listTasks(req, res) {
  const { status, priority, subject, q, from, to, sort = 'deadline' } = req.query
  const page = Math.max(1, parseInt(req.query.page) || 1)
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10))

  const filter = {}
  if (status) {
    if (!STATUSES.includes(status)) throw new HttpError(400, `Невідомий статус: ${status}`)
    filter.status = status
  }
  if (priority) {
    if (!PRIORITIES.includes(priority)) throw new HttpError(400, `Невідомий пріоритет: ${priority}`)
    filter.priority = priority
  }
  if (subject) {
    if (!mongoose.isValidObjectId(subject)) throw new HttpError(400, 'Некоректний ідентифікатор дисципліни')
    filter.subject = subject
  }
  if (q) filter.title = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' }
  if (from || to) {
    filter.deadline = {}
    if (from) filter.deadline.$gte = new Date(from)
    if (to) filter.deadline.$lte = new Date(to)
  }
  if (!SORTS[sort]) throw new HttpError(400, `Невідоме сортування: ${sort}`)

  const [data, total] = await Promise.all([
    Task.find(filter)
      .sort(SORTS[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('subject', 'name teacher'),
    Task.countDocuments(filter),
  ])
  res.json({ data, page, limit, total, pages: Math.ceil(total / limit) })
}

export async function getTask(req, res) {
  const task = await Task.findById(req.params.id).populate('subject', 'name teacher')
  if (!task) throw new HttpError(404, 'Завдання не знайдено')
  res.json(task)
}

export async function createTask(req, res) {
  const body = pick(req.body)
  await ensureSubject(body.subject)
  const task = await Task.create(body)
  await task.populate('subject', 'name teacher')
  res.status(201).location(`/api/tasks/${task._id}`).json(task)
}

export async function updateTask(req, res) {
  const body = pick(req.body)
  await ensureSubject(body.subject)
  const task = await Task.findByIdAndUpdate(req.params.id, body, {
    returnDocument: 'after',
    runValidators: true,
  }).populate('subject', 'name teacher')
  if (!task) throw new HttpError(404, 'Завдання не знайдено')
  res.json(task)
}

export async function deleteTask(req, res) {
  const task = await Task.findByIdAndDelete(req.params.id)
  if (!task) throw new HttpError(404, 'Завдання не знайдено')
  res.status(204).end()
}

// GET /api/stats — агрегована статистика за статусами, пріоритетами та дисциплінами
export async function getStats(_req, res) {
  const [result] = await Task.aggregate([
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
        bySubject: [
          { $group: { _id: '$subject', count: { $sum: 1 } } },
          { $lookup: { from: 'subjects', localField: '_id', foreignField: '_id', as: 's' } },
          { $project: { _id: 0, subject: { $first: '$s.name' }, count: 1 } },
          { $sort: { count: -1 } },
        ],
        overdue: [
          { $match: { status: { $ne: 'done' }, deadline: { $lt: new Date() } } },
          { $count: 'count' },
        ],
      },
    },
  ])
  const toMap = (arr) => Object.fromEntries(arr.map((x) => [x._id, x.count]))
  const byStatus = toMap(result.byStatus)
  res.json({
    total: result.byStatus.reduce((a, x) => a + x.count, 0),
    byStatus: Object.fromEntries(STATUSES.map((s) => [s, byStatus[s] || 0])),
    byPriority: Object.fromEntries(PRIORITIES.map((p) => [p, toMap(result.byPriority)[p] || 0])),
    bySubject: result.bySubject,
    overdue: result.overdue[0]?.count || 0,
  })
}
