# Architecture — AI Recruitment Platform

## 1. Overview
A microservices-based recruitment platform for candidates, recruiters, and admins. Spring Boot services register in Eureka and are exposed through Spring Cloud Gateway. Each business service owns a PostgreSQL database. Groq powers AI CV analysis, matching, recommendations, and job-description assistance.

## 2. Services

### Infrastructure
- **discovery-server** (`:8761`, Eureka): service registry and health/discovery.
- **api-gateway** (`:8080`, Spring Cloud Gateway): public entry point, route forwarding via Eureka, JWT validation for protected endpoints, CORS, centralized error mapping.

### Business services
- **auth-service** (`:8081`, `auth_db`)
  - Registration/login, JWT access + refresh tokens, BCrypt passwords, roles (`CANDIDATE`, `RECRUITER`, `ADMIN`), account activation/deactivation.
- **candidate-service** (`:8082`, `candidate_db`)
  - Candidate profile CRUD (self-only), education/experience/skills/languages/certifications/preferences, CV upload/download metadata, PDF/DOCX validation, Apache Tika text extraction, profile completion.
- **job-service** (`:8083`, `job_db`)
  - Job CRUD/publish for recruiters (owner-only), admin moderation, search/filter/pagination, job metadata (skills, location, salary, type, deadline, remote mode).
- **application-service** (`:8084`, `application_db`)
  - Applications, duplicate/deadline/published-job checks, status workflow, recruiter/candidate ownership enforcement, stores AI match snapshot per application.
- **ai-service** (`:8085`, `ai_db`)
  - Groq-based CV analysis, job-candidate matching, candidate recommendations/ranking, job description assistant.
  - No direct access to other services' DBs. Fetches data via authorized REST APIs.
  - Persists AI analysis/match results in its own DB for reuse/audit.

## 3. Architecture Diagram
```mermaid
flowchart LR
    CLIENT[API Client / Postman] --> GW[API Gateway :8080]

    GW --> AUTH[auth-service :8081]
    GW --> CAND[candidate-service :8082]
    GW --> JOB[job-service :8083]
    GW --> APP[application-service :8084]
    GW --> AI[ai-service :8085]

    AUTH -.register.-> EUREKA[Eureka :8761]
    CAND -.register.-> EUREKA
    JOB -.register.-> EUREKA
    APP -.register.-> EUREKA
    AI -.register.-> EUREKA
    GW -.discover.-> EUREKA

    AUTH --> AUTHDB[(PostgreSQL auth_db)]
    CAND --> CANDDB[(PostgreSQL candidate_db)]
    JOB --> JOBDB[(PostgreSQL job_db)]
    APP --> APPDB[(PostgreSQL application_db)]
    AI --> AIDB[(PostgreSQL ai_db)]

    CAND --> CVVOL[(CV Files Volume)]
    AI --> GROQ[Groq API]
```

## 4. Core Communication Flows

### Registration/Login
1. Client -> Gateway -> `auth-service` register/login.
2. `auth-service` validates, hashes password (BCrypt), stores user/role.
3. `auth-service` creates initial candidate profile by calling `candidate-service` (internal endpoint) when role is CANDIDATE; on failure returns error and avoids inconsistent silent success (transactional compensation/logged rollback strategy documented in code).
4. JWT access + refresh tokens returned.

### Apply to Job
1. Client -> Gateway -> `application-service`.
2. `application-service` validates candidate identity from JWT.
3. Calls `job-service` to verify job exists/published/deadline.
4. Checks duplicate application in `application_db`.
5. Creates application (PENDING).
6. Optionally calls `ai-service` to compute match; if AI fails, application still succeeds and AI status is marked unavailable/failed gracefully.
7. Returns application DTO.

### AI Matching / Recommendations
1. Recruiter requests a match or recommendations for an owned job.
2. `ai-service` fetches job from `job-service` and candidate data from `candidate-service` (authorized internal calls).
3. Builds prompt, calls Groq, validates structured JSON.
4. Persists analysis/match result in `ai_db`.
5. Recommendations are ranked from persisted match results for that job; matches are produced by `/api/v1/ai/match` or during application submission. No protected-attribute inference is used.

## 5. Security Design
- JWT auth at gateway and service-level resource authorization.
- Roles: CANDIDATE/RECRUITER/ADMIN.
- Ownership checks in services (candidate owns profile/applications; recruiter owns jobs/applications for own jobs).
- Internal service-to-service endpoints protected by internal API key + network isolation; gateway is the only public entrypoint.
- No plaintext passwords, no secrets in code/logs.
- Consistent error format and proper HTTP status codes.

## 6. Data Ownership Rules
- One PostgreSQL server container, separate DB per service.
- No cross-service table access.
- Flyway migrations per service.
- CV binaries in Docker volume; metadata in `candidate_db`.

## 7. Observability / Resilience
- Spring Boot Actuator health/readiness/liveness.
- Timeouts for Feign/HTTP clients.
- Graceful handling for downstream/Groq failures (503/meaningful errors).
- Structured logs; correlation ID propagated from gateway when present. 

## 8. Implementation Notes
- REST + OpenFeign only (no Kafka/RabbitMQ/Redis).
- H2 only in `test` profile.
- Frontend is intentionally out of scope; Postman is the reference API client.
- Groq model configured via env; default set to a currently common supported model but must be verified before final demo.
