const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    subject: { type: String, required: true, trim: true },
    topic: { type: String, required: true, trim: true },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
    question: { type: String, required: true, trim: true },
    options: {
      type: [String],
      required: true,
      validate: v => v.length === 4
    },
    answer: { type: Number, required: true, min: 0, max: 3 },
    points: { type: Number, required: true, min: 1, max: 10, default: 1 },
    explanation: { type: String, default: '' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Question', questionSchema);
