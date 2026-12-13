const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const path = require('path');

const User = require('./models/User');
const Question = require('./models/Question');
const QuizResult = require('./models/QuizResult');
const QuizSession = require('./models/QuizSession');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/learnquest';
const SESSION_SECRET = process.env.SESSION_SECRET || 'dev-only-change-me';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 8
  }
}));

app.use(express.static(path.join(__dirname, 'public')));

function requireUser(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: 'Please login first.' });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session.isAdmin) return res.status(401).json({ error: 'Admin login required.' });
  next();
}

function cleanText(value, max = 500) {
  return String(value ?? '').trim().slice(0, max);
}

function validateQuestionInput(body) {
  const subject = cleanText(body.subject, 50);
  const topic = cleanText(body.topic, 80);
  const difficulty = cleanText(body.difficulty, 20);
  const question = cleanText(body.question, 500);
  const options = Array.isArray(body.options) ? body.options.map(o => cleanText(o, 250)) : [];
  const answer = Number(body.answer);
  const points = Number(body.points);
  const explanation = cleanText(body.explanation, 500);

  if (!subject || !topic || !question) throw new Error('Subject, topic and question are required.');
  if (!['Easy', 'Medium', 'Hard'].includes(difficulty)) throw new Error('Difficulty must be Easy, Medium or Hard.');
  if (options.length !== 4 || options.some(o => !o)) throw new Error('Exactly 4 non-empty options are required.');
  if (!Number.isInteger(answer) || answer < 0 || answer > 3) throw new Error('Answer must be 0, 1, 2 or 3.');
  if (!Number.isInteger(points) || points < 1 || points > 10) throw new Error('Points must be between 1 and 10.');

  return { subject, topic, difficulty, question, options, answer, points, explanation };
}

app.get('/api/auth/me', async (req, res) => {
  if (!req.session.userId) return res.json({ loggedIn: false });
  const user = await User.findById(req.session.userId).lean();
  if (!user) {
    req.session.destroy(() => {});
    return res.json({ loggedIn: false });
  }
  res.json({ loggedIn: true, user: { id: user._id, name: user.name, username: user.username } });
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const name = cleanText(req.body.name, 60);
    const username = cleanText(req.body.username, 30).toLowerCase();
    const password = String(req.body.password || '');
    if (!name || !username || password.length < 6) {
      return res.status(400).json({ error: 'Name, username and a password of at least 6 characters are required.' });
    }
    const exists = await User.findOne({ username });
    if (exists) return res.status(409).json({ error: 'Username already exists.' });
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, username, passwordHash });
    req.session.userId = user._id.toString();
    res.status(201).json({ user: { id: user._id, name: user.name, username: user.username } });
  } catch (err) {
    res.status(500).json({ error: 'Could not create account.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const username = cleanText(req.body.username, 30).toLowerCase();
    const password = String(req.body.password || '');
    const user = await User.findOne({ username });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }
    req.session.userId = user._id.toString();
    res.json({ user: { id: user._id, name: user.name, username: user.username } });
  } catch {
    res.status(500).json({ error: 'Login failed.' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.put('/api/account', requireUser, async (req, res) => {
  try {
    const name = cleanText(req.body.name, 60);
    if (!name) return res.status(400).json({ error: 'Name cannot be empty.' });
    const user = await User.findByIdAndUpdate(req.session.userId, { name }, { new: true, runValidators: true }).lean();
    if (!user) return res.status(404).json({ error: 'Account not found.' });
    res.json({ user: { id: user._id, name: user.name, username: user.username } });
  } catch {
    res.status(500).json({ error: 'Could not update account.' });
  }
});

app.delete('/api/account', requireUser, async (req, res) => {
  try {
    const userId = req.session.userId;
    await QuizResult.deleteMany({ userId });
    await QuizSession.deleteMany({ userId });
    await User.findByIdAndDelete(userId);
    req.session.destroy(() => res.json({ ok: true }));
  } catch {
    res.status(500).json({ error: 'Could not delete account.' });
  }
});

app.get('/api/dashboard', requireUser, async (req, res) => {
  try {
    const [questionCount, attempts, stats, subjects, recent] = await Promise.all([
      Question.countDocuments(),
      QuizResult.countDocuments({ userId: req.session.userId }),
      QuizResult.aggregate([
        { $match: { userId: new mongoose.Types.ObjectId(req.session.userId) } },
        { $group: { _id: null, average: { $avg: '$percentage' }, best: { $max: '$percentage' } } }
      ]),
      Question.distinct('subject'),
      QuizResult.find({ userId: req.session.userId }).sort({ createdAt: -1 }).limit(5).lean()
    ]);
    const summary = stats[0] || { average: 0, best: 0 };
    res.json({ questionCount, attempts, average: Math.round(summary.average || 0), best: Math.round(summary.best || 0), subjects: subjects.sort(), recent });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load dashboard.' });
  }
});

app.get('/api/history', requireUser, async (req, res) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const history = await QuizResult.find({ userId: req.session.userId }).sort({ createdAt: -1 }).limit(limit).lean();
    res.json(history);
  } catch {
    res.status(500).json({ error: 'History unavailable.' });
  }
});

app.post('/api/quiz/start', requireUser, async (req, res) => {
  try {
    const subject = cleanText(req.body.subject, 50);
    const difficulty = cleanText(req.body.difficulty, 20);
    const requestedCount = Math.min(Math.max(Number(req.body.questionCount) || 5, 1), 20);
    const durationMinutes = Math.min(Math.max(Number(req.body.durationMinutes) || 5, 1), 60);
    const studentName = cleanText(req.body.studentName, 60);

    if (!studentName) return res.status(400).json({ error: 'Please enter your name.' });
    if (!['All', ...await Question.distinct('subject')].includes(subject)) return res.status(400).json({ error: 'Invalid subject.' });
    if (!['All', 'Easy', 'Medium', 'Hard'].includes(difficulty)) return res.status(400).json({ error: 'Invalid difficulty.' });

    const filter = {};
    if (subject !== 'All') filter.subject = subject;
    if (difficulty !== 'All') filter.difficulty = difficulty;

    const available = await Question.countDocuments(filter);
    if (available < requestedCount) {
      return res.status(400).json({ error: `Only ${available} questions match these filters. Choose fewer questions or broader filters.` });
    }

    const questions = await Question.aggregate([{ $match: filter }, { $sample: { size: requestedCount } }]);
    const quizId = crypto.randomUUID();
    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + durationMinutes * 60 * 1000);

    await QuizSession.create({
      quizId,
      userId: req.session.userId,
      questionIds: questions.map(q => q._id),
      subject: subject === 'All' ? 'Mixed' : subject,
      difficulty: difficulty === 'All' ? 'Mixed' : difficulty,
      startedAt,
      expiresAt,
      durationMinutes
    });

    res.json({
      quizId,
      expiresAt,
      questions: questions.map(q => ({ _id: q._id, subject: q.subject, topic: q.topic, difficulty: q.difficulty, question: q.question, options: q.options, points: q.points }))
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not start quiz.' });
  }
});

app.post('/api/quiz/submit', requireUser, async (req, res) => {
  try {
    const { quizId, answers } = req.body;
    if (!quizId || !Array.isArray(answers)) return res.status(400).json({ error: 'Quiz ID and answers are required.' });
    const sessionDoc = await QuizSession.findOne({ quizId, userId: req.session.userId });
    if (!sessionDoc) return res.status(404).json({ error: 'Quiz session not found.' });
    if (sessionDoc.submittedAt) return res.status(400).json({ error: 'This quiz was already submitted.' });

    const now = new Date();
    const user = await User.findById(req.session.userId).lean();
    if (!user) return res.status(401).json({ error: 'Account not found.' });
    const questions = await Question.find({ _id: { $in: sessionDoc.questionIds } }).lean();
    const byId = new Map(questions.map(q => [String(q._id), q]));

    const elapsedSeconds = Math.max(0, Math.round((now - sessionDoc.startedAt) / 1000));
    const effectiveDuration = Math.min(elapsedSeconds, sessionDoc.durationMinutes * 60);
    const timedOut = now > sessionDoc.expiresAt;

    let correct = 0;
    let incorrect = 0;
    let unanswered = 0;
    let pointsEarned = 0;
    const review = [];

    for (const q of questions) {
      const submitted = answers.find(a => String(a.questionId) === String(q._id));
      const selected = submitted && Number.isInteger(Number(submitted.answer)) ? Number(submitted.answer) : null;
      const isCorrect = selected !== null && selected === q.answer;
      if (selected === null) unanswered++;
      else if (isCorrect) { correct++; pointsEarned += q.points; }
      else incorrect++;
      review.push({ question: q.question, selected, correctAnswer: q.answer, explanation: q.explanation || '', isCorrect });
    }

    const total = questions.length;
    const totalPoints = questions.reduce((sum, q) => sum + q.points, 0);
    const percentage = totalPoints ? Math.round((pointsEarned / totalPoints) * 100) : 0;

    await QuizResult.create({
      userId: req.session.userId,
      studentName: user.name,
      subject: sessionDoc.subject,
      difficulty: sessionDoc.difficulty,
      score: correct,
      total,
      correct,
      incorrect,
      unanswered,
      pointsEarned,
      totalPoints,
      percentage,
      durationSeconds: effectiveDuration
    });

    sessionDoc.submittedAt = now;
    await sessionDoc.save();

    res.json({ studentName: user.name, subject: sessionDoc.subject, correct, incorrect, unanswered, score: correct, total, pointsEarned, totalPoints, percentage, durationSeconds: effectiveDuration, timedOut, review });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not save result.' });
  }
});

// ---------------- ADMIN ----------------
app.get('/api/admin/me', (req, res) => res.json({ loggedIn: Boolean(req.session.isAdmin) }));

app.post('/api/admin/login', (req, res) => {
  if (!ADMIN_PASSWORD) return res.status(500).json({ error: 'ADMIN_PASSWORD is not configured in .env.' });
  if (String(req.body.password || '') !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Incorrect admin password.' });
  req.session.isAdmin = true;
  res.json({ ok: true });
});

app.post('/api/admin/logout', (req, res) => {
  req.session.isAdmin = false;
  res.json({ ok: true });
});

app.get('/api/admin/dashboard', requireAdmin, async (req, res) => {
  try {
    const [questions, users, attempts] = await Promise.all([
      Question.countDocuments(),
      User.countDocuments(),
      QuizResult.countDocuments()
    ]);
    res.json({ questions, users, attempts });
  } catch {
    res.status(500).json({ error: 'Could not load admin dashboard.' });
  }
});

app.get('/api/admin/questions', requireAdmin, async (req, res) => {
  try {
    const questions = await Question.find().sort({ createdAt: -1 }).lean();
    res.json(questions);
  } catch {
    res.status(500).json({ error: 'Could not load questions.' });
  }
});

app.post('/api/admin/questions', requireAdmin, async (req, res) => {
  try {
    const payload = validateQuestionInput(req.body);
    const question = await Question.create(payload);
    res.status(201).json(question);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Could not create question.' });
  }
});

app.put('/api/admin/questions/:id', requireAdmin, async (req, res) => {
  try {
    const payload = validateQuestionInput(req.body);
    const question = await Question.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true }).lean();
    if (!question) return res.status(404).json({ error: 'Question not found.' });
    res.json(question);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Could not update question.' });
  }
});

app.delete('/api/admin/questions/:id', requireAdmin, async (req, res) => {
  try {
    const question = await Question.findByIdAndDelete(req.params.id);
    if (!question) return res.status(404).json({ error: 'Question not found.' });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Could not delete question.' });
  }
});

app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('/{*splat}', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

async function start() {
  if (!ADMIN_PASSWORD) console.warn('Warning: ADMIN_PASSWORD is not set. Admin login will be disabled.');
  await mongoose.connect(MONGODB_URI);
  console.log('MongoDB connected');
  app.listen(PORT, () => console.log(`Learn Quest running at http://localhost:${PORT}`));
}

start().catch(err => {
  console.error('Startup error:', err.message);
  process.exit(1);
});
