# Smart Helpdesk & Ticket Management System

A deliberately small, role-based support platform: users create and follow their own tickets; agents work on assigned tickets; admins assign work and see reporting. It uses React/Vite, Express, MySQL (`mysql2` raw SQL), JWT and Socket.IO—no ORM, queue, or extra modules.

## Run it

```bash
docker compose up --build
```

Open http://localhost:5173. The backend seeds these accounts (all password `Password123!`):

| Role | Email |
| --- | --- |
| Admin | `admin@example.com` |
| Agent | `agent@example.com` |
| User | `user@example.com` |

The MySQL migration is mounted into the official image's initialization directory. `server/src/db/seed.js` is then run by the backend container after MySQL passes its health check. To reset local database data intentionally, run `docker compose down -v` before bringing it up again.

## Structure

```
server/src/routes       HTTP route definitions
server/src/controllers  request/response and raw SQL orchestration
server/src/middleware   JWT and role guards
server/src/db           mysql2 pool, SQL migration, seed
server/src/utils        tokens and ticket/SLA helpers
client/src              React UI, Axios auth layer, Socket client
```

## JWT design: short-lived access token + refresh cookie

1. Login/register returns a **15-minute access JWT** in JSON and sets a **7-day refresh JWT** as an `httpOnly`, `sameSite=strict` cookie.
2. React keeps only the access token in component state. It is never written to `localStorage`, so an injected script cannot simply read a durable token from browser storage.
3. Axios adds the in-memory access token as `Authorization: Bearer ...`. On a 401, one response interceptor calls `POST /api/auth/refresh`; the browser sends the unreadable cookie, and the API issues a fresh access JWT.
4. Route middleware verifies the access JWT, attaches `req.user`, then `requireRole('admin')` (or agent/user) checks authorization explicitly.

`secure: true` is used for refresh cookies when `NODE_ENV=production` (which requires HTTPS). It is intentionally false in the local HTTP Docker demo; deploy behind HTTPS with `NODE_ENV=production`.

## Socket.IO design

The browser passes the same short-lived access JWT in `socket.handshake.auth.token`. The server's Socket.IO middleware verifies it **before** accepting the connection and only then joins `user:<id>`. Ticket updates and comments are emitted to the ticket creator's room and, when present, the assigned agent's room. This scopes updates to the people involved instead of leaking events through a global broadcast. The client displays a live toast and reloads the affected ticket.

## SLA design

Ticket creation calculates `sla_due_at` in the backend: high = 4 hours, medium = 24 hours, low = 72 hours. Every five minutes, one Express-process interval runs a simple SQL `UPDATE` to mark overdue active tickets as `breached`. Resolved and closed tickets are excluded. This is intentionally suitable for a small single-server application; it avoids introducing a queue worker that this project does not need.

## Reporting SQL

`server/src/controllers/reportController.js` contains the actual aggregation queries:

- `GROUP BY status` for ticket counts.
- `AVG(TIMESTAMPDIFF(MINUTE, created_at, updated_at))` for resolved/closed ticket time.
- `COUNT(*) WHERE breached=TRUE` for SLA breach count.
- `LEFT JOIN users ... GROUP BY agent` for each agent's ticket count.

## API outline

- `POST /api/auth/register`, `/login`, `/refresh`, `/logout`
- `GET/POST /api/tickets`, `GET/PATCH/DELETE /api/tickets/:id`
- `PATCH /api/tickets/:id/assign` (admin)
- `POST /api/tickets/:id/comments`
- `GET /api/reports/dashboard` (admin)

All ticket list/detail authorization is enforced server-side: users see tickets they created, agents see assigned tickets, and admins see all tickets.
