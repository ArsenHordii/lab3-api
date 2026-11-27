import mongoose from 'mongoose'

export const PRIORITIES = ['low', 'medium', 'high']
export const STATUSES = ['todo', 'in_progress', 'done']

// Навчальне завдання; поле subject — посилання на документ колекції subjects
const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Назва завдання обовʼязкова'],
      trim: true,
      minlength: [3, 'Назва має містити щонайменше 3 символи'],
      maxlength: [120, 'Назва не може бути довшою за 120 символів'],
    },
    description: { type: String, default: '', maxlength: 1000 },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Дисципліна обовʼязкова'],
    },
    deadline: { type: Date, required: [true, 'Дедлайн обовʼязковий'] },
    priority: {
      type: String,
      enum: { values: PRIORITIES, message: 'Пріоритет має бути одним із: low, medium, high' },
      default: 'medium',
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Статус має бути одним із: todo, in_progress, done' },
      default: 'todo',
    },
  },
  { timestamps: true, versionKey: false },
)

taskSchema.index({ subject: 1, status: 1 })
taskSchema.index({ deadline: 1 })

export default mongoose.model('Task', taskSchema)
