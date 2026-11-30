# PlanExam

PlanExam is a web app that builds a personal exam revision schedule for you.

Describe your situation in plain language (for example: "I have 4 exams, maths is the hardest, and I'm free in the evenings and on weekends"), check what the AI understood, and get a schedule in a calendar. If you miss a session, the schedule is recalculated automatically.

University mini-project at ISI (Higher Institute of Computer Science), L2-CS (CS), 2026/2027.

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)

## Features

- Sign up, log in, and manage your profile
- Add your subjects (coefficient, difficulty, exam date) and weekly availability
- Describe your situation in free text and let the AI extract the data
- Review and correct the extracted data before it is saved
- Manual entry as a fallback if the AI is unavailable
- Automatic revision schedule based on subject priority
- Calendar view (day and week)
- Mark sessions as done or missed, with automatic rescheduling
- Progress overview per subject
- Admin area to manage users and see usage statistics

## Tech stack

- **Framework:** Next.js 16 (App Router), React, TypeScript
- **Styling:** Tailwind CSS
- **Database:** PostgreSQL on Neon, with Prisma
- **Authentication:** Auth.js
- **Validation:** Zod
- **Calendar:** FullCalendar
- **Tests:** Vitest and Playwright
- **Hosting:** Vercel, with GitHub Actions for CI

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

   Then fill in `.env`. Both database URLs come from the Neon console (**Connect** button): the pooled one (with `-pooler` in the host) goes in `DATABASE_URL`, and the direct one goes in `DATABASE_URL_UNPOOLED`. Also set `ADMIN_EMAIL`, `ADMIN_PASSWORD` and, optionally, `DEMO_PASSWORD`.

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

To run the tests: `npm test`.
