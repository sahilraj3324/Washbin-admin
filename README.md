# Washbin Admin

The internal web dashboard for operating Washbin. It is a React 19, TypeScript,
Vite, and Tailwind application backed by `Washbin-api`.

## Features

- Admin email/password login and session-scoped JWT authentication
- Live operational dashboard with counts, revenue, and recent bookings
- Customer search, status management, details, and saved addresses
- Partner search, verification decisions, suspension, and reactivation
- Booking oversight with status and type filters
- Category and service catalogue management
- Operational service-area management and coordinate-based coverage testing

Every data route used by this application is under `/admin/*` and protected by
the API's admin JWT guard.

## Setup

Requirements: Node.js 22 and a running `Washbin-api` instance.

```bash
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_BASE_URL` in `.env` to the API origin. Environment-specific
`.env` files are ignored by Git; `.env.example` documents the required key.

The app runs at `http://localhost:5173` by default.

## Commands

```bash
npm run dev      # development server
npm run build    # TypeScript and production build
npm run lint     # Oxlint
npm test         # Vitest unit tests
npm run preview  # preview the production build
```

## Authentication

The API returns an admin JWT from `POST /admin-auth/login`. The dashboard keeps
it in `sessionStorage`, so it is removed when the browser tab session ends. A
401 response clears the session and returns the operator to the login screen.

Create the initial API administrator with:

```bash
cd ../Washbin-api
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD='change-me' npm run seed:admin
```

Use a strong production password and configure `JWT_SECRET` on the API.
