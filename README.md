# 🎟️ Gather – Event Ticket Booking System

A full-stack event ticket booking platform built as a **Test-Driven Development (TDD) kata**.

Gather allows users to discover upcoming events, search and filter events, book tickets, and manage their reservations. Administrators can securely create, update, and manage events and ticket availability.

---

## ✨ Features

### 👤 Authentication & Authorization
- User registration and login using JWT authentication.
- Passwords securely hashed using bcrypt.
- Public registration creates standard user accounts only.
- Admin accounts are provisioned through a dedicated script.
- Protected routes with role-based access control.

### 🎫 Event Management
- Browse upcoming events without logging in.
- Search and filter events by:
  - Event name
  - Venue
  - Category
  - Date range
  - Minimum and maximum ticket price
- Admins can create, update, and delete events.
- Admins can add seats to existing events.

### 📋 Booking Management
- Book multiple tickets for an event.
- View personal bookings under **My Bookings**.
- Cancel bookings before the event starts.
- Automatically restore available seats after cancellation.

### 🔒 Business Rules & Validation
- Event codes must be unique.
- Ticket quantity must be a whole number greater than or equal to 1.
- Users cannot book more tickets than the available capacity.
- Past or already-started events cannot be booked.
- Booking records preserve the ticket price at the time of booking.
- Only the booking owner can cancel a booking.
- A booking cannot be cancelled more than once.
- Events with confirmed bookings cannot be deleted.

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS v4 |
| Routing | React Router |
| Backend | Node.js, Express, TypeScript |
| Database | SQLite, better-sqlite3 |
| Authentication | JWT, bcryptjs |
| Testing | Vitest, Supertest |
| Version Control | Git, GitHub |

---

## 📁 Project Structure

```text
Gather/
│
├── backend/
│   ├── src/
│   │   ├── db/              # Database initialization and schema
│   │   ├── middleware/      # Authentication and admin middleware
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   ├── scripts/         # Admin provisioning
│   │   ├── types/           # TypeScript types
│   │   ├── app.ts
│   │   └── server.ts
│   │
│   ├── tests/               # API integration tests
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # Application pages
│   │   ├── api.ts           # API client
│   │   ├── AuthContext.tsx  # Authentication state
│   │   └── types.ts
│   └── package.json
│
├── prompts/                 # AI prompt and session history
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js v18 or later (tested with v24)
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Riya10jain/gather-event-ticket-booking.git
cd gather-event-ticket-booking
```

### 2. Set Up the Backend

```powershell
cd backend
npm install
```

Create your environment file:

```powershell
Copy-Item .env.example .env
```

Configure the `.env` file:

```env
PORT=4000
DB_PATH=./data/app.db
JWT_SECRET=replace-with-a-long-random-secret
```

**Security note:** A strong `JWT_SECRET` is required in production. The server refuses to start in production if this secret is missing.

Start the backend:

```bash
npm run dev
```

Backend URL: `http://localhost:4000`

The SQLite database is created automatically under `backend/data/`.

### 3. Set Up the Frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

The Vite development server proxies API requests to the backend.

### 4. Create an Admin Account

Public registration cannot create administrator accounts.

To provision an initial admin account, run:

```powershell
cd backend
npm run create-admin -- --name="Admin User" --email="admin@example.com" --password="password123"
```

Alternatively, you can provide `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` environment variables.

The script does not overwrite existing users or automatically promote their roles.

### 5. Use the Application

1. Open `http://localhost:5173`.
2. Register a normal user account.
3. Log in using your credentials.
4. Log in with a separately provisioned admin account to access the Admin section.
5. Create events and manage ticket availability as an administrator.
6. Browse events and book tickets as a user.
7. View or cancel eligible bookings under **My Bookings**.

---

## 🔌 API Endpoints

### Authentication

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/auth/register` | Register a user | Public |
| POST | `/api/auth/login` | Log in | Public |

### Events

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/api/events` | List upcoming events | Public |
| GET | `/api/events/search` | Search and filter events | Public |
| POST | `/api/events` | Create an event | Admin |
| PUT | `/api/events/:id` | Update an event | Admin |
| DELETE | `/api/events/:id` | Delete an event | Admin |
| POST | `/api/events/:id/book` | Book event tickets | Authenticated |
| POST | `/api/events/:id/add-seats` | Add seats to an event | Admin |

### Bookings

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/api/bookings/me` | View personal bookings | Authenticated |
| POST | `/api/bookings/:id/cancel` | Cancel a booking | Booking owner |

**Booking request example:**

```json
{
  "tickets": 2
}
```

**Event search filters:**

The public search endpoint supports filters for event name, venue, category, date range, and minimum/maximum price.

---

## 🧪 Testing

The backend uses **Vitest and Supertest** for API integration testing.

Run the test suite:

```bash
cd backend
npm test
```

Build the backend:

```bash
npm run build
```

Build the frontend:

```bash
cd frontend
npm run build
```

### Latest Test Results

| Metric | Result |
|---|---:|
| Test files passed | 3 |
| Tests passed | 43 |
| Test files failed | 0 |
| Tests failed | 0 |

### Test Coverage Areas

- **Authentication:** Registration, login, input validation, duplicate email, invalid credentials, admin registration protection, and production JWT configuration.
- **Events:** Event creation, updating, deletion, seat management, authorization, unique event codes, public listing, and search filters.
- **Bookings:** Successful bookings, seat availability, invalid quantities, overbooking, past-event restrictions, booking history, ownership validation, cancellation, and seat restoration.

*Results above reflect the latest local test run reported during development.*

---

## 📸 Application Screenshots

Add genuine screenshots of the completed application in a `screenshots/` directory.

Suggested screenshots:

<img width="1920" height="1200" alt="0" src="https://github.com/user-attachments/assets/ce7cd929-b4d0-49ae-8aa9-ead0f429042b" />

<img width="1920" height="1200" alt="1" src="https://github.com/user-attachments/assets/916b7985-3310-4268-8377-0373e28d84ca" />

<img width="1920" height="1200" alt="3" src="https://github.com/user-attachments/assets/ddd23491-5740-404f-a7d9-68892235eb4e" />

<img width="1920" height="1200" alt="4" src="https://github.com/user-attachments/assets/d7d1925c-7c3e-46f9-a3b8-7ccc53cfefe1" />

<img width="1920" height="1200" alt="5" src="https://github.com/user-attachments/assets/bfcc109a-e577-4583-aa95-3bb6b8a6f71e" />

<img width="941" height="530" alt="6" src="https://github.com/user-attachments/assets/4a50bb15-7a48-4ccb-b34d-8e4b5722c7aa" />

---

## 🤖 AI Usage & Acknowledgement

### AI Tool Used

**OpenCode (GPT-5.4 mini)** was used as an AI coding assistant during development.

### How AI Was Used

- Inspected the existing codebase and helped identify gaps against assessment requirements.
- Assisted with backend routes, services, and business logic.
- Helped improve frontend validation and user experience.
- Assisted with authentication and security improvements.
- Helped write and update automated tests.
- Supported debugging and build verification.

### Reflection

AI assistance helped speed up debugging, repetitive coding tasks, and implementation.

However, AI-generated suggestions were treated as drafts rather than automatically trusted solutions. Code changes were reviewed and tested before acceptance.

One important learning was that security-related assumptions must be verified carefully. Server-side authorization, validation, and automated tests were particularly important.

### AI Co-authorship

For AI-assisted commits, the assessment specifies including an appropriate AI co-author trailer, such as:

```text
Co-authored-by: OpenCode GPT-5.4 mini <AI@users.noreply.github.com>
```

---

## 💬 Prompts & AI Chat History

The `prompts/` directory is included for the assessment's AI prompt and session history requirements.

It is intended to contain the relevant original AI conversation/session exports, unedited and un-summarized, except for necessary redaction of credentials or personal information.

Refer to `prompts/README.md` for details.

---

## 🔐 Security Notes

- Passwords are hashed before storage.
- JWT is used for authenticated API requests.
- Public registration cannot assign administrator privileges.
- Administrative operations require authorization.
- Production startup requires a configured JWT secret.
- Environment files and local database files should not be committed to GitHub.

---

## 👩‍💻 Author

**Riya Jain**

GitHub: [@Riya10jain](https://github.com/Riya10jain)

Project: [Gather – Event Ticket Booking System](https://github.com/Riya10jain/gather-event-ticket-booking)

---

*Built as a full-stack development and TDD practice project.*
