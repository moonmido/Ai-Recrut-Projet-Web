CREATE TABLE IF NOT EXISTS cv_analyses (
    id UUID PRIMARY KEY,
    candidate_id UUID NOT NULL,
    cv_document_id UUID,
    status VARCHAR(30) NOT NULL,
    result_json TEXT,
    error_message TEXT,
    model VARCHAR(100),
    prompt_version VARCHAR(50),
    created_at TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS match_results (
    id UUID PRIMARY KEY,
    job_id UUID NOT NULL,
    candidate_id UUID NOT NULL,
    score INT NOT NULL,
    result_json TEXT NOT NULL,
    explanation TEXT,
    model VARCHAR(100),
    prompt_version VARCHAR(50),
    created_at TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cv_analyses_candidate ON cv_analyses(candidate_id);
CREATE INDEX IF NOT EXISTS idx_match_results_job ON match_results(job_id);
