# PlanExam

PlanExam is a web app that builds a personal exam revision schedule for you.

Add your subjects (coefficient, difficulty, exam date) and the hours you are free each week, or just describe your situation in plain text and let the AI fill it in. PlanExam spreads your revision across a calendar, giving more time to the subjects that matter most. Mark sessions as done or missed, and update the plan at any time without losing what you have already done.

University mini-project at ISI (Higher Institute of Computer Science), L2-CS, 2026/2027.

## Table of contents

- [Features](#features)
- [How the schedule works](#how-the-schedule-works)
- [Describe your situation with AI](#describe-your-situation-with-ai)
- [Security and privacy](#security-and-privacy)
- [Tech stack](#tech-stack)
- [API](#api)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [Roadmap](#roadmap)

## Features

- Sign up, log in and log out, with protected pages for logged-in users
- Subjects: add, edit and delete them (coefficient, difficulty, exam date, color)
- Weekly availability: tap the hours you are free in a weekly grid
- Describe your situation in free text (English or French) and let the AI extract your subjects and free hours, then review them before saving
- Automatic revision schedule based on subject priority
- Calendar with day, week and month views, and a list view on phones
- Mark sessions as planned, done or missed
- Update the plan at any time: past sessions and sessions marked done or missed are kept, the rest is rebuilt
- Dashboard with upcoming exams, today's sessions, overdue sessions and progress per subject
- Profile: edit your details and change your password
- Admin area to manage student accounts and see usage statistics
- Responsive layout for desktop and mobile

## How the schedule works

- Each subject gets a priority: coefficient x difficulty / days left until the exam.
- Your free hours are cut into blocks of 1 to 2 hours, from tomorrow until the day before the last exam.
- Each block goes to the subject with the highest priority relative to the sessions it already has, so time is spread fairly. The same subject is not placed three times in a row when another one is available, and the day before an exam goes to that exam's subject first.
- Sessions never overlap and are never placed outside your free hours or after a subject's exam.
- Missed a session? Mark it as missed, then click **Update plan** to rebalance the rest of your plan.

The schedule is always computed by PlanExam itself, never by the AI, so the same data always gives the same plan.

All times are handled in UTC, so an availability of 18:00 produces sessions at 18:00 in the calendar.

## Describe your situation with AI

Instead of filling in forms, you can write something like:

> I have four exams, maths is the hardest, and I'm free in the evenings and on weekends.

Google Gemini picks out your subjects, exam dates, difficulty and free hours. Nothing is saved until you have checked and confirmed the result, and you can correct anything first. Missing values get sensible defaults (coefficient 1, difficulty 3/5), which are shown to you as assumptions.

You can run up to 10 analyses per hour. If the AI is unavailable, manual entry always works.

## Security and privacy

- Passwords are hashed with bcrypt and never sent back by the API.
- Logins use signed JWT session cookies.
- Every request is checked on the server: you can only ever see and change your own data.
- Admin pages and routes require the admin role, and an admin cannot suspend or delete another admin.
- All input is validated with Zod, including the AI's answers.
- The AI is only called from the server, and your API key never reaches the browser. Note that text you write in "Describe your situation" is sent to Google Gemini for analysis.

## Tech stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS 4
- **Database:** PostgreSQL on Neon, with Prisma
- **Authentication:** JWT session cookies (jose) with bcrypt password hashing
- **Validation:** Zod
- **AI:** Google Gemini
- **Calendar:** FullCalendar
- **Tests:** Vitest
- **Hosting:** Vercel, with GitHub Actions for CI

## API

| Route | Methods | Purpose |
|---|---|---|
| `/api/register` | POST | Create an account |
| `/api/login` | POST | Log in and start a session |
| `/api/logout` | POST | Log out |
| `/api/me` | GET | The logged-in user |
| `/api/subjects` | GET, POST | List and create subjects |
| `/api/subjects/[id]` | PATCH, DELETE | Edit and delete a subject |
| `/api/availabilities` | GET, PUT | Read and replace the weekly availability |
| `/api/analyze` | POST | Analyze a free-text description with the AI |
| `/api/plans/generate` | POST | Build or update the plan |
| `/api/sessions` | GET | List the planned sessions |

Every route except register and login requires a logged-in user, and only ever touches that user's own data.

## Getting started

You need Node.js 22 or newer, Git, a free [Neon](https://neon.com) account with a PostgreSQL project, and a Gemini API key from [Google AI Studio](https://aistudio.google.com).

1. Clone the project and install the dependencies:

   ```bash
   git clone https://github.com/MohamedKH-script/PlanExam.git
   cd PlanExam
   npm install
   ```

2. Create your environment file:

   ```bash
   cp .env.example .env
   ```

   Then fill in `.env`. Both database URLs come from the Neon console (**Connect** button): the pooled one (with `-pooler` in the host) goes in `DATABASE_URL`, and the direct one goes in `DATABASE_URL_UNPOOLED`. Generate `AUTH_SECRET` with the command shown in [Environment variables](#environment-variables), add your Gemini key, and set `ADMIN_EMAIL`, `ADMIN_PASSWORD` and, optionally, `DEMO_PASSWORD`.

3. Set up the database:

   ```bash
   npx prisma migrate dev
   npx prisma generate
   npx prisma db seed
   ```

   The seed creates an admin account and a demo student with a few sample subjects.

4. Start the app:

   ```bash
   npm run dev
   ```

   Open <http://localhost:3000>.

## Environment variables

All variables are listed in `.env.example`. Never commit your real `.env` file.

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | Neon connection string, pooled (host contains `-pooler`). Used by the app. |
| `DATABASE_URL_UNPOOLED` | Yes | Neon connection string, direct. Used by Prisma migrations. |
| `AUTH_SECRET` | Yes | Secret used to sign the login session cookies (JWT). |
| `GEMINI_API_KEY` | For the AI | Google Gemini API key. Without it, manual entry still works. |
| `ADMIN_EMAIL` | Yes | Email of the admin account created by the seed. |
| `ADMIN_PASSWORD` | Yes | Password of the admin account created by the seed. |
| `DEMO_PASSWORD` | No | Password of the demo student. If empty, the demo student is not created. |

### Generating `AUTH_SECRET`

Run this command and paste the result into `.env`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

On macOS, Linux or Git Bash you can also use `openssl rand -base64 32`.

```env
AUTH_SECRET="paste-the-generated-value-here"
```

- Use a different secret in each environment. For the deployed app, generate a new one and add it in the Vercel project settings (**Settings > Environment Variables**), together with the other variables.
- Changing the secret invalidates every existing session, so all users have to log in again.
- Keep it private: anyone who knows it can forge a login session.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build the production version |
| `npm start` | Run the production build |
| `npm run lint` | Check the code with ESLint |
| `npm test` | Run the unit tests |

## Roadmap

- Reminders before a session or an exam
- Pomodoro timer during revision sessions
- Share your plan with classmates
- Export to Google Calendar, Apple Calendar or Outlook (iCal)
- In-house NLP model to replace Gemini, so your text never leaves the server