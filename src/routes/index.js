import { Router } from 'express'
import mongoose from 'mongoose'
import { validateId } from '../middleware/errors.js'
import * as subjects from '../controllers/subjects.js'
import * as tasks from '../controllers/tasks.js'

const router = Router()

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    uptime: Math.round(process.uptime()),
    db: { name: mongoose.connection.name, state: mongoose.connection.readyState },
  })
})

router.get('/subjects', subjects.listSubjects)
router.post('/subjects', subjects.createSubject)
router.get('/subjects/:id', validateId, subjects.getSubject)
router.patch('/subjects/:id', validateId, subjects.updateSubject)
router.delete('/subjects/:id', validateId, subjects.deleteSubject)

router.get('/tasks', tasks.listTasks)
router.post('/tasks', tasks.createTask)
router.get('/tasks/:id', validateId, tasks.getTask)
router.patch('/tasks/:id', validateId, tasks.updateTask)
router.delete('/tasks/:id', validateId, tasks.deleteTask)

router.get('/stats', tasks.getStats)

export default router
