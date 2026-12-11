# StagePass — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built using Test-Driven Development (TDD) with **Node.js, TypeScript, Express, SQLite (`node:sqlite`)** on the backend and **React, TypeScript, Vite, Tailwind CSS** on the frontend.

---

## Key Features

### Backend REST API
- **Authentication & Authorization**: User registration (`POST /api/auth/register`) and login (`POST /api/auth/login`) with `bcryptjs` password hashing and JWT bearer tokens. Role-based access control (`user` vs `admin`).
- **Event Management (Protected)**:
  - `GET /api/events`: Lists all upcoming events sorted chronologically.
  - `GET /api/events/search`: Multi-criteria filtering by `name`, `venue`, `category`, date range (`startDate`, `endDate`), and price range (`minPrice`, `maxPrice`).
  - `POST /api/events` *(Admin only)*: Creates events with unique case-insensitive `eventCode` enforcement.
  - `PUT /api/events/:id` *(Admin only)*: Updates event details while preserving unique `eventCode`.
  - `DELETE /api/events/:id` *(Admin only)*: Deletes an event.
- **Bookings & Seat Inventory (Protected)**:
  - `POST /api/events/:id/book`: Atomically validates ticket counts (`>= 1`, whole number, `<= seatsAvailable`), blocks past events, snapshots `totalPrice`, creates a `confirmed` booking, and decrements `seatsAvailable` inside a SQLite transaction.
  - `POST /api/events/:id/add-seats` *(Admin only)*: Adds whole-number seat inventory to an event.
  - `GET /api/bookings/me`: Returns the authenticated user's bookings with event details.
  - `POST /api/bookings/:id/cancel`: Owner-only cancellation before the event start time; prevents double cancellation and atomically restores `seatsAvailable`.

### Frontend SPA
- **Authentication View**: Sign In / Create Account tabs with validation, error banners, and one-click demo credential fillers.
- **Events Dashboard**: Responsive grid of upcoming events with category badges, seat availability indicators, and expandable Search & Filter bar (name, venue, category, date range, price range).
- **Ticket Booking Modal**: Live total price calculation and disabled states for sold-out or already-started events.
- **My Bookings Page**: Displays booking history, status pills (`confirmed` / `cancelled`), and eligible **Cancel Booking** actions.
- **Admin Controls**: Create, edit, delete events, add seats, and toggle past-event visibility.

---

## Architecture & Project Structure

```text
event-ticket-booking/
├── backend/
│   ├── src/
│   │   ├── app.ts                 # Express app composition root
│   │   ├── config.ts              # Environment configuration
│   │   ├── index.ts               # Server startup & graceful shutdown
│   │   ├── db/
│   │   │   ├── database.ts        # SQLite schema, WAL mode & transactions
│   │   │   └── seed.ts            # Idempotent demo users & sample events
│   │   ├── errors/AppError.ts     # Typed HTTP errors (400, 401, 403, 404, 409)
│   │   ├── middleware/            # JWT auth guard & centralized error handler
│   │   ├── models/types.ts        # Domain & DTO TypeScript interfaces
│   │   ├── repositories/          # SQLite data access layer
│   │   ├── services/              # Business logic & transaction boundaries
│   │   ├── controllers/           # HTTP request/response mapping
│   │   ├── routes/                # Express routers
│   │   └── utils/validators.ts    # Shared input validation helpers
│   └── tests/                     # Vitest + Supertest integration & edge-case tests
├── frontend/
│   ├── src/
│   │   ├── api/client.ts          # Typed fetch wrapper for backend REST API
│   │   ├── context/AuthContext.tsx
│   │   ├── components/            # Navbar, SearchFilterBar, EventCard, Modals
│   │   └── pages/                 # AuthPage, EventsDashboard, MyBookingsPage
│   └── tests/                     # Vitest + React Testing Library UI tests
├── docs/screenshots/              # Captured application screenshots
└── prompts/                       # Raw AI session chat transcripts
```

---

## Local Setup & Running

### Prerequisites
- **Node.js** `>= 22.5` (tested on **Node.js v24.19.0**, which provides built-in `node:sqlite`)
- **npm** `>= 10`

### 1. Install Dependencies
From the repository root:

```bash
npm run install:all
```

### 2. Run Backend & Frontend in Development
Open two terminals at the repository root:

```bash
# Terminal 1 — Backend API (http://localhost:4000)
npm run dev:backend
```

```bash
# Terminal 2 — Frontend Vite Dev Server (http://localhost:5173)
npm run dev:frontend
```

On first startup, the backend initializes a persistent SQLite database at `backend/data/event_booking.db` and automatically seeds demo accounts and 6 sample events. You can also seed manually via:

```bash
npm --prefix backend run seed
```

### Demo Accounts
| Role  | Email                  | Password    |
| ----- | ---------------------- | ----------- |
| User  | `user@stagepass.com`   | `User@123`  |
| Admin | `admin@stagepass.com`  | `Admin@123` |

### Environment Variables (Optional)
| Variable         | Default                                    | Description                     |
| ---------------- | ------------------------------------------ | ------------------------------- |
| `PORT`           | `4000`                                     | Backend HTTP server port        |
| `JWT_SECRET`     | `dev-stagepass-jwt-secret-change-in-prod`  | Secret key for signing JWTs     |
| `JWT_EXPIRES_IN` | `24h`                                      | JWT expiration duration         |
| `DB_PATH`        | `./data/event_booking.db`                  | Path to SQLite database file    |

---

## Screenshots

### Sign In & Demo Quick-Fill
![Sign In Page](docs/screenshots/01-auth-login.png)

### Upcoming Events Dashboard & Filters
![Upcoming Events Dashboard](docs/screenshots/02-events-dashboard.png)

### Book Tickets Modal with Live Total
![Book Tickets Modal](docs/screenshots/03-book-modal.png)

### My Bookings & Cancellation
![My Bookings Page](docs/screenshots/04-my-bookings.png)

### Admin Controls (Add Seats, Edit, Delete, Create Event)
![Admin Dashboard](docs/screenshots/05-admin-dashboard.png)

---

## Test Report

Run all backend and frontend tests from the repository root:

```bash
npm test
```

Run backend coverage report:

```bash
npm --prefix backend run test:coverage
```

### Latest Verified Results
- **Backend (`vitest run --coverage`)**: **4 test files passed, 34/34 tests passed**
  - `tests/auth.test.ts` (8 tests): registration, email normalization, duplicate rejection, privilege-escalation guard, login validation
  - `tests/events.test.ts` (10 tests): auth/admin guards, event creation, duplicate `eventCode` conflict, upcoming event ordering, multi-filter search, update/delete
  - `tests/bookings.test.ts` (12 tests): transactional ticket booking, historical price snapshot, invalid count/past-event rejection, `add-seats`, `bookings/me`, owner-only cancellation, double-cancel prevention, post-start cancellation block
  - `tests/edgeCases.test.ts` (4 tests): malformed JWT handling, exact sold-out boundary, decimal total rounding, malformed JSON, `YYYY-MM-DD` `endDate` normalization
  - **Code Coverage (`v8`)**: **93.36% Statements / Lines**, **85.00% Branches**, **96.62% Functions**
- **Frontend (`vitest run`)**: **3 test files passed, 6/6 tests passed**
  - `tests/AuthPage.test.tsx` (2 tests)
  - `tests/EventsDashboard.test.tsx` (3 tests)
  - `tests/MyBookingsPage.test.tsx` (1 test)
- **Production Builds (`npm run build`)**: Backend `tsc` and Frontend `tsc -b && vite build` passed with zero errors.

---

## My AI Usage

### AI Tools Used
- **Antigravity (powered by Google Gemini)**: Used as an interactive pair-programming assistant throughout planning, TDD Red-Green-Refactor cycles, implementation, debugging, and verification.

### How AI Was Used
1. **Architecture & Schema Planning**: Brainstormed the layered backend architecture (`repositories -> services -> controllers -> routes`) and designed the SQLite schema (`users`, `events`, `bookings`) with foreign-key constraints, case-insensitive uniqueness on `email` and `event_code`, and transaction boundaries.
2. **Test-Driven Development (Red-Green-Refactor)**: Generated initial failing Supertest integration test suites (`auth.test.ts`, `events.test.ts`, `bookings.test.ts`) and React Testing Library component tests (`AuthPage.test.tsx`, `EventsDashboard.test.tsx`, `MyBookingsPage.test.tsx`) prior to implementing application code, then iterated on edge cases (decimal rounding, date-only search boundaries, historical price snapshots).
3. **Implementation & Refactoring**: Assisted with boilerplate for Express controllers/services, Tailwind UI components/modals, and extracting duplicated validation logic into `backend/src/utils/validators.ts`.
4. **Browser E2E Verification**: Wrote a `playwright-core` verification script against headless Chrome to verify zero runtime/HTTP errors and capture screenshots of the live application.

### Reflection on Workflow Impact
Using an AI assistant accelerated scaffolding and repetitive test-case authoring while allowing me to focus closely on business-rule invariants (such as preventing double-cancellation, guarding against seat overbooking inside SQLite `BEGIN IMMEDIATE` transactions, and preventing role-escalation during signup). Reviewing every generated test and running strict TypeScript checks caught subtle issues early—for example, adding ARIA `role="tab"` semantics when React Testing Library surfaced duplicate button queries on `AuthPage`, and normalizing `YYYY-MM-DD` `endDate` query filters to include the full day.
