CREATE TABLE IF NOT EXISTS jobs (
    id UUID PRIMARY KEY,
    recruiter_id UUID NOT NULL,
    company_name VARCHAR(200) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    location VARCHAR(200),
    work_mode VARCHAR(30) DEFAULT 'ONSITE',
    employment_type VARCHAR(30) DEFAULT 'FULL_TIME',
    min_salary NUMERIC(15,2),
    max_salary NUMERIC(15,2),
    currency VARCHAR(10) DEFAULT 'DZD',
    min_experience_years INT DEFAULT 0,
    education_level VARCHAR(100),
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    application_deadline TIMESTAMP,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    published_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS job_required_skills (
    id UUID PRIMARY KEY,
    job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    skill VARCHAR(120) NOT NULL
);

CREATE TABLE IF NOT EXISTS job_categories (
    id UUID PRIMARY KEY,
    job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    category VARCHAR(120) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_jobs_recruiter ON jobs(recruiter_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_job_skills ON job_required_skills(job_id);
