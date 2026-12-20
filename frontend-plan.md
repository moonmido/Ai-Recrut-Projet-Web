# Frontend Plan — AI Recruitment Platform

**Location:** `frontend/` (new, standalone — not a Maven module, no root `package.json` workspaces)
**Stack:** TanStack Start (Vite + Nitro SSR) · TanStack Router (file-based) · TanStack Query ·
TanStack Form + Zod · Tailwind CSS v4 · shadcn/ui · lucide-react · sonner
**Tooling:** Node 24 + npm (bun absent on host) · dev server `:3000` (gateway CORS already allows
`http://localhost:3000` and `http://localhost:5173` — see
`backend/api-gateway/.../config/CorsConfig.java`)
**Language/theme:** English UI, light/dark toggle (shadcn CSS-variable theming)
**Backend:** gateway only — `http://localhost:8080/api/v1`. Never call services directly
(8081–8085 are internal-only; downstream auth trusts spoofable `X-User-*` headers) and never
expose `/internal/**` (`X-Internal-Api-Key`).

## Decisions made

| Decision | Choice |
|---|---|
| Auth / SSR | **HttpOnly-cookie BFF** — server functions proxy the gateway; tokens never reach browser JS |
| Scope order | Scaffold + public/auth first, then role-by-role in separated phases (below) |
| Package manager / port | npm, `:3000` |
| UI language / theme | English, light + dark toggle |

## Architecture

### Folder structure (target)

```
frontend/
├── package.json                 # npm, lockfile committed
├── components.json              # shadcn: style base-nova, rsc:false, cssVariables, lucide
├── vite.config.ts               # tanstackStart() plugin, @/* alias
├── tsconfig.json                # paths @/* -> ./src/*
├── .env.example                 # API_BASE_URL only (server-side); no secrets, no VITE_ token vars needed
├── .gitignore                   # node_modules, .output, .tanstack, .nitro, .env*, *.tsbuildinfo, coverage
└── src/
    ├── router.tsx               # createRouter + QueryClient context
    ├── start.ts                 # createStart + CSRF middleware (default if omitted)
    ├── routes/
    │   ├── __root.tsx           # shell, providers, Toaster, theme
    │   ├── index.tsx            # landing + featured published jobs
    │   ├── jobs/
    │   │   ├── index.tsx        # public search (always ?status=PUBLISHED, see gotchas)
    │   │   └── $jobId.tsx       # public detail + Apply (candidate only)
    │   ├── (auth)/login.tsx register.tsx
    │   ├── _authenticated/      # beforeLoad guard -> loader getMe()
    │   │   ├── dashboard.tsx    # role redirector
    │   │   ├── candidate/       # profile, cv, my-applications (+ $id)
    │   │   ├── recruiter/       # jobs, jobs/$id/applications, candidates, ai-match
    │   │   └── admin/           # users, jobs (moderation)
    │   └── api/cv-download/$documentId.ts   # server route: binary proxy for CV downloads
    ├── features/                # per-domain UI (auth, jobs, candidates, applications, ai, admin)
    │   └── <domain>/{components, schemas.ts, api.ts(not needed if server fns), types.ts}
    ├── lib/
    │   ├── api.server.ts        # SERVER-ONLY fetch to gateway (Authorization from cookie)
    │   ├── auth.functions.ts    # login/register/refresh/logout/getMe server fns (setCookie)
    │   ├── *.functions.ts       # createServerFn wrappers per domain (client-safe imports)
    │   ├── errors.ts            # parse gateway/service error envelopes -> ApiError
    │   └── utils.ts             # cn re-export
    ├── components/ui/           # shadcn components (added incrementally per phase)
    └── styles/globals.css       # Tailwind v4 @import "tailwindcss" + shadcn theme vars
```

### BFF auth design (Phase 1, critical)

- Login/register/refresh/logout are `createServerFn({method:'POST'})` in `auth.functions.ts`:
  handler calls gateway server-side (`src/lib/api.server.ts`, base from server env
  `API_BASE_URL`, default `http://localhost:8080/api/v1` locally,
  `http://api-gateway:8080/api/v1` in Docker), then `setCookie`:
  - `access_token` — httpOnly, `SameSite=Lax`, `Secure` in prod, `Max-Age` ≈ `expiresInMs` (15 min)
  - `refresh_token` — httpOnly, `SameSite=Lax`, `Secure` in prod, `Max-Age` ≈ 7 days
  Browser JS never sees tokens. `UserResponse{id,email,role,enabled,createdAt}` is the session
  shape returned to the client.
- Every protected server fn: read access cookie -> forward `Authorization: Bearer …` ->
  on 401, single refresh attempt (refresh fn rotates both tokens, re-sets cookies, retry once)
  -> on refresh failure, clear cookies and `throw redirect({to:'/login'})`.
- **Refresh race:** rotation revokes the old refresh token, so parallel server fns after expiry
  can race. Mitigate with an in-process single-flight/mutex around refresh + retry; note it as a
  known risk for multi-instance deployments (users would just re-login).
- Guards: `_authenticated` layout `beforeLoad` calls `getMe()` server fn, stores user in router
  context; role-mismatch -> redirect to `/dashboard` (which redirects by role:
  CANDIDATE->`/candidate`, RECRUITER->`/recruiter`, ADMIN->`/admin`).
  Role gating is UX only — backend re-enforces ownership (403) and the UI must surface it.
- Logout: requires access header + `{refreshToken}` body at gateway (not public) — BFF reads the
  cookie, calls `POST /auth/logout`, clears cookies regardless of result.
- CV download: server route `routes/api/cv-download/$documentId.ts?from=me|staff` streams the
  gateway binary (auth from cookie) preserving `Content-Disposition`/content-type; UI links to it.
- CV upload: server fn receives `FormData`, forwards as multipart (part name `file`) to
  `POST /candidates/me/cv`. Validate client-side first (PDF/DOCX, ≤10 MB) but surface backend
  400/422/503 distinctly.
- Env: frontend `.env.example` documents only `API_BASE_URL`. Never put `JWT_SECRET`,
  `INTERNAL_API_KEY`, or `GROQ_API_KEY` in any frontend env. `.env.local` must be gitignored.

### Shared API conventions (all phases)

- Two list shapes: Spring `Page<T>` `{content,totalElements,totalPages,number,size,first,last,…}`
  (jobs, applications) vs bare arrays (candidate search, applications-by-job, recommendations,
  admin users). Normalise in the server-layer per endpoint; never assume one shape.
- Error envelope `{timestamp,status,error,message,path,details?[]}` (gateway 401s omit
  `timestamp/details`). Parse `message` + `details[]` into form field errors / toasts; never
  string-match messages.
- Types: mirror backend DTOs with Zod schemas in `features/<domain>/schemas.ts`
  (UUID/Instants as strings, salaries as numbers). Zod schemas double as server-fn validators
  and TanStack Form schemas.

## Phases

### Phase 0 — Scaffold & hygiene (no feature UI)

- Create `frontend/` via TanStack CLI / manual Vite template; pin npm, commit lockfile.
- Tailwind v4 + `components.json` (`rsc:false`), `@/*` alias in tsconfig + vite config,
  `src/styles/globals.css` with shadcn neutral theme vars (light+dark), `cn` util.
- `frontend/.gitignore` (`.output/`, `.tanstack/`, `.nitro/`, `.env.local`, coverage) —
  root `.gitignore` only covers `node_modules/dist/.vite` today.
- Root `.dockerignore` optional follow-up (prevents `frontend/node_modules` bloating the Java
  build context); coordinate — `docker-compose.yml`/`pom.xml` currently have in-flight changes
  from another session, do not touch them in this phase.
- **Verify:** `npm run dev` serves a blank shell on `:3000`; `npm run build` passes.

### Phase 1 — Foundations: layout, theme, BFF auth, guards

- `__root.tsx`: providers (QueryClient), header/nav shell, theme toggle, `sonner` Toaster,
  footer. shadcn: `button, card, input, label, select, separator, sheet, dropdown-menu,
  avatar, skeleton, sonner`.
- `api.server.ts` (gateway fetch + error parsing), `auth.functions.ts`
  (login/register/refresh/logout/getMe + cookie helpers + single-flight refresh),
  `lib/errors.ts`, session context + `_authenticated` guard + role `dashboard` redirect.
- Login/register forms (TanStack Form + Zod; register role = CANDIDATE|RECRUITER only,
  password 8–100 chars) wired end-to-end through the BFF.
- **Verify** against local/Compose backend: register (201) -> login -> `/auth/me` cookie round-trip,
  duplicate email 409 and bad-login 401 rendered as toasts/form errors, logout clears cookies,
  expired access token triggers exactly one refresh+retry.

### Phase 2 — Public job board

- Landing (`/`): hero + latest published jobs (server fn `listJobs({status:PUBLISHED})`).
- `/jobs`: search form with `q, location, workMode, employmentType, skill, minSalary, maxSalary`
  -> query params `q, location, workMode, employmentType, skill, page, size, status=PUBLISHED`
  (status param is **mandatory**, else DRAFT/MODERATED leak into the public listing).
  **Pagination is defensive:** backend filters in memory after paging, so `totalElements` is the
  pre-filter count — show items returned, prefer "load more"/simple pager over trusting totals.
  shadcn: `card, badge, pagination, skeleton`.
- `/jobs/$jobId`: SSR detail (404 -> not-found view), published-only assumption documented;
  Apply button visible only to CANDIDATE (opens Phase 4 dialog — stub/disabled until then).
- **Verify:** anonymous browsing works with no/expired cookie; filters narrow results; detail 404 handled.

### Phase 3 — Candidate profile & CV

- `/candidate` profile: `GET/PUT /candidates/me` form (all fields optional partial update;
  empty string clears a field, JSON null does not — use `""` for clears); completion `Progress`
  bar from `profileCompletion` (note: recomputed only on PUT, stale after sub-item adds — refetch
  after mutations and accept the backend value).
- Sub-item CRUD sections (Education, Experience, Skills, Languages, Certifications):
  add via `POST …/me/{educations|experiences|skills|languages|certifications}`,
  delete via `DELETE …/{itemId}` (204). No edit endpoints — delete + re-add. Each in a `Dialog`
  form; `AlertDialog` confirm for deletes. shadcn: `dialog, alert-dialog, textarea, progress, tabs`.
- CV page: upload (`FormData file`, PDF/DOCX ≤10 MB, client + server validation messages),
  list newest-first, download via server-route proxy. No delete endpoint exists — don't offer one.
- **Verify:** full profile lifecycle, CV rejected for type/size (422/400) with clear message,
  download returns the attachment.

### Phase 4 — Candidate applications + AI CV analysis

- Apply dialog on job detail: `POST /applications {jobId, coverLetter?, cvDocumentId?}`
  (CV picker from Phase 3 list). Handle 409 (duplicate), 400 (unpublished/expired).
  AI match is inline/synchronous — apply may be slow, or return `aiMatchStatus:UNAVAILABLE`
  with score null; application is still created. Show a pending state, never block creation.
- `/candidate/my-applications`: `Page` list (DESC `appliedAt`), detail with status `Badge`,
  history timeline (`GET /applications/{id}/history`), withdraw action
  (`PATCH …/status {status:'WITHDRAWN'}` — only legal transition for candidates, 422 otherwise).
- AI CV analysis page: `POST /ai/cv/analyze {cvDocumentId?}` (omit = latest CV) and
  `GET /ai/candidates/me/analysis/latest` (404 = none yet -> empty state). Render summary,
  skills chips, experience/education lists, `suggestions` as advice list with
  "decision support only" framing. Handle 502/503 (Groq unavailable) without fabricating results.
- **Verify:** apply -> appears in list with PENDING, duplicate rejected, withdraw works,
  illegal transition surfaces 422 message, analysis renders or degrades gracefully.

### Phase 5 — Recruiter jobs

- `/recruiter/jobs`: `GET /jobs/mine` `Page` table (`Table` + `Badge` status), create/edit
  (`JobRequest` form: company/title/description required; defaults workMode=ONSITE,
  employmentType=FULL_TIME, currency=DZD, minExperienceYears=0; skills/categories tag inputs),
  publish/close (`PATCH …/publish|close`), delete (`DELETE`, confirm dialog).
  No backend state guard — UI should still disable nonsensical actions by current status.
- AI JD assistant in the job form: `POST /ai/jobs/generate-description` (title/company/location/
  workMode/skills/experience/education -> description + responsibilities/requirements) and
  `POST /ai/jobs/improve-description` (existing text -> improved `description` only) with
  apply-to-form actions. shadcn: `table, dialog, alert-dialog, textarea, switch/checkbox`.
- **Verify:** create DRAFT -> edit -> publish (visible in Phase 2 board) -> close -> delete;
  generated description inserts into form.

### Phase 6 — Recruiter applications, candidates & AI matching

- Applications: `GET /applications/recruiter` (all own jobs) and `/recruiter/jobs/$id/applications`
  (`GET /applications/job/{jobId}`, bare array). Detail + history timeline shared with Phase 4.
  Status change dropdown driven by the state machine
  (PENDING->UNDER_REVIEW|REJECTED, UNDER_REVIEW->SHORTLISTED|INTERVIEW|REJECTED,
  SHORTLISTED->INTERVIEW|ACCEPTED|REJECTED, INTERVIEW->ACCEPTED|REJECTED; ACCEPTED/REJECTED/WITHDRAWN
  terminal) with optional note; 422 surfaced. Show `aiMatchScore`/`aiMatchSummary`/`aiMatchStatus`.
- Candidate search: `GET /candidates?page&size` (bare array, **no filters/totals** — simple
  pager, size ≤100 per backend clamp). Detail view must render the staff-redacted profile
  (phone/location/links/preferences nulled) and CV download via the staff proxy path.
- AI matching: `POST /ai/match {jobId, candidateId}` result card (score 0–100 `Progress`,
  matched/missing skills, strengths, gaps, explanation) and persisted recommendations
  `GET /ai/jobs/{jobId}/recommendations` (score DESC; note: only previously computed matches,
  `candidateName` often `""` — fall back to candidate lookup/id).
- **Verify:** full loop candidate applies -> recruiter advances status -> AI match scores ->
  recommendation appears for that job.

### Phase 7 — Admin

- `/admin/users`: unpaginated `UserResponse[]` table, enable/disable via
  `PATCH /admin/users/{id}/enabled?enabled=…` (confirm dialog, ADMIN-only server fn).
- `/admin/jobs`: moderation queue — list jobs (incl. non-published via `GET /jobs?status=DRAFT|MODERATED`
  as needed), `PATCH /jobs/{id}/moderate {action:'approve'|'reject'}`, delete. Reuse recruiter
  application views (admins have recruiter-like access per backend).
- **Verify:** non-admin redirected away from `/admin/*`; disable blocks login (401); approve
  publishes a draft.

### Phase 8 — Hardening & delivery

- Loading/empty/error states audit (`Skeleton`, empty-state components, error boundaries),
  form validation parity with backend constraints, responsive/a11y pass (labels, focus, keyboard
  for dialogs/menus), dark-mode contrast check.
- `frontend/Dockerfile` (Node 24, `npm ci`, build, `EXPOSE 3000`) + optional compose service
  `frontend` on `airecruit-net` with `API_BASE_URL=http://api-gateway:8080/api/v1`, publishing
  `3000:3000`, depending on gateway healthy — follows `infrastructure/docker/<svc>.Dockerfile`
  convention. Only after coordinating the currently-dirty `docker-compose.yml`.
- Smoke script mirroring Postman flows: register -> profile/CV -> apply -> recruiter status ->
  AI match -> admin moderate. `npm run build && npm run start` dry-run in Docker if available.
- Document env/run commands in `frontend/README.md` (backend untouched; Docker runtime for the
  backend was unverified in its original environment — verify `docker compose up --build` first).

## Key risks / gotchas checklist

1. Public job list **must** send `status=PUBLISHED`; totals/filter pagination is inconsistent.
2. Refresh rotation race on parallel server fns after the 15-min access expiry (mutex mitigates).
3. `/jobs/mine` passes the gateway as "public" — always send the cookie token; never rely on omission.
4. Candidate-by-id for staff nulls contact fields; list endpoint does not redact (UI shouldn't
   display phone/links from list data to recruiters beyond what the detail view shows).
5. `profileCompletion` updates only on profile PUT; no CV delete; sub-items have no PUT.
6. AI endpoints are synchronous and may 502/503 (Groq key/model unverified) — always degrade,
   never fabricate scores; recommendations never compute new matches.
7. Application status transitions are strictly validated (422) — drive UI options from current status.
8. Gateway 401 envelope differs from service envelopes — one error parser handling both.
9. Coordinate before editing root `docker-compose.yml`, `pom.xml`, `.gitignore` — dirty tree
   (`JwtAuthenticationGlobalFilter.java`, job-service files, untracked migration + `smoke-test.ps1`).

## Out of scope

Backend changes (any), websockets/SSE/polling (backend has none), admin self-registration,
direct service-port access, exposing `/internal/**`, candidate search filters/sorting
(not supported by backend), CV deletion/editing of profile sub-items beyond delete+re-add.
