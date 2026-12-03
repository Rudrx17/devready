package com.devready.backend.assessment;

import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

@Configuration
@EnableScheduling
public class ExpiredSessionJob {
    private final JdbcTemplate db;
    private final SessionService sessions;
    public ExpiredSessionJob(JdbcTemplate db,SessionService sessions) { this.db=db;this.sessions=sessions; }
    @Scheduled(fixedDelay=30000)
    public void finishExpired() {
        var rows=db.queryForList("SELECT id,user_id FROM sessions WHERE status='IN_PROGRESS' AND deadline_at<=now() ORDER BY id LIMIT 100");
        for(var r:rows) sessions.finish((long)r.get("user_id"),(long)r.get("id"));
    }
}
