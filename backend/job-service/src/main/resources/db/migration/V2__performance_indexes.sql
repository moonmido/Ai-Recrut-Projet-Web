CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_jobs_status_published_at ON jobs (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_location_lower ON jobs (lower(location));
CREATE INDEX IF NOT EXISTS idx_jobs_work_mode ON jobs (work_mode);
CREATE INDEX IF NOT EXISTS idx_jobs_employment_type ON jobs (employment_type);
CREATE INDEX IF NOT EXISTS idx_jobs_salary_range ON jobs (min_salary, max_salary);

CREATE INDEX IF NOT EXISTS idx_job_required_skills_skill_job ON job_required_skills (lower(skill), job_id);

CREATE INDEX IF NOT EXISTS idx_jobs_title_trgm ON jobs USING gin (lower(title) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_jobs_company_trgm ON jobs USING gin (lower(company_name) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_jobs_description_trgm ON jobs USING gin (lower(description) gin_trgm_ops);
