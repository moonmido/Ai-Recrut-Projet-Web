# API Documentation

All public endpoints are exposed through API Gateway at `http://localhost:8080/api/v1`, except actuator health at `http://localhost:8080/actuator/health`.

## Authentication and authorization

- Send `Authorization: Bearer <accessToken>` on protected requests.
- Gateway validates the JWT and forwards `X-User-Id`, `X-User-Role`, `X-User-Email` to services. Services also parse the JWT directly as a fallback.
- Roles: `CANDIDATE`, `RECRUITER`, `ADMIN`.
- Paginated list endpoints also return `X-Total-Count`, `X-Page`, and `X-Size` headers for frontend paging.
- Public gateway routes: `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `GET /jobs`, `GET /jobs/{id}`, and `/actuator/**`.
- Internal service endpoints under `/internal/**` require `X-Internal-Api-Key` and are not routed through the gateway.

## Auth (`auth-service`)

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Body: `{ email, password, role, fullName }`. Roles `CANDIDATE`/`RECRUITER`; admin self-registration is forbidden. Returns user + access/refresh tokens (201). |
| POST | `/auth/login` | Public | Body: `{ email, password }`. |
| POST | `/auth/refresh` | Public | Body: `{ refreshToken }`. Rotates refresh token. |
| POST | `/auth/logout` | Authenticated | Body: `{ refreshToken }`. Revokes refresh token. |
| GET | `/auth/me` | Authenticated | Current user identity. |
| GET | `/admin/users` | ADMIN | List users. |
| PATCH | `/admin/users/{id}/enabled?enabled=false` | ADMIN | Enable/disable a user. |

## Candidates (`candidate-service`)

| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/candidates/me` | CANDIDATE | Own profile with education/experience/skills/languages/certifications. |
| PUT | `/candidates/me` | CANDIDATE | Update own profile fields and preferences. |
| GET | `/candidates?page=0&size=20` | RECRUITER/ADMIN | Paginated candidate search (`size` capped at 100). |
| GET | `/candidates/{id}` | Owner, RECRUITER/ADMIN | Recruiter/admin view omits phone, location, and profile links. |
| POST | `/candidates/me/educations` | CANDIDATE | Body: `{ school, degree, field, startDate, endDate, description }`. |
| DELETE | `/candidates/me/educations/{itemId}` | CANDIDATE | Own item only (204). |
| POST | `/candidates/me/experiences` | CANDIDATE | Body: `{ company, position, location, startDate, endDate, current, description }`. |
| DELETE | `/candidates/me/experiences/{itemId}` | CANDIDATE | Own item only (204). |
| POST | `/candidates/me/skills` | CANDIDATE | Body: `{ skill, level }`. |
| DELETE | `/candidates/me/skills/{itemId}` | CANDIDATE | Own item only (204). |
| POST | `/candidates/me/languages` | CANDIDATE | Body: `{ language, proficiency }`. |
| DELETE | `/candidates/me/languages/{itemId}` | CANDIDATE | Own item only (204). |
| POST | `/candidates/me/certifications` | CANDIDATE | Body: `{ name, issuer, issueYear, url }`. |
| DELETE | `/candidates/me/certifications/{itemId}` | CANDIDATE | Own item only (204). |
| POST | `/candidates/me/cv` | CANDIDATE | `multipart/form-data`, field `file`; PDF/DOCX only, max 10 MB, Tika text extraction required. |
| GET | `/candidates/me/cv` | CANDIDATE | List own CV documents. |
| GET | `/candidates/me/cv/{documentId}/download` | CANDIDATE | Download own CV. |
| GET | `/candidates/cv/{documentId}/download` | RECRUITER/ADMIN | Download a candidate CV. |

## Jobs (`job-service`)

| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/jobs` | Public | Search/filter/paginate: `q`, `location`, `workMode`, `employmentType`, `skills`, `minSalary`, `maxSalary`, `page`, `size`. |
| GET | `/jobs/{id}` | Public if published; owner/admin otherwise | Job details. |
| GET | `/jobs/mine` | RECRUITER | Own job offers. |
| POST | `/jobs` | RECRUITER | Create job. Required: `companyName`, `title`, `description`. Optional: `location`, `workMode`, `employmentType`, `minSalary`, `maxSalary`, `currency`, `minExperienceYears`, `educationLevel`, `applicationDeadline`, `requiredSkills`, `categories`. |
| PUT | `/jobs/{id}` | RECRUITER owner | Update job. |
| PATCH | `/jobs/{id}/publish` | RECRUITER owner | Publish a draft. |
| PATCH | `/jobs/{id}/close` | RECRUITER owner | Close applications. |
| PATCH | `/jobs/{id}/moderate` | ADMIN | Body: `{ "action": "approve" | "reject" }`. |
| DELETE | `/jobs/{id}` | RECRUITER owner / ADMIN | Delete job (204). |

## Applications (`application-service`)

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/applications` | CANDIDATE | Body: `{ jobId, coverLetter?, cvDocumentId? }`. Verifies published job/deadline and duplicate apply; requests AI match but succeeds if AI is unavailable. |
| GET | `/applications/me` | CANDIDATE | Own applications. |
| GET | `/applications/recruiter` | RECRUITER | Applications for own jobs. |
| GET | `/applications/job/{jobId}` | RECRUITER owner | Applications for one job. |
| GET | `/applications/{id}` | Owner, owner recruiter, ADMIN | Application details. |
| GET | `/applications/{id}/history` | Owner, owner recruiter, ADMIN | Status transition history. |
| PATCH | `/applications/{id}/status` | RECRUITER owner / ADMIN | Body: `{ status, note? }`. Allowed statuses: `PENDING`, `UNDER_REVIEW`, `SHORTLISTED`, `INTERVIEW`, `ACCEPTED`, `REJECTED`, `WITHDRAWN`. Invalid transitions return 422. |

## AI (`ai-service`)

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/ai/cv/analyze?force=false` | CANDIDATE | Body: `{ cvDocumentId? }`. Omit the id to analyze the latest CV. Reuses a completed analysis with the same model/prompt version unless `force=true`. Persists completed/failed analysis in `ai_db`. |
| GET | `/ai/candidates/me/analysis/latest` | CANDIDATE | Latest completed CV analysis. |
| POST | `/ai/match` | RECRUITER owner / ADMIN | Body: `{ jobId, candidateId }`. Returns score 0–100, matched/missing skills, strengths, gaps, explanation. |
| GET | `/ai/jobs/{jobId}/recommendations` | RECRUITER owner / ADMIN | Ranked persisted matches for the job. |
| POST | `/ai/jobs/generate-description` | RECRUITER/ADMIN | Body: `{ title, companyName?, location?, workMode?, requiredSkills?, minExperienceYears?, educationLevel? }`. |
| POST | `/ai/jobs/improve-description` | RECRUITER/ADMIN | Body: `{ description }`. Returns inclusive, revised text. |

All AI calls require `GROQ_API_KEY` at runtime. Missing key, provider timeout, non-JSON output, or an out-of-range score returns 502/503 rather than a fabricated result.

## Internal service endpoints

All require header `X-Internal-Api-Key`.

| Service | Endpoint | Consumer |
|---|---|---|
| candidate-service | `POST /internal/candidates/init` | auth-service (profile created at registration) |
| candidate-service | `GET /internal/candidates/{id}/profile` | ai-service |
| candidate-service | `GET /internal/candidates/{id}/cv-text` | ai-service |
| candidate-service | `GET /internal/candidates/cv/{documentId}/text` | ai-service |
| job-service | `GET /internal/jobs/{id}` | ai-service |
| job-service | `GET /internal/jobs/{id}/verification` | application-service |
| ai-service | `POST /internal/ai/match` | application-service |

## Error format

```json
{
  "timestamp": "2026-01-01T12:00:00Z",
  "status": 422,
  "error": "Unprocessable Entity",
  "message": "Invalid status transition: UNDER_REVIEW -> ACCEPTED",
  "path": "/api/v1/applications/123/status",
  "details": []
}
```

Status codes used: 200, 201, 204, 400, 401, 403, 404, 409, 422, 500, 502, 503.
