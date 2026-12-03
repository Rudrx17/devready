package com.devready.backend.anticheat;

import com.devready.backend.assessment.SessionService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
public class AntiCheatController {
    private final SessionService sessions;
    public AntiCheatController(SessionService sessions) { this.sessions=sessions; }
    public record Event(String type,int length) {}
    @PostMapping("/api/sessions/{id}/events")
    public void event(@AuthenticationPrincipal Jwt jwt,@PathVariable long id,@RequestBody Event event) {
        sessions.event(Long.parseLong(jwt.getSubject()),id,event.type(),event.length());
    }
}
