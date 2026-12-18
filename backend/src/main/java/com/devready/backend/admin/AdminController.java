
package com.devready.backend.admin;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final JdbcTemplate jdbcTemplate;

    public AdminController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/dashboard/stats")
    public Map<String, Object> getDashboardStats() {
        Integer totalUsers = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM users", Integer.class);
        Integer totalQuestions = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM questions", Integer.class);
        Integer codingProblems = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM questions WHERE type = 'CODING'",
                Integer.class);
        Integer totalSessions = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM sessions", Integer.class);

        return Map.of(
                "totalUsers", totalUsers,
                "totalQuestions", totalQuestions,
                "codingProblems", codingProblems,
                "totalSessions", totalSessions
        );
    }

    @GetMapping("/users")
    public List<Map<String, Object>> getAllUsers(
            @RequestParam(required = false, defaultValue = "") String search) {

        String keyword = "%" + search.trim().toLowerCase() + "%";

        return jdbcTemplate.queryForList(
                """
                SELECT id, full_name, email, role, year_of_study,
                       created_at, active
                FROM users
                WHERE LOWER(full_name) LIKE ?
                   OR LOWER(email) LIKE ?
                ORDER BY created_at DESC
                """,
                keyword, keyword
        );
    }

    @GetMapping("/users/{id}")
    public Map<String, Object> getUserById(@PathVariable Long id) {
        try {
            return jdbcTemplate.queryForMap(
                    """
                    SELECT id, full_name, email, role, year_of_study,
                           created_at, active
                    FROM users WHERE id = ?
                    """,
                    id
            );
        } catch (org.springframework.dao.EmptyResultDataAccessException e) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "User not found");
        }
    }

    @PutMapping("/users/{id}")
    public Map<String, Object> updateUser(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {

        String fullName = body.get("full_name") instanceof String
                ? ((String) body.get("full_name")).trim() : "";

        String email = body.get("email") instanceof String
                ? ((String) body.get("email")).trim().toLowerCase() : "";

        Object yearValue = body.get("year_of_study");
        Short year = null;

        if (fullName.isBlank() || email.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Name and email are required");
        }

        if (!email.matches("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid email address");
        }

        if (yearValue != null && !yearValue.toString().isBlank()) {
            try {
                int parsedYear = Integer.parseInt(yearValue.toString());
                if (parsedYear < 1 || parsedYear > 6) {
                    throw new NumberFormatException();
                }
                year = (short) parsedYear;
            } catch (NumberFormatException e) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Year of study must be between 1 and 6");
            }
        }

        Integer existingUser = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM users WHERE id = ?",
                Integer.class, id);

        if (existingUser == null || existingUser == 0) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "User not found");
        }

        Integer duplicateEmail = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM users WHERE LOWER(email) = LOWER(?) AND id <> ?",
                Integer.class, email, id);

        if (duplicateEmail != null && duplicateEmail > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email is already used by another user");
        }

        jdbcTemplate.update(
                """
                UPDATE users
                SET full_name = ?, email = ?, year_of_study = ?
                WHERE id = ?
                """,
                fullName, email, year, id
        );

        return getUserById(id);
    }

    @PatchMapping("/users/{id}/status")
    public Map<String, Object> updateUserStatus(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal Jwt jwt) {

        Object activeValue = body.get("active");

        if (!(activeValue instanceof Boolean)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Active status must be true or false");
        }

        boolean active = (Boolean) activeValue;

        Long adminId;
        try {
            adminId = Long.valueOf(jwt.getSubject());
        } catch (Exception e) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Invalid administrator token");
        }

        if (id.equals(adminId) && !active) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "You cannot deactivate your own account");
        }

        int updated = jdbcTemplate.update(
                "UPDATE users SET active = ? WHERE id = ?",
                active, id
        );

        if (updated == 0) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "User not found");
        }

        return getUserById(id);
    }

    // Admin Feedback Management
    @GetMapping("/feedback")
    public List<Map<String, Object>> getAllFeedbackReports() {

        return jdbcTemplate.queryForList("""
                SELECT
                    fr.id AS report_id,
                    fr.session_id,
                    u.id AS user_id,
                    u.full_name,
                    u.email,
                    s.type AS session_type,
                    s.status AS session_status,
                    fr.weak_topics,
                    fr.strong_topics,
                    fr.behaviours,
                    fr.next_steps,
                    fr.generated_by,
                    fr.created_at
                FROM feedback_reports fr
                JOIN sessions s ON s.id = fr.session_id
                JOIN users u ON u.id = s.user_id
                ORDER BY fr.created_at DESC
                """);
    }

    // Admin Analytics
    @GetMapping("/analytics")
    public Map<String, Object> getAnalytics() {

        Map<String, Object> analytics = new java.util.HashMap<>();

        // Student Analytics
        analytics.put("totalStudents",
                jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM users WHERE role = 'STUDENT'",
                        Integer.class));

        analytics.put("activeStudents",
                jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM users WHERE role = 'STUDENT' AND active = TRUE",
                        Integer.class));

        analytics.put("inactiveStudents",
                jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM users WHERE role = 'STUDENT' AND active = FALSE",
                        Integer.class));

        // Question Analytics
        analytics.put("totalQuestions",
                jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM questions",
                        Integer.class));

        analytics.put("aptitudeQuestions",
                jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM questions WHERE type = 'APTITUDE'",
                        Integer.class));

        analytics.put("codingProblems",
                jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM questions WHERE type = 'CODING'",
                        Integer.class));

        analytics.put("activeQuestions",
                jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM questions WHERE active = TRUE",
                        Integer.class));

        analytics.put("inactiveQuestions",
                jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM questions WHERE active = FALSE",
                        Integer.class));

        // Session Analytics
        analytics.put("totalSessions",
                jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM sessions",
                        Integer.class));

        analytics.put("completedSessions",
                jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM sessions WHERE status = 'COMPLETED'",
                        Integer.class));

        analytics.put("inProgressSessions",
                jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM sessions WHERE status = 'IN_PROGRESS'",
                        Integer.class));

        analytics.put("expiredSessions",
                jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM sessions WHERE status = 'EXPIRED'",
                        Integer.class));

        // Feedback Analytics
        analytics.put("totalFeedback",
                jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM feedback_reports",
                        Integer.class));

        analytics.put("geminiFeedback",
                jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM feedback_reports WHERE generated_by = 'GEMINI'",
                        Integer.class));

        analytics.put("templateFeedback",
                jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM feedback_reports WHERE generated_by = 'TEMPLATE'",
                        Integer.class));

        // Recent 7-day session activity
        analytics.put("weeklySessions",
                jdbcTemplate.queryForList("""
                        SELECT TO_CHAR(DATE(started_at), 'Dy') AS day,
                               COUNT(*) AS total
                        FROM sessions
                        WHERE started_at >= CURRENT_DATE - INTERVAL '6 days'
                        GROUP BY DATE(started_at)
                        ORDER BY DATE(started_at)
                        """));

        // Recent 7-day student registrations
        analytics.put("weeklyRegistrations",
                jdbcTemplate.queryForList("""
                        SELECT TO_CHAR(DATE(created_at), 'Dy') AS day,
                               COUNT(*) AS total
                        FROM users
                        WHERE created_at >= CURRENT_DATE - INTERVAL '6 days'
                          AND role = 'STUDENT'
                        GROUP BY DATE(created_at)
                        ORDER BY DATE(created_at)
                        """));

        return analytics;
    }
}
