# AI Recruitment Platform — Frontend

TanStack Start (SSR/BFF) · TanStack Router · TanStack Query · TanStack Form + Zod ·
Tailwind CSS v4 · shadcn/ui · lucide-react · sonner. Node 24 + npm.

The browser never calls the backend services directly and never sees JWTs:
server functions proxy the API gateway with HttpOnly cookies (`access_token` /
`refresh_token`). See `../frontend-plan.md` for the full architecture and phase plan.

## Run locally

Prereqs: Node 24, npm, and the backend stack (gateway on `:8080`).

```bash
# from this directory
cp .env.example .env.local   # API_BASE_URL only — see below
npm ci
npm run dev                  # http://localhost:3000
```

Scripts: `dev` (port 3000), `build` + `start` (production preview on `0.0.0.0:3000`),
`typecheck` (`tsc --noEmit`).

## Environment

| Variable | Where | Purpose |
|---|---|---|
| `API_BASE_URL` | server only (`.env.local`) | Gateway base, e.g. `http://localhost:8080/api/v1` |

Never put `JWT_SECRET`, `INTERNAL_API_KEY`, or `GROQ_API_KEY` in any frontend env
file — `.env*` (except `.env.example`) is gitignored. Tokens live only in HttpOnly
cookies set by the BFF.

## Docker (recommended)

From the repo root, the `frontend` service in `docker-compose.yml` builds
`frontend/Dockerfile` (Node 24, `npm ci`, production build), publishes `:3000`,
joins `airecruit-net`, gets `API_BASE_URL=http://api-gateway:8080/api/v1`, and
waits for the gateway to be healthy:

```bash
docker compose up -d --build        # full stack incl. frontend on :3000
docker compose up -d --build frontend   # frontend only (needs the rest up)
```

## Smoke test

End-to-end check against a running stack, mirroring the Postman collection's
positive flows (register → profile/CV → publish → apply → recruiter status →
AI match → admin moderate):

```powershell
# from the repo root, stack up first: docker compose up -d --build
.\frontend\scripts\smoke.ps1
.\frontend\scripts\smoke.ps1 -AdminEmail admin@example.com -AdminPassword <pw>
```

Notes: AI steps warn-and-continue on 502/503 (no `GROQ_API_KEY` configured) rather
than fabricating scores; the admin step needs a pre-provisioned ADMIN account
(admins cannot self-register) via `-AdminEmail/-AdminPassword` or
`SMOKE_ADMIN_EMAIL`/`SMOKE_ADMIN_PASSWORD`.

> **Known backend issue found while verifying this script (2026-12-20):** against
> `docker compose up -d --build`, `POST /auth/register` returns 500
> ("Unexpected server error") — also when calling auth-service/candidate-service
> directly inside the compose network, so it is not a gateway/frontend issue.
> Each service's `GlobalExceptionHandler.handleOther` swallows the exception
> without logging, so no stack trace is available. This predates the frontend
> (Docker runtime was never verified for the backend) and is out of scope for
> Phase 8; the smoke script correctly reports it as FAIL at the register step.
> Follow-up: log the exception in `handleOther`, then debug register.

## Hardening notes (Phase 8)

- Loading skeletons, empty states (`EmptyState`), and error states (`ErrorState`)
  cover every route; the root route provides 404/error fallbacks.
- Form schemas mirror backend Bean Validation constraints; uncapped backend
  fields (job `description`, profile URLs, register `fullName`) are deliberately
  left uncapped in the UI so valid input is never rejected client-side.
- A11y: skip-to-content link, `aria-current` on nav, labelled icon buttons,
  `aria-hidden` skeletons, focus-visible rings, `prefers-reduced-motion` support,
  and light/dark token contrast checked against `--muted-foreground`.
