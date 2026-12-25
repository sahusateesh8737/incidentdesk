# IncidentDesk

A small incident tracker for software teams, built with the MERN stack.

When a service breaks, small teams often handle it over chat. It becomes unclear who owns the problem, what has been tried and how long the fix took. IncidentDesk gives each incident an owner, a fixed status flow and a full timeline.

![Dashboard](docs/screenshots/dashboard.png)

## Features

- Register and log in, with `admin` and `member` roles
- Report incidents with a service and severity
- Claim an incident, or have an admin assign it
- Enforced status flow: `open → investigating → resolved`, with a required resolution note
- Timeline of every status change, assignment and comment
- Search, filters and pagination, stored in the URL
- Dashboard with status counts, unresolved incidents by severity, average resolution time and most affected services
- Service management for admins
- Admins can reopen a resolved incident with a reason, through the API

| Action | Member | Admin |
|---|---|---|
| View, report and comment | Yes | Yes |
| Claim an unassigned incident | Yes | Yes |
| Assign to someone else | No | Yes |
| Change status | Only if assigned | Yes |
| Reopen a resolved incident (API only) | No | Yes |
| Manage services | No | Yes |

## Technologies

- **Frontend:** React, React Router, Axios, Vite
- **Backend:** Node.js, Express 5, Mongoose, Zod, JWT, bcrypt
- **Database:** MongoDB
- **Tests:** Jest, Supertest

## Architecture

```
React page → Axios client → Express route → auth → validation → controller → service → MongoDB
```

```
server/src/
  routes/       URLs and the middleware each one needs
  middleware/   authentication, validation, error handling
  validators/   Zod schemas for request data
  controllers/  read the request, send the response
  services/     business rules and database queries
  models/       Mongoose schemas
client/src/
  api/          one Axios client and error format
  context/      logged-in user
  hooks/        useFetch, useSubmit
  components/   shared UI
  pages/        one file per screen
```

**Design decisions**

- The timeline is embedded in the incident, so a status change and its timeline entry are saved in one atomic update.
- Status and assignment updates only apply if the incident is still in the state that was checked. If two people act at once, the second gets a `409` instead of overwriting the first.
- Services are deactivated, not deleted, so old incidents keep a valid reference.
- Registration always creates a `member`. A `role` sent by the client is ignored.

## Setup

You need Node.js 22 or later and MongoDB running locally or on Atlas.

```bash
# Backend
cd server
npm install
cp .env.example .env     # then set JWT_SECRET and SEED_PASSWORD
npm run seed             # optional sample data, only works on an empty database
npm run dev              # http://localhost:5000

# Frontend, in a second terminal
cd client
npm install
npm run dev              # http://localhost:5173
```

The seed creates `admin@example.com`, `asha@example.com` and `ravi@example.com`, all with your `SEED_PASSWORD`. Use a strong one on any public deployment.

## API

All routes start with `/api`. All except register, login and health need `Authorization: Bearer <token>`.

| Method | Path | Access |
|---|---|---|
| GET | `/health` | public |
| POST | `/auth/register`, `/auth/login` | public |
| GET | `/auth/me` | logged in |
| GET | `/users` | admin |
| GET | `/services` | logged in |
| POST | `/services` | admin |
| PATCH | `/services/:id` | admin |
| GET, POST | `/incidents` | logged in |
| GET | `/incidents/:id` | logged in |
| PATCH | `/incidents/:id/status` | assignee or admin |
| PATCH | `/incidents/:id/assignee` | admin, or a member claiming |
| POST | `/incidents/:id/reopen` | admin |
| POST | `/incidents/:id/comments` | logged in |
| GET | `/dashboard` | logged in |

Errors always look like this:

```json
{ "error": { "message": "Validation failed", "fields": { "title": "Title is required" } } }
```

## Tests

```bash
cd server
npm test
```

This downloads a temporary MongoDB on first use. To use your own instead:
`MONGO_TEST_URI=mongodb://127.0.0.1:27017 npm test`. Each test file creates and deletes its own randomly named database.

The tests cover login, permissions, validation, the status flow, reopening, simultaneous updates, filters and the dashboard calculations.

## Screenshots

![Incident list](docs/screenshots/incidents.png)
![Incident detail](docs/screenshots/incident-detail.png)

## Known limitations

- Reopening is available through the API only
- No email alerts, real-time updates or password reset
- The JWT is kept in `localStorage`, which an XSS attack could read; an `httpOnly` cookie would be safer
- Search covers titles only and does not use an index
- The frontend has no automated tests yet

## AI development experience

The initial version of this project was generated with Claude Code.

### Tasks where I used Code0

| Task | How Code0 helped | What I verified myself | Outcome |
|---|---|---|---|
| Understand concurrent incident updates | Explained how `updateIfUnchanged` checks the current state before applying an update | Compared the explanation with the code in `incidentService.js` | Understood why the second of two simultaneous changes gets a `409`; no code changed |
| Plan the admin reopen endpoint | Identified the route, validation, controller and service changes, the risks and the test cases | Reviewed the plan against the existing project patterns and status rules before it was approved | An approved plan that reuses `updateIfUnchanged` |
| Implement the reopen endpoint | Added `POST /api/incidents/:id/reopen`, its validation and the atomic update | Read the changes and checked that only admins can reopen, a reason is required and the resolution fields are cleared | Admins can reopen resolved incidents, and the reason is saved in the timeline |
| Test the reopen endpoint | Wrote four tests: admin success, member `403`, missing reason `400` and unresolved incident `409` | Ran `npm --prefix server test -- --runInBand tests/incidents.test.js` and checked the results | All 15 incident tests passed |
