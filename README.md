# AI Recruitment Platform — Backend

Backend microservices and documentation for an AI-assisted recruitment platform. The frontend is intentionally out of scope.

## Stack

- Java 21, Spring Boot 3.4.3, Spring Cloud 2024.0.0, Maven
- PostgreSQL 16 for dev/prod (one database per service), H2 only for tests
- Eureka discovery, Spring Cloud Gateway, OpenFeign
- JWT authentication + role/ownership authorization
- Flyway migrations, Spring Boot Actuator
- Groq API for AI features (configured exclusively by environment variables)

## Modules

| Service | Port | Database | Responsibility |
|---|---:|---|---|
| `discovery-server` | 8761 | — | Eureka registry |
| `api-gateway` | 8080 | — | Public entry point, JWT validation, routing |
| `auth-service` | 8081 | `auth_db` | Register/login/refresh/logout, JWT, users, admin user controls |
| `candidate-service` | 8082 | `candidate_db` | Profiles, CV upload/Tika extraction, candidate data for AI |
| `job-service` | 8083 | `job_db` | Job CRUD, publish/close, admin moderation, search |
| `application-service` | 8084 | `application_db` | Apply flow, status workflow, application history |
| `ai-service` | 8085 | `ai_db` | CV analysis, match scoring, recommendations, JD assistant |

## Quick start with Docker

```bash
cp .env.example .env
# Set JWT_SECRET, INTERNAL_API_KEY and GROQ_API_KEY in .env
docker compose up -d --build
```

- Gateway: `http://localhost:8080`
- Eureka dashboard: `http://localhost:8761`
- Health: `http://localhost:8080/actuator/health`

Docker builds each service from `infrastructure/docker/<service>.Dockerfile`. PostgreSQL initializes the five databases from `infrastructure/postgres/init/01-create-databases.sql`; Flyway creates tables on service startup.

## Build and test locally

Maven is not assumed to be on `PATH`; substitute your own installation if needed.

```bash
mvn clean test
mvn -pl backend/candidate-service,backend/ai-service -am test
```

All automated tests use the `test` profile with H2. Groq is mocked; no API key or live network call is required for tests.

## Configuration

Copy `.env.example` to `.env`. Important variables:

| Variable | Purpose |
|---|---|
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT` | PostgreSQL connection |
| `AUTH_DB_NAME`, `CANDIDATE_DB_NAME`, `JOB_DB_NAME`, `APPLICATION_DB_NAME`, `AI_DB_NAME` | Per-service databases |
| `JWT_SECRET`, `JWT_ACCESS_EXPIRATION_MS`, `JWT_REFRESH_EXPIRATION_MS` | Token signing and lifetime |
| `INTERNAL_API_KEY` | Protects `/internal/**` service-to-service endpoints |
| `GROQ_API_KEY`, `GROQ_MODEL`, `GROQ_BASE_URL` | Groq integration (env only; no code defaults for the key) |

## API and documentation

- Postman collection: `postman/AI-Recruitment-Platform.postman_collection.json`
- API reference: `docs/api-documentation.md`
- Architecture: `docs/architecture.md`
- Database design: `docs/database-design.md`
- Testing strategy: `docs/testing-strategy.md`
- Project report: `docs/project-report.md`
- Current build/status: `DEVELOPMENT_STATUS.md`

Set the collection variable `baseUrl` to `http://localhost:8080/api/v1`. The collection stores candidate and recruiter tokens separately. For CV upload requests, point the file `src` to a real PDF/DOCX with extractable text.
