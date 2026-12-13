const mongoose = require('mongoose');

const quizResultSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    studentName: { type: String, required: true, trim: true },
    subject: { type: String, required: true },
    difficulty: { type: String, required: true },
    score: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 1 },
    correct: { type: Number, required: true, min: 0 },
    incorrect: { type: Number, required: true, min: 0 },
    unanswered: { type: Number, required: true, min: 0 },
    pointsEarned: { type: Number, required: true, min: 0 },
    totalPoints: { type: Number, required: true, min: 1 },
    percentage: { type: Number, required: true, min: 0, max: 100 },
    durationSeconds: { type: Number, required: true, min: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('QuizResult', quizResultSchema);
