const mongoose = require('mongoose');
const Question = require('./models/Question');

const questions = [
  { subject: 'JavaScript', topic: 'Basics', difficulty: 'Easy', question: 'Which keyword creates a block-scoped variable that can be reassigned?', options: ['const', 'let', 'class', 'import'], answer: 1, points: 1, explanation: 'let is block scoped and its value can be reassigned.' },
  { subject: 'JavaScript', topic: 'Arrays', difficulty: 'Medium', question: 'Which array method creates a new array by transforming each element?', options: ['forEach', 'map', 'find', 'some'], answer: 1, points: 2, explanation: 'map returns a new array containing transformed values.' },
  { subject: 'JavaScript', topic: 'Async', difficulty: 'Medium', question: 'Which keyword pauses an async function until a promise settles?', options: ['wait', 'pause', 'await', 'defer'], answer: 2, points: 2, explanation: 'await pauses execution inside an async function until the promise settles.' },
  { subject: 'JavaScript', topic: 'DOM', difficulty: 'Easy', question: 'Which method returns an element by its id?', options: ['document.findId()', 'document.getElementById()', 'document.queryId()', 'window.getId()'], answer: 1, points: 1, explanation: 'getElementById finds a single element with the given id.' },
  { subject: 'HTML', topic: 'Structure', difficulty: 'Easy', question: 'Which element creates a hyperlink?', options: ['<p>', '<a>', '<link>', '<href>'], answer: 1, points: 1, explanation: 'The anchor element creates a hyperlink.' },
  { subject: 'HTML', topic: 'Forms', difficulty: 'Medium', question: 'Which input type hides typed characters?', options: ['text', 'hidden', 'password', 'secure'], answer: 2, points: 2, explanation: 'input type="password" masks the characters on screen.' },
  { subject: 'HTML', topic: 'Semantics', difficulty: 'Easy', question: 'Which element represents the main content of a page?', options: ['<main>', '<body-main>', '<content>', '<center>'], answer: 0, points: 1, explanation: 'The semantic main element represents the dominant page content.' },
  { subject: 'CSS', topic: 'Selectors', difficulty: 'Easy', question: 'Which selector targets an element with a specific id?', options: ['.', '#', '*', '@'], answer: 1, points: 1, explanation: 'The # selector targets an element by id.' },
  { subject: 'CSS', topic: 'Layout', difficulty: 'Medium', question: 'Which property enables Flexbox?', options: ['position: flex', 'display: flex', 'layout: flex', 'flex: on'], answer: 1, points: 2, explanation: 'display: flex turns an element into a flex container.' },
  { subject: 'CSS', topic: 'Responsive', difficulty: 'Hard', question: 'Which feature lets CSS apply styles based on viewport conditions?', options: ['media queries', 'variables', 'keyframes', 'imports'], answer: 0, points: 3, explanation: 'Media queries apply styles based on conditions such as viewport width.' },
  { subject: 'MongoDB', topic: 'Documents', difficulty: 'Easy', question: 'MongoDB stores records primarily as what?', options: ['Rows', 'Documents', 'Sheets', 'Tuples'], answer: 1, points: 1, explanation: 'MongoDB stores flexible JSON-like BSON documents.' },
  { subject: 'MongoDB', topic: 'Queries', difficulty: 'Medium', question: 'Which Mongoose method finds many matching documents?', options: ['findMany()', 'find()', 'selectAll()', 'match()'], answer: 1, points: 2, explanation: 'find() returns an array of matching documents.' },
  { subject: 'MongoDB', topic: 'Aggregation', difficulty: 'Hard', question: 'Which stage randomly samples documents in a MongoDB aggregation pipeline?', options: ['$random', '$pick', '$sample', '$shuffle'], answer: 2, points: 3, explanation: '$sample randomly selects documents from the pipeline.' },
  { subject: 'Node.js', topic: 'Modules', difficulty: 'Easy', question: 'Which CommonJS function loads another module?', options: ['include()', 'import()', 'require()', 'load()'], answer: 2, points: 1, explanation: 'require() loads a CommonJS module.' },
  { subject: 'Node.js', topic: 'Express', difficulty: 'Medium', question: 'Which Express method handles a GET route?', options: ['app.get()', 'app.fetch()', 'app.read()', 'app.routeGet()'], answer: 0, points: 2, explanation: 'app.get() defines a route for HTTP GET requests.' },
  { subject: 'Node.js', topic: 'Async', difficulty: 'Hard', question: 'What does an async function return?', options: ['A callback only', 'A Promise', 'A thread', 'A stream only'], answer: 1, points: 3, explanation: 'An async function always returns a Promise.' }
];

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/learnquest');
  await Question.deleteMany({});
  await Question.insertMany(questions);
  console.log(`Seeded ${questions.length} questions.`);
  await mongoose.disconnect();
}

run().catch(err => { console.error(err); process.exit(1); });
