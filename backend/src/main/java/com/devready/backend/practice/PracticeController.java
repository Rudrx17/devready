package com.devready.backend.practice;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/practice")
public class PracticeController {
    private final PracticeService service;
    public PracticeController(PracticeService service) { this.service=service; }
    public record Start(boolean retry) {}
    public record Choice(Integer option) {}
    @GetMapping public Object list(@AuthenticationPrincipal Jwt jwt) {
        return service.list(Long.parseLong(jwt.getSubject()));
    }
    @GetMapping("/{id}") public Object detail(@AuthenticationPrincipal Jwt jwt,@PathVariable long id) {
        return service.detail(Long.parseLong(jwt.getSubject()),id);
    }
    @PostMapping("/{id}/attempts") public Object open(@AuthenticationPrincipal Jwt jwt,@PathVariable long id,@RequestBody Start body) {
        return service.open(Long.parseLong(jwt.getSubject()),id,body.retry());
    }
    @PostMapping("/{id}/attempts/{attempt}/answer") public Object answer(@AuthenticationPrincipal Jwt jwt,@PathVariable long id,
            @PathVariable long attempt,@RequestBody Choice body) {
        return service.answer(Long.parseLong(jwt.getSubject()),id,attempt,body.option());
    }
}
