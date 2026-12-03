package com.devready.backend.assessment;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/sessions")
public class SessionController {
    private final SessionService sessions;
    public SessionController(SessionService sessions) { this.sessions = sessions; }
    public record Start(String type) {}
    public record Answer(long questionId, Integer option, String language, String source) {}
    @PostMapping public Object start(@AuthenticationPrincipal Jwt jwt, @RequestBody Start body) {
        return sessions.start(Long.parseLong(jwt.getSubject()), body.type());
    }
    @GetMapping public Object list(@AuthenticationPrincipal Jwt jwt) {
        return sessions.history(Long.parseLong(jwt.getSubject()));
    }
    @GetMapping("/{id}/next") public Object next(@AuthenticationPrincipal Jwt jwt, @PathVariable long id) {
        return sessions.next(Long.parseLong(jwt.getSubject()), id);
    }
    @PostMapping("/{id}/answers") public Object answer(@AuthenticationPrincipal Jwt jwt, @PathVariable long id, @RequestBody Answer body) {
        return sessions.evaluate(Long.parseLong(jwt.getSubject()), id, body, false);
    }
    @PostMapping("/{id}/finish") public Object finish(@AuthenticationPrincipal Jwt jwt, @PathVariable long id) {
        return sessions.finish(Long.parseLong(jwt.getSubject()), id);
    }
    @GetMapping("/{id}/report") public Object report(@AuthenticationPrincipal Jwt jwt, @PathVariable long id) {
        return sessions.report(Long.parseLong(jwt.getSubject()), id);
    }
}
