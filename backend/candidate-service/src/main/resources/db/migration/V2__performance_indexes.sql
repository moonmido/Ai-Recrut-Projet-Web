CREATE INDEX IF NOT EXISTS idx_candidate_profiles_full_name_lower ON candidate_profiles (lower(full_name));
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_location_lower ON candidate_profiles (lower(location));
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_created_at ON candidate_profiles (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_candidate_educations_candidate ON candidate_educations (candidate_id);
CREATE INDEX IF NOT EXISTS idx_candidate_experiences_candidate ON candidate_experiences (candidate_id);
CREATE INDEX IF NOT EXISTS idx_candidate_languages_candidate ON candidate_languages (candidate_id);
CREATE INDEX IF NOT EXISTS idx_candidate_certifications_candidate ON candidate_certifications (candidate_id);

CREATE INDEX IF NOT EXISTS idx_cv_documents_candidate_uploaded ON cv_documents (candidate_id, uploaded_at DESC);
