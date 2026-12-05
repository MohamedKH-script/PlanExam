# PlanExam

PlanExam is a web app that builds a personal exam revision schedule for you.

Add your subjects (coefficient, difficulty, exam date) and the hours you are free each week, and PlanExam spreads your revision across a calendar, giving more time to the subjects that matter most. Update the plan at any time without losing the sessions you have already done.

University mini-project at ISI (Higher Institute of Computer Science), L2-CS (CS), 2026/2027.

## Table of contents

- [Features](#features)
- [How the schedule works](#how-the-schedule-works)
- [Tech stack](#tech-stack)
- [API](#api)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)

## Features

Available now:

- Sign up, log in and log out, with protected pages for logged-in users
- Subjects: add, edit and delete them (coefficient, difficulty, exam date, color)
- Weekly availability: tap the hours you are free in a weekly grid
- Automatic revision schedule based on subject priority
- Update the plan at any time: past and already marked sessions are kept, the rest is rebuilt
- Calendar with week and month views (FullCalendar), and a list view on phones
- Responsive layout for desktop and mobile

Planned:

- Mark sessions as done or missed from the calendar, with automatic rescheduling
- Dashboard with exam countdowns and progress per subject
- Describe your situation in free text and let the AI extract the data, with a review step before saving (manual entry is already available as the fallback)
- Profile management
- Admin area to manage users and see usage statistics

## How the schedule works

- Each subject gets a priority: coefficient x difficulty / days left until the exam.
- Your free hours are cut into blocks of 1 to 2 hours, from tomorrow until the day before the last exam.
- Each block goes to the subject with the highest priority relative to the sessions it already has, so time is spread fairly. The same subject is not placed three times in a row when another one is available, and the day before an exam goes to that exam's subject first.
- Updating the plan keeps past sessions and sessions already marked done or missed, and only rebuilds the future ones.

All times are handled in UTC, so an availability of 18:00 produces sessions at 18:00 in the calendar.

## Tech stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS 4
- **Database:** PostgreSQL on Neon, with Prisma
- **Authentication:** JWT session cookies (jose) with bcrypt password hashing
- **Validation:** Zod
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
| `/api/plans/generate` | POST | Build or update the plan |
| `/api/sessions` | GET | List the planned sessions |

Every route except register and login requires a logged-in user, and only ever touches that user's own data.

## Getting started

You need Node.js 22 or newer, Git, and a free [Neon](https://neon.com) account with a PostgreSQL project.

1. Clone the project and install the dependencies:

   ```bash
   git clone <repository-url>
   cd planexam
   npm install
   ```

2. Create your environment file:

   ```bash
   cp .env.example .env
   ```

   Then fill in `.env`. Both database URLs come from the Neon console (**Connect** button): the pooled one (with `-pooler` in the host) goes in `DATABASE_URL`, and the direct one goes in `DATABASE_URL_UNPOOLED`. Generate `AUTH_SECRET` with the command shown in [Environment variables](#environment-variables), and set `ADMIN_EMAIL`, `ADMIN_PASSWORD` and, optionally, `DEMO_PASSWORD`.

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