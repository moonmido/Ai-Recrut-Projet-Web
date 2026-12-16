# Testing Strategy

## Scope

- Unit tests: service/business logic with JUnit 5 + Mockito.
- Controller tests: ownership and role rules without starting a web server.
- Context tests: Spring Boot startup with H2 (`test` profile).
- Manual/integration: Postman collection against the Docker Compose stack.

## Profiles

- `default`/`docker`: PostgreSQL and Flyway enabled.
- `test`: H2 in-memory, Flyway disabled. External integrations are mocked.

## Automated coverage

- **discovery-server**: Eureka context startup.
- **api-gateway**: JWT parsing/validation utility tests and context startup.
- **auth-service**: registration, duplicate email, invalid login, refresh/logout, admin role rules, context startup.
- **candidate-service**: profile/completion logic, CV validation/extraction failure handling, ownership/role controller rules, context startup.
- **job-service**: CRUD/publish authorization, search filters/pagination, invalid data/moderator rules, context startup.
- **application-service**: duplicate apply, published/deadline checks, AI failure graceful degradation, status transitions, ownership, context startup.
- **ai-service**: valid/invalid Groq JSON, provider unavailability, score bounds, experience/education parsing, recruiter ownership, mocked `WebClient` response/error handling, context startup.

## External dependencies

- Groq is never called by automated tests. `GroqClient` is mocked in service tests and `WebClient` is mocked in client tests.
- PostgreSQL is used only at runtime; H2 is used only by automated tests.

## Running

```bash
mvn clean test
```

## Manual integration checklist

1. `docker compose up -d --build` after setting `.env`.
2. Verify `http://localhost:8080/actuator/health` and all Eureka registrations.
3. Run the Postman collection in order (register/login first).
4. Upload a real PDF/DOCX for CV analysis and set `GROQ_API_KEY` for AI requests.
5. Confirm negative cases return 401/403/404/409/422 as documented.
