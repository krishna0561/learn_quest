const mongoose = require('mongoose');

const quizSessionSchema = new mongoose.Schema(
  {
    quizId: { type: String, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    questionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
    subject: String,
    difficulty: String,
    startedAt: Date,
    expiresAt: Date,
    durationMinutes: Number,
    submittedAt: Date
  },
  { timestamps: true }
);

module.exports = mongoose.model('QuizSession', quizSessionSchema);
