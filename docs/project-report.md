# Project Report

## Project

AI Recruitment Platform — USTHB ING4 Web Avancé et Microservices (2026/2027). Backend and documentation only, by request.

## Delivered

- Monorepo with Maven parent and seven Spring Boot modules (Java 21, Spring Boot 3.4.3, Spring Cloud 2024.0.0).
- PostgreSQL initialization for `auth_db`, `candidate_db`, `job_db`, `application_db`, `ai_db`; Flyway migrations per service; H2 test profiles.
- Eureka discovery and Spring Cloud Gateway with JWT validation, user-header propagation, CORS, and actuator endpoints.
- `auth-service`: register/login/refresh/logout/me, BCrypt, access + refresh JWTs with revocation, role checks, candidate-profile initialization via OpenFeign, admin user list/enable-disable.
- `candidate-service`: profile CRUD, education/experience/skills/languages/certifications, profile completion, CV upload/list/download, PDF/DOCX validation, Apache Tika extraction, public and internal controllers.
- `job-service`: job CRUD, publish/close, admin moderation, search/filter/pagination, ownership enforcement, internal verification endpoints.
- `application-service`: apply flow with job verification, duplicate/deadline checks, AI match via OpenFeign with graceful failure, status workflow, history, ownership enforcement.
- `ai-service`: Groq client with timeout/retry/token logging, anti-bias JSON-only prompts, CV analysis, match scoring with bounds validation, recommendations, job-description assistant, persistence in `ai_db`.
- Dockerfiles and `docker-compose.yml` for the full backend stack plus PostgreSQL and CV volume.
- Postman collection with positive and negative scenarios across all services.
- Architecture, database, API, testing, and status documentation.

## Architecture decisions

- Independent services with Eureka discovery and gateway-only public exposure.
- Database per service; no cross-service table access.
- Synchronous REST/OpenFeign for inter-service communication.
- Internal endpoints protected by a shared internal API key.
- AI provider configured exclusively via `GROQ_API_KEY`, `GROQ_MODEL`, `GROQ_BASE_URL`; all tests mock Groq.
- AI scores are decision support only, with protected characteristics excluded from prompts.

## Verification and limitations

- Full Maven reactor passes (`mvn clean test`); see `DEVELOPMENT_STATUS.md` for exact test counts.
- Docker Compose configuration and Dockerfiles were authored but not started in the development environment because Docker is unavailable in that environment.
- Frontend is intentionally out of scope.
- Groq model name is configurable; the configured default should be confirmed against the current Groq catalog before a live demo.
