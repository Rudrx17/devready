ALTER TABLE sessions DROP CONSTRAINT sessions_seed_source_check;
ALTER TABLE sessions ADD CONSTRAINT sessions_seed_source_check CHECK (seed_source IN ('SELF','BURST','PROFILE'));
