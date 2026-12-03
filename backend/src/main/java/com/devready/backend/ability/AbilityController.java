package com.devready.backend.ability;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
public class AbilityController {
    private final JdbcTemplate db;
    public AbilityController(JdbcTemplate db) { this.db=db; }
    @GetMapping("/api/abilities")
    public Object list(@AuthenticationPrincipal Jwt jwt) {
        var rows=db.queryForList("""
                SELECT t.name,a.live_ability,a.external_prior,a.sessions_count,a.attempts FROM ability_estimates a JOIN topics t ON a.topic_id=t.id
                WHERE a.user_id=? ORDER BY t.name
                """,Long.parseLong(jwt.getSubject()));
        for(var row:rows) row.put("shown", AbilityBlender.shown((double)row.get("live_ability"),(Double)row.get("external_prior"),(int)row.get("sessions_count")));
        return rows;
    }
}
