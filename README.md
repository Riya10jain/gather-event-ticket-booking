# Gather — Event Ticket Booking System

A full-stack event ticket booking application built as a TDD kata. It lets people browse upcoming events, book tickets, and manage their bookings, while admins can create and manage events.

## Tech stack

- **Backend:** Node.js, TypeScript, Express
- **Database:** SQLite (via `better-sqlite3`, file-based persistent DB)
- **Auth:** JWT (Bearer tokens), passwords hashed with `bcryptjs`
- **Frontend:** React + TypeScript (Vite), Tailwind CSS v4, React Router
- **Tests:** Vitest + Supertest (API integration tests)

## Features

- **Auth:** Register and log in (JWT). Roles: `user` and `admin` (admin role selectable at registration for demo purposes).
- **Events (public):** List upcoming events, search/filter by name, venue, category, date range, and price range.
- **Events (admin):** Create, update, delete events, and add seats.
- **Bookings (authenticated):** Book tickets for an event, view “My Bookings”, cancel your own booking.
- **Business rules enforced:**
  - Event `event_code` is unique (create/update rejected with a clear error on duplicates).
  - Ticket count must be a whole number >= 1 and cannot exceed seats available; invalid requests are rejected and seats are not changed.
  - Past/started events cannot be booked.
  - Every booking stores user, event, tickets, total price (price at booking time × tickets), booking date/time, and status (`confirmed`/`cancelled`).
  - Only the booking owner can cancel it, and only before the event starts. Cancellation marks the booking cancelled and returns tickets to seats available. A booking cannot be cancelled twice.
  - Events with confirmed bookings cannot be deleted (to preserve booking integrity).

## Project structure

```
.
├── backend/                 # Express + TypeScript API
│   ├── src/
│   │   ├── db/              # SQLite init/schema
│   │   ├── middleware/      # JWT auth & admin guard
│   │   ├── routes/          # auth, events, bookings routes
│   │   ├── services/        # business logic (auth/events/bookings)
│   │   ├── types/           # shared types
│   │   ├── app.ts           # Express app
│   │   └── server.ts        # entry point
│   ├── tests/               # Vitest + Supertest API tests
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/                # React + Vite + Tailwind SPA
│   ├── src/
│   │   ├── components/      # Layout, EventCard
│   │   ├── pages/           # Home, Login, Register, MyBookings, Admin
│   │   ├── api.ts           # API client
│   │   ├── AuthContext.tsx  # auth state
│   │   └── types.ts
│   └── package.json
├── prompts/                 # AI prompt/chat history (see policy)
└── README.md
```

## API endpoints

### Auth
- `POST /api/auth/register` — register `{ name, email, password, role? }`
- `POST /api/auth/login` — login `{ email, password }`

### Events
- `GET /api/events` — list upcoming events (public)
- `GET /api/events/search` — search/filter (`name`, `venue`, `category`, `date_from`, `date_to`, `min_price`, `max_price`)
- `POST /api/events` — create event (**admin**, auth required)
- `PUT /api/events/:id` — update event (**admin**)
- `DELETE /api/events/:id` — delete event (**admin**)
- `POST /api/events/:id/book` — book tickets `{ "tickets": N }` (auth required)
- `POST /api/events/:id/add-seats` — add seats `{ "seats": N }` (**admin**)

### Bookings
- `GET /api/bookings/me` — my bookings (auth required)
- `POST /api/bookings/:id/cancel` — cancel a booking (owner only, before start)

## Setup & running locally

### Prerequisites
- Node.js v18+ (tested with v24)
- npm

### 1. Backend

```bash
cd backend
npm install
```

Create a `.env` (optional — defaults work for local dev):

```bash
cp .env.example .env
```

`.env` values:
```
PORT=4000
DB_PATH=./data/app.db
JWT_SECRET=change-me-in-production
```

Run the API (dev, with auto-reload):
```bash
npm run dev
```
The API starts at `http://localhost:4000`. The SQLite database file is created automatically under `backend/data/`.

Build & run production-style:
```bash
npm run build
npm start
```

### 2. Frontend

In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
The app runs at `http://localhost:5173`. The Vite dev server proxies `/api` requests to `http://localhost:4000`, so the frontend and backend work together with no extra config.

### 3. Using the app

1. Open `http://localhost:5173`.
2. Register a user (check “Register as admin” to get admin access for demo).
3. As admin, go to **Admin** to create events and add seats.
4. As a user, browse events on the home page, pick ticket count, and click **Book tickets**.
5. View/cancel your bookings on **My bookings**.

## Running tests

```bash
cd backend
npm test
```

The suite uses an isolated temporary SQLite database per test run (no effect on your dev data).

## Test report

Latest local run (Vitest + Supertest):

- **Test files:** 3 passed (3)
- **Tests:** 42 passed (42)
- **Duration:** ~2.5s

Suites:
- `tests/auth.test.ts` — registration, login, validation, duplicate email, wrong credentials
- `tests/events.test.ts` — admin create/update/delete/add-seats, auth/role guards, unique event code, listing upcoming only, search filters
- `tests/bookings.test.ts` — booking happy path, seat decrement, overbooking/invalid counts/past-event rejection, my-bookings, cancel (owner-only, no double-cancel, no cancel after start, seat return)

To generate a fresh report:
```bash
cd backend
npm test
```

## Screenshots

> Add screenshots of the running application here (home/events, booking, my bookings, admin dashboard, login/register).  
> To capture: run backend + frontend locally, then take screenshots and place them in a `screenshots/` folder and reference them below.

- `screenshots/home.png` — Events listing & search
- `screenshots/booking.png` — Booking flow
- `screenshots/my-bookings.png` — My bookings & cancel
- `screenshots/admin.png` — Admin event management
- `screenshots/auth.png` — Login/Register

## My AI Usage

### Which AI tools I used
- **OpenCode (GPT-5.4 mini)** — used as an in-session coding assistant to help plan and implement this kata.

### How I used them
- I used the AI assistant to help scaffold the project structure (Express + TypeScript backend, React + Vite frontend) and to draft the initial route/service layout.
- I used it to generate the first pass of API integration tests (Vitest + Supertest) covering the core business rules (unique event code, ticket validation, no past-event booking, booking record fields, cancellation rules), then ran and verified them.
- I used it to implement the SQLite schema/queries and the React UI pages (events listing/search, booking, my bookings, admin CRUD/add-seats).
- I reviewed the generated code, ran the test suite, fixed issues (config/build issues), and confirmed the behavior matches the assessment requirements.

### Reflection on impact
- AI sped up boilerplate (project wiring, test scaffolding, CRUD forms) so I could focus on the business rules and edge cases required by the brief.
- I treated AI output as a draft: I validated it by running tests, checking error cases, and making sure rules like seat accounting, ownership checks, and “no past event” booking were enforced server-side (not just in the UI).
- The main benefit was faster iteration; the main risk was silently wrong assumptions, which I mitigated by writing/running tests against the real API and an actual SQLite database.

### Notes on AI co-authorship / commits
- For any commit where an AI tool was used, I will include an AI co-author trailer as requested, for example:

```
Co-authored-by: OpenCode GPT-5.4 mini <AI@users.noreply.github.com>
```

## Prompts / AI chat history

Per the assessment instructions, the `prompts/` folder is included at the repo root for exporting/saving the exact AI chat/session history used for this assessment (un-summarized, unedited; credentials/personal info may be redacted). See `prompts/README.md`.
