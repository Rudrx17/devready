package com.devready.backend.judge;

import com.devready.backend.assessment.SessionService;
import com.devready.backend.assessment.SessionController.Answer;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/code")
public class CodeController {
    private final SessionService sessions;
    public CodeController(SessionService sessions) { this.sessions = sessions; }
    public record Run(long sessionId,long questionId,String language,String source) {}
    public record CustomRun(long sessionId,long questionId,String language,String source,String stdin) {}
    @PostMapping("/run") public Object run(@AuthenticationPrincipal Jwt jwt,@RequestBody Run r) {
        return sessions.evaluate(Long.parseLong(jwt.getSubject()),r.sessionId(),new Answer(r.questionId(),null,r.language(),r.source()),true);
    }
    @PostMapping("/run-custom") public Object runCustom(@AuthenticationPrincipal Jwt jwt,@RequestBody CustomRun r) {
        return sessions.runCustom(Long.parseLong(jwt.getSubject()),r.sessionId(),r.questionId(),r.language(),r.source(),r.stdin());
    }
}
