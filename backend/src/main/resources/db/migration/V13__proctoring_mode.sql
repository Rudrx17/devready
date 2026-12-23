ALTER TABLE sessions
    ADD COLUMN proctored BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN termination_reason VARCHAR(60);

ALTER TABLE sessions DROP CONSTRAINT sessions_status_check;
ALTER TABLE sessions ADD CONSTRAINT sessions_status_check
    CHECK (status IN ('IN_PROGRESS','COMPLETED','EXPIRED','TERMINATED'));
