# Learn Quest 2.0

Upgraded JavaScript + Node.js + Express + MongoDB microproject.

## Added features

- User registration and login with bcrypt password hashing.
- Server-side session login.
- User can update their name.
- User can permanently delete their account and quiz history.
- Quiz history is linked to the logged-in user.
- Protected admin panel at `/admin`.
- Admin password is read from `.env` and is never sent to the browser.
- Admin can add, edit and delete quiz questions.
- Question fields: subject, topic, difficulty, question, 4 options, correct option, points, explanation.
- Existing quiz flow keeps timed quizzes, randomized questions, score review and history.

## Setup

1. Install Node.js and MongoDB.
2. Copy `.env.example` to `.env`.
3. Set `ADMIN_PASSWORD` and `SESSION_SECRET` in `.env`.
4. Run `npm install`.
5. Run `npm run seed` to add sample questions.
6. Run `npm run dev`.
7. Open `http://localhost:3000`.
8. Open `http://localhost:3000/admin` for the protected admin panel.

## Notes for the microproject/viva

- `User` stores account information.
- `Question` stores the question bank.
- `QuizSession` stores an active quiz so the server knows which questions belong to the attempt and when it expires.
- `QuizResult` stores completed attempts.
- Express session keeps the logged-in user/admin identity on the server side.
- Passwords are hashed using bcryptjs; the plain password is never stored in MongoDB.
- The admin password comes from the environment, not frontend JavaScript.
