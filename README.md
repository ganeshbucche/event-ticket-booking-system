# StagePass – Event Ticket Booking System

StagePass is a web application where users can explore upcoming events, book tickets, and manage their bookings. Admin users can add new events, update event details, delete events, and manage available seats.

I built this project using Test-Driven Development. My main goal was to create a simple and easy-to-use application while making sure that the backend works correctly, especially when booking and cancelling tickets.

## Technologies Used

**Backend**
- Node.js and TypeScript
- Express.js
- SQLite
- JWT for authentication
- bcryptjs for password hashing

**Frontend**
- React.js
- TypeScript
- Vite
- Tailwind CSS

**Testing and Tools**
- Vitest
- Supertest
- React Testing Library
- Git and GitHub

## Features

### 1. User Authentication
- Users can create an account and log in.
- Passwords are stored securely using bcryptjs.
- JWT tokens are used to protect private pages and APIs.
- The application supports two roles: User and Admin.

### 2. Event Management
- View all upcoming events.
- Search events by name, venue, category, date, and ticket price.
- Admins can create, update, and delete events.
- Every event has a unique event code.
- Admins can add more seats to an existing event.

### 3. Ticket Booking
- Users can book one or more tickets.
- The system checks whether enough seats are available.
- Users cannot book tickets for events that have already started.
- The total amount is calculated automatically.
- Available seats are updated after a successful booking.
- Booking details are saved in the database.

### 4. Booking Cancellation
- Users can see all their previous bookings.
- Users can cancel their own bookings before the event starts.
- Cancelled bookings are marked as cancelled.
- The cancelled tickets are added back to the available seats.
- A booking cannot be cancelled more than once.

### 5. Frontend
- Simple login and registration pages.
- Homepage showing upcoming events.
- Search and filter options.
- Ticket booking popup with total price.
- My Bookings page.
- Admin dashboard for managing events and seats.
- Responsive design for different screen sizes.

## Project Structure

```text
event-ticket-booking/
│
├── backend/
│   ├── src/
│   │   ├── app.ts
│   │   ├── config.ts
│   │   ├── index.ts
│   │   ├── db/
│   │   ├── errors/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── repositories/
│   │   ├── services/
│   │   ├── controllers/
│   │   ├── routes/
│   │   └── utils/
│   └── tests/
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── context/
│   │   ├── components/
│   │   └── pages/
│   └── tests/
│
├── docs/
│   └── screenshots/
│
├── prompts/
│
└── README.md
```

## How to Run the Project

Make sure you have installed:
- Node.js version 22.5 or above
- npm version 10 or above

### Step 1: Clone the Repository

```bash
git clone https://github.com/ganeshbucche/event-ticket-booking-system.git
cd event-ticket-booking-system
```

### Step 2: Install Dependencies

```bash
npm run install:all
```

### Step 3: Start the Backend

Open a terminal and run:

```bash
npm run dev:backend
```

The backend will run at `http://localhost:4000`.

### Step 4: Start the Frontend

Open another terminal and run:

```bash
npm run dev:frontend
```

The frontend will run at `http://localhost:5173`.

The SQLite database is created automatically when the backend starts. Sample events and demo accounts are also added.

To add the sample data manually, run:

```bash
npm --prefix backend run seed
```

### Demo Login Details

| Role  | Email                  | Password    |
| ----- | ---------------------- | ----------- |
| User  | `user@stagepass.com`   | `User@123`  |
| Admin | `admin@stagepass.com`  | `Admin@123` |

### Environment Variables

These variables can be changed according to your requirements.

| Variable         | Default Value                              |
| ---------------- | ------------------------------------------ |
| `PORT`           | `4000`                                     |
| `JWT_SECRET`     | `dev-stagepass-jwt-secret-change-in-prod`  |
| `JWT_EXPIRES_IN` | `24h`                                      |
| `DB_PATH`        | `./data/event_booking.db`                  |

## Screenshots

### Login Page
![Login Page](docs/screenshots/01-auth-login.png)

### Events Dashboard
![Events Dashboard](docs/screenshots/02-events-dashboard.png)

### Ticket Booking
![Booking Modal](docs/screenshots/03-book-modal.png)

### My Bookings
![My Bookings](docs/screenshots/04-my-bookings.png)

### Admin Dashboard
![Admin Dashboard](docs/screenshots/05-admin-dashboard.png)

## Testing

I used Vitest, Supertest, and React Testing Library to test the application.

My focus was to check whether the application handles both normal situations and invalid requests correctly.

### How to Run Tests

Run all tests:

```bash
npm test
```

To check backend test coverage:

```bash
npm --prefix backend run test:coverage
```

### Test Results

**Backend**
- 4 test files passed.
- 34 tests passed.
- 93.36% statement and line coverage.
- 85.00% branch coverage.
- 96.62% function coverage.

The backend tests cover:
- User registration and login.
- Duplicate email and event code validation.
- Event creation, updating, and deletion.
- Ticket booking and seat availability.
- Booking cancellation.
- Invalid requests and other edge cases.

**Frontend**
- 3 test files passed.
- 6 tests passed.

The frontend tests cover:
- Login and registration.
- Events dashboard.
- My Bookings page.

**Build Results**

Both backend and frontend production builds completed successfully without errors.

## My AI Usage

### AI Tools Used
- **Google Gemini / Antigravity AI**: Used as a coding and TDD pair-programming assistant during development.

### How I Used AI
- **Architecture & Database Design**: Brainstormed the layered Express architecture (`repositories -> services -> controllers -> routes`) and the SQLite schema (`users`, `events`, `bookings`).
- **Test-Driven Development**: Generated initial Red-Green-Refactor test cases with Vitest, Supertest, and React Testing Library, then reviewed and expanded edge-case coverage (unique event codes, past-event guards, double-cancellation prevention, and decimal rounding).
- **UI & Refactoring**: Accelerated Tailwind CSS component styling and extracted shared input validation helpers.

### Reflection
AI tools significantly sped up boilerplate creation and test authoring, letting me focus on verifying transactional correctness, security boundaries, and user experience. Every generated change was reviewed and verified through automated tests and browser testing.
