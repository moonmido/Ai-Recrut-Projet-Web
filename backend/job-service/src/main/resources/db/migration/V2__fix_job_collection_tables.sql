-- The JPA @ElementCollection mappings only write the join column and value column,
-- so the synthetic "id" primary key columns can never be populated.
ALTER TABLE job_required_skills DROP COLUMN id;
ALTER TABLE job_categories DROP COLUMN id;
