CREATE INDEX IF NOT EXISTS idx_cv_analyses_candidate_created ON cv_analyses (candidate_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cv_analyses_document_status ON cv_analyses (cv_document_id, status);
CREATE INDEX IF NOT EXISTS idx_match_results_job_score ON match_results (job_id, score DESC);
CREATE INDEX IF NOT EXISTS idx_match_results_candidate ON match_results (candidate_id);
