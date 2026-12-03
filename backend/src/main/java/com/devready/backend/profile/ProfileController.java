package com.devready.backend.profile;

import java.net.URI;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/profiles")
public class ProfileController {
    private final ProfileService service;
    public ProfileController(ProfileService service) { this.service=service; }
    public record Handle(String handle) {}
    @GetMapping("/summary") public Object summary(@AuthenticationPrincipal Jwt jwt) { return service.summary(Long.parseLong(jwt.getSubject())); }
    @PostMapping("/self-report") public void self(@AuthenticationPrincipal Jwt jwt,@RequestBody Handle body) { service.self(Long.parseLong(jwt.getSubject()),body.handle()); }
    @DeleteMapping("/{provider}") public void disconnect(@AuthenticationPrincipal Jwt jwt,@PathVariable String provider) { service.remove(Long.parseLong(jwt.getSubject()),provider); }
    @PostMapping("/github/connect") public Object github(@AuthenticationPrincipal Jwt jwt) {
        return Map.of("url",service.authorize(Long.parseLong(jwt.getSubject())));
    }
    @GetMapping("/github/callback") public ResponseEntity<Void> callback(@RequestParam String state,@RequestParam String code) {
        return ResponseEntity.status(303).location(URI.create(service.callback(state,code))).build();
    }
    @PostMapping("/leetcode") public void leetcode(@AuthenticationPrincipal Jwt jwt,@RequestBody Handle body) {
        service.leetcode(Long.parseLong(jwt.getSubject()),body.handle());
    }
    @PostMapping("/codeforces") public void codeforces(@AuthenticationPrincipal Jwt jwt,@RequestBody Handle body) {
        service.codeforces(Long.parseLong(jwt.getSubject()),body.handle());
    }
}
