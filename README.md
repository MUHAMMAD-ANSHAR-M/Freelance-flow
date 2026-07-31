# FreelanceFlow

A B2B SaaS app that replaces the Trello + Excel + Word juggle freelancers do
with one dashboard: **Client → Project → Task** relational data, a time
tracking engine, and PDF invoice generation.

Stack: **React (Vite) + Tailwind** on the frontend, **Node/Express + MongoDB
(Mongoose)** on the backend, JWT auth, `pdfkit` for invoices, `recharts` for
the financial charts.

---

## Repository layout

```
freelanceflow/
├── server/                 Express API
│   ├── src/
│   │   ├── config/db.js        MongoDB connection
│   │   ├── models/              User, Client, Project, Task, TimeLog, Invoice
│   │   ├── middleware/          auth.js (JWT), tierLimit.js (Free/Pro gating)
│   │   ├── routes/              /api/auth, /clients, /projects, /tasks,
│   │   │                        /timelogs, /invoices, /dashboard
│   │   └── server.js
│   └── seed/sampleDataLoader.js  demo data loader
└── client/                 React app
    └── src/
        ├── api/axios.js         axios instance, injects JWT on every request
        ├── context/             AuthContext, TimerContext
        ├── components/          Navbar (persistent timer lives here), ProtectedRoute
        └── pages/                Login, Register, Dashboard, Clients, Projects,
                                   ProjectDetail, Tasks
```

---

## Getting it running locally

### 1. Database

You need a MongoDB instance. Easiest options:
- **Local**: install MongoDB Community Server and run `mongod`, or run
  `docker run -d -p 27017:27017 mongo`.
- **Atlas (free tier)**: create a cluster at mongodb.com/atlas and copy the
  connection string.

### 2. Backend

```bash
cd server
cp .env.example .env       # then edit MONGODB_URI / JWT_SECRET if needed
npm install
npm run seed                # loads a demo account: demo@freelanceflow.dev / password123
npm run dev                 # starts on http://localhost:5000
```

### 3. Frontend

```bash
cd client
cp .env.example .env        # VITE_API_URL, defaults to http://localhost:5000/api
npm install
npm run dev                 # starts on http://localhost:5173
```

Log in with the seeded demo account, or register a new one from `/register`.

---

## Logic explanations

### Persistent timer across navigation

The stopwatch doesn't live in component state — a `useState` timer resets to
zero the instant React unmounts the component (e.g. navigating from a
project page to Tasks). Instead, `TimerContext` writes only
`{ projectId, projectName, startTime }` to `localStorage` when you hit
**Start**. On every render, elapsed time is recomputed as
`Date.now() - startTime`, and a `setInterval` just re-triggers that
recomputation once a second to update the display. Because only the *start
timestamp* is persisted — never a running counter — there's no drift, and
the timer looks continuous even across a full page refresh. The Navbar reads
from the same context, so the running timer is visible from every page, and
hitting **Stop** sends `{ project, startTime, endTime }` to
`POST /api/timelogs/stop`, where the server (not the client) computes the
authoritative duration.

### Time Tracking × Hourly Rate = Invoice Amount

Every `TimeLog` snapshots the hourly rate that applied *at the time the work
was logged* (`hourlyRateSnapshot`), resolved as: project-level
`hourlyRate` override, else the client's `defaultHourlyRate`. This means a
freelancer can raise their rate for new clients without silently
re-pricing time they already logged. The invoice generator
(`POST /api/invoices`) pulls all `billed: false` logs for a client in a date
range, computes `amount = (durationMinutes / 60) * hourlyRateSnapshot` per
log, sums them into `totalAmount`, and flips those logs to `billed: true`
atomically with the invoice's creation — so a log can never be billed twice.

### Multi-tenancy and data isolation

Every document (`Client`, `Project`, `Task`, `TimeLog`, `Invoice`) carries an
`owner` field set to `req.user.id`. Every single query in every route filters
on `{ owner: req.user.id, ... }` — there is no route that reads or writes
tenant data without that filter. `middleware/auth.js` is the only place a JWT
is verified; once it attaches `req.user`, every downstream handler trusts
`req.user.id` as the tenant key. This is enforced consistently rather than
per-endpoint, so adding a new resource type just means following the same
pattern.

### Freemium tiering

`middleware/tierLimit.js` holds two small guards: `enforceClientLimit` (blocks
creating a 3rd client on Free) and `requirePro` (blocks the PDF invoice
route). Both run as normal Express middleware ahead of the route handler, so
the limit is enforced server-side regardless of what the frontend shows —
the frontend UI hints (e.g. "2/2 clients used" on the Clients page) are a
courtesy, not the actual gate.

---

## API reference

| Method | Route | Notes |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | returns `{ token, user }` |
| GET | `/api/auth/me` | current user |
| GET/POST/PUT/DELETE | `/api/clients` | DELETE archives, doesn't hard-delete |
| GET/POST/PUT/DELETE | `/api/projects` | GET `:id` includes burn-rate calc |
| GET/POST/PUT/DELETE | `/api/tasks` | `/tasks/upcoming?days=7` for dashboard |
| GET/POST/DELETE | `/api/timelogs`, `/timelogs/manual`, `/timelogs/stop` | |
| GET/POST | `/api/invoices`, `/invoices/preview`, `/invoices/:id/pdf` | PDF is Pro-gated |
| GET | `/api/dashboard/summary`, `/dashboard/revenue`, `/dashboard/outstanding` | |

---

## What's next (not yet built)

- Deployment config (Render/Railway for the API, Vercel/Netlify for the
  client) — the app is deploy-ready but no hosting has been wired up yet.
- Invoice status transitions triggering emails (Sent/Overdue reminders).
- Editing/soft-deleting individual line items on a draft invoice before it's finalized.
