CREATE TABLE IF NOT EXISTS candidate_profiles (
    id UUID PRIMARY KEY,
    full_name VARCHAR(200),
    professional_title VARCHAR(200),
    summary TEXT,
    phone VARCHAR(50),
    location VARCHAR(200),
    years_experience INT DEFAULT 0,
    preferred_job_type VARCHAR(50),
    preferred_work_mode VARCHAR(50),
    preferred_location VARCHAR(200),
    linkedin_url VARCHAR(300),
    github_url VARCHAR(300),
    portfolio_url VARCHAR(300),
    profile_completion INT DEFAULT 0,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS candidate_educations (
    id UUID PRIMARY KEY,
    candidate_id UUID NOT NULL REFERENCES candidate_profiles(id) ON DELETE CASCADE,
    school VARCHAR(200),
    degree VARCHAR(200),
    field VARCHAR(200),
    start_date VARCHAR(50),
    end_date VARCHAR(50),
    description TEXT
);

CREATE TABLE IF NOT EXISTS candidate_experiences (
    id UUID PRIMARY KEY,
    candidate_id UUID NOT NULL REFERENCES candidate_profiles(id) ON DELETE CASCADE,
    company VARCHAR(200),
    position VARCHAR(200),
    location VARCHAR(200),
    start_date VARCHAR(50),
    end_date VARCHAR(50),
    is_current BOOLEAN DEFAULT FALSE,
    description TEXT
);

CREATE TABLE IF NOT EXISTS candidate_skills (
    id UUID PRIMARY KEY,
    candidate_id UUID NOT NULL REFERENCES candidate_profiles(id) ON DELETE CASCADE,
    skill VARCHAR(120) NOT NULL,
    level VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS candidate_languages (
    id UUID PRIMARY KEY,
    candidate_id UUID NOT NULL REFERENCES candidate_profiles(id) ON DELETE CASCADE,
    language VARCHAR(100) NOT NULL,
    proficiency VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS candidate_certifications (
    id UUID PRIMARY KEY,
    candidate_id UUID NOT NULL REFERENCES candidate_profiles(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    issuer VARCHAR(200),
    issue_year VARCHAR(20),
    url VARCHAR(300)
);

CREATE TABLE IF NOT EXISTS cv_documents (
    id UUID PRIMARY KEY,
    candidate_id UUID NOT NULL REFERENCES candidate_profiles(id) ON DELETE CASCADE,
    original_file_name VARCHAR(300) NOT NULL,
    stored_file_name VARCHAR(300) NOT NULL,
    content_type VARCHAR(120),
    size_bytes BIGINT NOT NULL,
    storage_path VARCHAR(500) NOT NULL,
    extracted_text TEXT,
    uploaded_at TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cv_documents_candidate ON cv_documents(candidate_id);
CREATE INDEX IF NOT EXISTS idx_candidate_skills_candidate ON candidate_skills(candidate_id);
