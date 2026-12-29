package com.devready.backend.practice;

import com.devready.backend.common.ApiException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import static org.springframework.http.HttpStatus.*;

@RestController
@RequestMapping("/api/bookmarks")
public class BookmarkController {
    private final JdbcTemplate db;

    public BookmarkController(JdbcTemplate db) {
        this.db = db;
    }

    public record BookmarkRequest(String note) {}

    @GetMapping
    public Object list(@AuthenticationPrincipal Jwt jwt) {
        long userId = Long.parseLong(jwt.getSubject());
        return db.queryForList("""
                SELECT b.question_id, b.note, b.updated_at,
                       q.title, q.type, q.band, q.statement, t.name AS topic
                FROM question_bookmarks b
                JOIN questions q ON q.id = b.question_id
                JOIN topics t ON t.id = q.topic_id
                WHERE b.user_id = ?
                ORDER BY b.updated_at DESC
                """, userId);
    }

    @PutMapping("/{questionId}")
    public Object save(@AuthenticationPrincipal Jwt jwt,
                       @PathVariable long questionId,
                       @RequestBody(required = false) BookmarkRequest body) {
        long userId = Long.parseLong(jwt.getSubject());
        String note = body == null || body.note() == null ? "" : body.note().trim();
        if (note.length() > 500) {
            throw new ApiException(BAD_REQUEST, "Note must be 500 characters or fewer.");
        }
        int exists = db.queryForObject("SELECT count(*) FROM questions WHERE id = ?", Integer.class, questionId);
        if (exists == 0) {
            throw new ApiException(NOT_FOUND, "Question not found.");
        }
        db.update("""
                INSERT INTO question_bookmarks(user_id, question_id, note)
                VALUES(?, ?, ?)
                ON CONFLICT(user_id, question_id)
                DO UPDATE SET note = excluded.note, updated_at = now()
                """, userId, questionId, note);
        return java.util.Map.of("question_id", questionId, "note", note);
    }

    @DeleteMapping("/{questionId}")
    public void remove(@AuthenticationPrincipal Jwt jwt, @PathVariable long questionId) {
        long userId = Long.parseLong(jwt.getSubject());
        db.update("DELETE FROM question_bookmarks WHERE user_id = ? AND question_id = ?", userId, questionId);
    }
}
