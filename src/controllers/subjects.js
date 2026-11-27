import Subject from '../models/Subject.js'
import Task from '../models/Task.js'
import { HttpError } from '../middleware/errors.js'

const ALLOWED = ['name', 'teacher', 'credits', 'semester']
const pick = (body) => Object.fromEntries(Object.entries(body || {}).filter(([k]) => ALLOWED.includes(k)))

// GET /api/subjects — список дисциплін із кількістю завдань ($lookup)
export async function listSubjects(_req, res) {
  const subjects = await Subject.aggregate([
    { $lookup: { from: 'tasks', localField: '_id', foreignField: 'subject', as: 'tasks' } },
    { $addFields: { taskCount: { $size: '$tasks' } } },
    { $project: { tasks: 0 } },
    { $sort: { name: 1 } },
  ])
  res.json(subjects)
}

export async function getSubject(req, res) {
  const subject = await Subject.findById(req.params.id)
  if (!subject) throw new HttpError(404, 'Дисципліну не знайдено')
  res.json(subject)
}

export async function createSubject(req, res) {
  const subject = await Subject.create(pick(req.body))
  res.status(201).location(`/api/subjects/${subject._id}`).json(subject)
}

export async function updateSubject(req, res) {
  const subject = await Subject.findByIdAndUpdate(req.params.id, pick(req.body), {
    returnDocument: 'after',
    runValidators: true,
  })
  if (!subject) throw new HttpError(404, 'Дисципліну не знайдено')
  res.json(subject)
}

// DELETE /api/subjects/:id[?force=true] — не дозволяє видалити дисципліну із завданнями без force
export async function deleteSubject(req, res) {
  const subject = await Subject.findById(req.params.id)
  if (!subject) throw new HttpError(404, 'Дисципліну не знайдено')
  const taskCount = await Task.countDocuments({ subject: subject._id })
  if (taskCount > 0 && req.query.force !== 'true') {
    throw new HttpError(409, `Дисципліна має ${taskCount} завдань. Додайте ?force=true, щоб видалити їх разом із дисципліною`)
  }
  await Task.deleteMany({ subject: subject._id })
  await subject.deleteOne()
  res.status(204).end()
}
