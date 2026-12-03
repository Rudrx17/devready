CREATE TABLE resume_skills (
    user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    skills JSONB NOT NULL
);
