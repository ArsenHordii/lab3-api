import mongoose from 'mongoose'

// Навчальна дисципліна
const subjectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Назва дисципліни обовʼязкова'],
      trim: true,
      minlength: [2, 'Назва має містити щонайменше 2 символи'],
      maxlength: [80, 'Назва не може бути довшою за 80 символів'],
      unique: true,
    },
    teacher: { type: String, trim: true, default: '' },
    credits: {
      type: Number,
      min: [1, 'Мінімум 1 кредит ЄКТС'],
      max: [10, 'Максимум 10 кредитів ЄКТС'],
      default: 4,
    },
    semester: { type: Number, min: 1, max: 8, default: 1 },
  },
  { timestamps: true, versionKey: false },
)

export default mongoose.model('Subject', subjectSchema)
