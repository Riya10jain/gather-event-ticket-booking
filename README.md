# Gather - Event Ticket Booking System

A full-stack event ticket booking application built as a TDD kata. It lets people browse upcoming events, book tickets, and manage their bookings, while admins can create and manage events.

## Tech stack

- **Backend:** Node.js, TypeScript, Express
- **Database:** SQLite (via \etter-sqlite3\, file-based persistent DB)
- **Auth:** JWT (Bearer tokens), passwords hashed with \cryptjs\
- **Frontend:** React + TypeScript (Vite), Tailwind CSS v4, React Router
- **Tests:** Vitest + Supertest (API integration tests)

## Features

- **Auth:** Register and log in (JWT). Public registration creates standard \user\ accounts only.
- **Events (public):** List upcoming events and search/filter by name, venue, category, date range, and min/max price without logging in.
- **Events (admin):** Create, update, delete events, and add seats.
- **Bookings (authenticated):** Book tickets for an event (select quantity), view \"My Bookings\", and cancel your own booking.
- **Business rules enforced:**
  - Event \event_code\ is unique (create/update rejected with a clear error on duplicates).
  - Ticket count must be a whole number >= 1 and cannot exceed seats available; invalid requests are rejected and seats are not changed.
  - Past/started events cannot be booked.
  - Every booking stores user, event, tickets, total price (price at booking time x tickets), booking date/time, and status (\confirmed\/\cancelled\).
  - Only the booking owner can cancel it, and only before the event starts. Cancellation marks the booking cancelled and returns tickets to seats available. A booking cannot be cancelled twice.
  - Events with confirmed bookings cannot be deleted (to preserve booking integrity).

## Project structure

\\\	ext
.
|-- backend/                 # Express + TypeScript API
|   |-- src/
|   |   |-- db/              # SQLite init/schema
|   |   |-- middleware/      # JWT auth & admin guard
|   |   |-- routes/          # auth, events, bookings routes
|   |   |-- services/        # business logic (auth/events/bookings)
|   |   |-- scripts/         # admin provisioning script
|   |   |-- types/           # shared types
|   |   |-- app.ts           # Express app
|   |   \-- server.ts        # entry point
|   |-- tests/               # Vitest + Supertest API tests
|   |-- .env.example
|   |-- package.json
|   \-- tsconfig.json
|-- frontend/                # React + Vite + Tailwind SPA
|   |-- src/
|   |   |-- components/      # Layout, EventCard
|   |   |-- pages/           # Home, Login, Register, MyBookings, Admin
|   |   |-- api.ts           # API client
|   |   |-- AuthContext.tsx  # auth state
|   |   \-- types.ts
|   \-- package.json
|-- prompts/                 # AI prompt/chat history (see policy)
\-- README.md
\\\

## Setup & running locally

### Prerequisites
- Node.js v18+ (tested with v24)
- npm

### 1. Backend

\\\powershell
cd backend
npm install
\\\

Create a \.env\ (optional for local dev, but recommended):

\\\powershell
Copy-Item .env.example .env
\\\

\.env\ values:
\\\env
PORT=4000
DB_PATH=./data/app.db

# Required in production. Use a long random value.
# Generate example (Node): node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
JWT_SECRET=replace-with-a-long-random-secret
\\\

Run the API (dev, with auto-reload):
\\\powershell
npm run dev
\\\
The API starts at \http://localhost:4000\. The SQLite database file is created automatically under \ackend/data/\.

Build & run production-style:
\\\powershell
npm run build
$env:NODE_ENV="production"
$env:JWT_SECRET="your-long-random-secret"
npm start
\\\

> Security note: the server refuses to start in production when \JWT_SECRET\ is missing.

### 2. Frontend

In a second terminal:
\\\powershell
cd frontend
npm install
npm run dev
\\\
The app runs at \http://localhost:5173\. The Vite dev server proxies \/api\ requests to \http://localhost:4000\.

### 3. Provision an initial admin account (safe)

Public registration cannot create admin accounts. To create the first admin, run:

\\\powershell
cd backend
npm run create-admin -- --name="Admin User" --email="admin@example.com" --password="password123"
\\\

You can also set \ADMIN_NAME\, \ADMIN_EMAIL\, and \ADMIN_PASSWORD\ environment variables instead of CLI args.
The script will not overwrite an existing user or promote roles automatically.

### 4. Using the app

1. Open \http://localhost:5173\.
2. Register a normal user account (public registration always creates role \user\).
3. Provision an admin using the command above, then log in as admin.
4. As admin, go to **Admin** to create events and add seats.
5. As a user, browse/search events on the home page, pick ticket count, and click **Book tickets**.
6. View/cancel your bookings on **My bookings**.

## API endpoints

### Auth
- \POST /api/auth/register\ - register \{ name, email, password }\ (public; always creates a \user\ role)
- \POST /api/auth/login\ - login \{ email, password }\

### Events
- \GET /api/events\ - list upcoming events (**public**)
- \GET /api/events/search\ - search/filter by \
ame\, \enue\, \category\, \date_from\, \date_to\, \min_price\, \max_price\ (**public**)
- \POST /api/events\ - create event (**admin**, auth required)
- \PUT /api/events/:id\ - update event (**admin**)
- \DELETE /api/events/:id\ - delete event (**admin**)
- \POST /api/events/:id/book\ - book tickets \{ "tickets": N }\ (auth required)
- \POST /api/events/:id/add-seats\ - add seats \{ "seats": N }\ (**admin**)

### Bookings
- \GET /api/bookings/me\ - list logged-in user's bookings (auth required)
- \POST /api/bookings/:id/cancel\ - cancel a booking (owner only, before event start)

## Running tests

\\\powershell
cd backend
npm test
\\\

Backend build:
\\\powershell
cd backend
npm run build
\\\

Frontend build:
\\\powershell
cd frontend
npm run build
\\\

## Test report

Latest local run (Vitest + Supertest):

- **Test files:** 3 passed (3)
- **Tests:** 43 passed (43)

Suites:
- \	ests/auth.test.ts\ - registration/login validation, duplicate email, wrong credentials, public registration cannot create admin, JWT secret required in production
- \	ests/events.test.ts\ - admin create/update/delete/add-seats, auth/role guards, unique event code, public listing, public search filters
- \	ests/bookings.test.ts\ - booking happy path, seat decrement, overbooking/invalid counts/past-event rejection, my-bookings, cancel (owner-only, no double-cancel, no cancel after start, seat return)

## Screenshots

Add actual screenshots after they are captured (do not use placeholders from old runs). Suggested files:

- \screenshots/home.png\ - Events listing & search
- \screenshots/booking.png\ - Booking flow
- \screenshots/my-bookings.png\ - My bookings & cancel
- \screenshots/admin.png\ - Admin event management
- \screenshots/auth.png\ - Login/Register

## My AI Usage

### Which AI tools I used
- **OpenCode (GPT-5.4 mini)** - used as an in-session coding assistant to inspect, fix, and verify this project.

### How I used them
- I used the AI assistant to inspect the existing codebase and identify gaps against the assessment requirements.
- I used it to implement/fix backend routes/services, frontend UI validation/UX, and security/auth issues (public admin registration removal, JWT secret handling, auth restoration guard).
- I used it to add/update tests and run backend tests/builds and frontend build to verify changes.
- I reviewed the generated code and only accepted changes after verification.

### Reflection on impact
- AI sped up debugging and repetitive edits, but I treated outputs as drafts and verified behavior with tests/builds and API smoke checks.
- The main risk was incorrect assumptions (especially around auth/security and protected routes), so I relied on server-side enforcement and automated checks.

### Notes on AI co-authorship / commits
- For any commit where an AI tool was used, include an AI co-author trailer, for example:

\\\	ext
Co-authored-by: OpenCode GPT-5.4 mini <AI@users.noreply.github.com>
\\\

## Prompts / AI chat history

Per the assessment instructions, the \prompts/\ folder is included at the repo root for exporting/saving the exact AI chat/session history used for this assessment (un-summarized, unedited; credentials/personal info may be redacted). See \prompts/README.md\.
