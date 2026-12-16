# Database Design — AI Recruitment Platform

## Principles
- PostgreSQL only for dev/prod; H2 only for automated tests.
- One database per business service (no shared tables).
- Schema managed by Flyway migrations in each service.
- JPA entities are internal; APIs expose DTOs.

## Databases

### `auth_db` (auth-service)
**users**
- id (UUID, PK)
- email (unique, not null)
- password_hash (not null)
- role (CANDIDATE|RECRUITER|ADMIN)
- enabled (bool)
- created_at, updated_at

**refresh_tokens**
- id (UUID, PK)
- user_id (FK -> users.id)
- token_hash (unique)
- expires_at
- revoked_at (nullable)
- created_at

### `candidate_db` (candidate-service)
**candidate_profiles**
- id (UUID, PK) = auth user id
- full_name, title, summary, phone, location
- years_experience, preferred_job_type, preferred_work_mode, preferred_location
- linkedin_url, github_url, portfolio_url
- profile_completion (int)
- created_at, updated_at

**candidate_educations**
- id (UUID, PK), candidate_id (FK)
- school, degree, field, start_date, end_date, description

**candidate_experiences**
- id (UUID, PK), candidate_id (FK)
- company, position, location, start_date, end_date, current, description

**candidate_skills** (candidate_id, skill, level optional)
**candidate_languages** (candidate_id, language, proficiency)
**candidate_certifications** (candidate_id, name, issuer, year/url)

**cv_documents**
- id (UUID, PK)
- candidate_id (FK)
- original_file_name, stored_file_name, content_type, size_bytes
- storage_path
- extracted_text (TEXT, nullable; stored for analysis traceability)
- uploaded_at

### `job_db` (job-service)
**jobs**
- id (UUID, PK)
- recruiter_id (UUID, owner)
- company_name, title, description
- location, work_mode (ONSITE|HYBRID|REMOTE)
- employment_type (FULL_TIME|PART_TIME|CONTRACT|INTERNSHIP)
- min_salary, max_salary, currency
- min_experience_years, education_level
- status (DRAFT|PUBLISHED|CLOSED|MODERATED)
- application_deadline
- created_at, updated_at, published_at

**job_required_skills** (job_id, skill)
**job_categories** / **job_category_links** (optional simple category support)

### `application_db` (application-service)
**applications**
- id (UUID, PK)
- job_id (UUID)
- candidate_id (UUID)
- recruiter_id (UUID) (denormalized for auth/filtering)
- status (PENDING|UNDER_REVIEW|SHORTLISTED|INTERVIEW|ACCEPTED|REJECTED|WITHDRAWN)
- cover_letter (TEXT)
- cv_document_id (UUID nullable)
- ai_match_score (int nullable)
- ai_match_summary (TEXT nullable)
- ai_match_status (PENDING|COMPLETED|FAILED|UNAVAILABLE)
- applied_at, updated_at
- unique constraint (job_id, candidate_id)

**application_status_history**
- id, application_id, old_status, new_status, changed_by, note, changed_at

### `ai_db` (ai-service)
**cv_analyses**
- id (UUID, PK)
- candidate_id, cv_document_id
- extracted_profile_json (JSONB/TEXT)
- model, prompt_version
- status (COMPLETED|FAILED)
- error_message
- created_at

**match_results**
- id (UUID, PK)
- job_id, candidate_id
- score (0-100)
- result_json
- explanation
- model, prompt_version
- created_at
- unique/job+candidate latest lookup index

## Indexing (initial)
- users(email) unique
- refresh_tokens(token_hash) unique, user_id index
- jobs(recruiter_id), jobs(status, published_at), text/search-friendly columns indexed as needed
- applications(job_id), applications(candidate_id), unique(job_id,candidate_id)
- match_results(job_id, score desc), match_results(candidate_id)

## File Storage
- CV files stored in Docker volume mounted by candidate-service (e.g. `/data/uploads/cv`).
- DB stores metadata + storage path only (no binary blobs in DB). 
