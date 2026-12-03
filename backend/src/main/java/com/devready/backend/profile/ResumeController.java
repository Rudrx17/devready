package com.devready.backend.profile;

import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/profiles")
public class ResumeController {
    private final ResumeService resumes;
    public ResumeController(ResumeService resumes) { this.resumes=resumes; }
    @PostMapping("/resume") public Object extract(@RequestParam MultipartFile file) { return resumes.extract(file); }
    @GetMapping("/skills") public Object skills(@AuthenticationPrincipal Jwt jwt) {return resumes.read(Long.parseLong(jwt.getSubject()));}
    @PutMapping("/skills") public void save(@AuthenticationPrincipal Jwt jwt,@RequestBody List<String> skills) {
        resumes.save(Long.parseLong(jwt.getSubject()),skills);
    }
}
