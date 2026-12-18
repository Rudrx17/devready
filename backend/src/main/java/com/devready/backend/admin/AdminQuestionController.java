
package com.devready.backend.admin;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.ObjectMapper;

@RestController
@RequestMapping("/api/admin/questions")
public class AdminQuestionController {

    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper mapper;

    public AdminQuestionController(JdbcTemplate jdbcTemplate, ObjectMapper mapper) {
        this.jdbcTemplate = jdbcTemplate;
        this.mapper = mapper;
    }

    // Get all questions
    @GetMapping
    public List<Map<String, Object>> getAllQuestions() {
        return jdbcTemplate.queryForList("""
            SELECT q.id, q.type, q.topic_id,
                   t.name AS topic_name, t.category,
                   q.band, q.title, q.statement,
                   q.options, q.correct_option,
                   q.time_limit_sec, q.active, q.created_at
            FROM questions q
            JOIN topics t ON q.topic_id = t.id
            ORDER BY q.id DESC
            """);
    }

    // Get available topics
    @GetMapping("/topics")
    public List<Map<String, Object>> getAllTopics() {
        return jdbcTemplate.queryForList("""
            SELECT id, name, category
            FROM topics
            ORDER BY name
            """);
    }

    // Get one coding problem with its test cases
    @GetMapping("/{id}")
    public Map<String, Object> getQuestion(@PathVariable Long id) {

        Map<String, Object> question = jdbcTemplate.queryForMap("""
            SELECT q.id, q.type, q.topic_id,
                   t.name AS topic_name, q.band,
                   q.title, q.statement, q.options,
                   q.correct_option, q.time_limit_sec, q.active
            FROM questions q
            JOIN topics t ON q.topic_id = t.id
            WHERE q.id = ?
            """, id);

        if (!"CODING".equals(question.get("type"))) {
            throw notFound("Coding problem not found.");
        }

        List<Map<String, Object>> testCases = jdbcTemplate.queryForList("""
            SELECT id, stdin, expected_output, is_sample
            FROM test_cases
            WHERE question_id = ?
            ORDER BY id
            """, id);

        question.put("testCases", testCases);

        return question;
    }

    // Create a question
    @PostMapping
    @Transactional
    public Map<String, Object> createQuestion(@RequestBody QuestionRequest request) {

        validateCommon(request);

        String type = request.type().trim().toUpperCase();

        if (!type.equals("CODING") && !type.equals("APTITUDE")) {
            throw badRequest("Question type must be CODING or APTITUDE.");
        }

        String optionsJson = null;
        Integer correctOption = null;

        if (type.equals("APTITUDE")) {
            validateAptitude(request);

            optionsJson = mapper.writeValueAsString(request.options());
            correctOption = request.correctOption();
        }

        if (type.equals("CODING")) {
            validateCoding(request);
        }

        Long questionId = jdbcTemplate.queryForObject("""
            INSERT INTO questions
                (type, topic_id, band, title, statement,
                 options, correct_option, time_limit_sec, active)
            VALUES (?, ?, ?, ?, ?, CAST(? AS jsonb), ?, ?, true)
            RETURNING id
            """,
            Long.class,
            type,
            request.topicId(),
            request.band(),
            request.title().trim(),
            request.statement().trim(),
            optionsJson,
            correctOption,
            request.timeLimitSec()
        );

        if (type.equals("CODING")) {
            insertTestCases(questionId, request.testCases());
        }

        return Map.of(
            "message", "Question created successfully",
            "id", questionId
        );
    }

    // Edit an existing coding problem
    @PutMapping("/{id}")
    @Transactional
    public Map<String, Object> updateCodingProblem(
            @PathVariable Long id,
            @RequestBody QuestionRequest request) {

        validateCommon(request);
        validateCoding(request);
        ensureCodingProblemExists(id);

        jdbcTemplate.update("""
            UPDATE questions
            SET topic_id = ?,
                band = ?,
                title = ?,
                statement = ?,
                time_limit_sec = ?
            WHERE id = ? AND type = 'CODING'
            """,
            request.topicId(),
            request.band(),
            request.title().trim(),
            request.statement().trim(),
            request.timeLimitSec(),
            id
        );

        // Replace old test cases with the updated test cases
        jdbcTemplate.update(
            "DELETE FROM test_cases WHERE question_id = ?", id
        );

        insertTestCases(id, request.testCases());

        return Map.of(
            "message", "Coding problem updated successfully",
            "id", id
        );
    }

    // Delete a coding problem
    @DeleteMapping("/{id}")
    @Transactional
    public Map<String, Object> deleteCodingProblem(@PathVariable Long id) {

        ensureCodingProblemExists(id);

        // Delete associated test cases first
        jdbcTemplate.update(
            "DELETE FROM test_cases WHERE question_id = ?", id
        );

        int deleted = jdbcTemplate.update("""
            DELETE FROM questions
            WHERE id = ? AND type = 'CODING'
            """, id);

        if (deleted == 0) {
            throw notFound("Coding problem not found.");
        }

        return Map.of(
            "message", "Coding problem deleted successfully",
            "id", id
        );
    }

    // Common validation
    private void validateCommon(QuestionRequest request) {

        if (request.type() == null ||
            request.topicId() == null ||
            request.band() == null ||
            request.title() == null ||
            request.statement() == null ||
            request.timeLimitSec() == null) {
            throw badRequest("Please provide all required question fields.");
        }

        if (request.band() < 1 || request.band() > 3) {
            throw badRequest("Difficulty must be between 1 and 3.");
        }

        if (request.title().isBlank() ||
            request.statement().isBlank() ||
            request.timeLimitSec() <= 0) {
            throw badRequest("Title, statement and valid time limit are required.");
        }
    }

    // Aptitude validation
    private void validateAptitude(QuestionRequest request) {

        if (request.options() == null ||
            request.options().size() != 4 ||
            request.options().stream().anyMatch(
                option -> option == null || option.isBlank())) {
            throw badRequest("Aptitude questions require exactly four options.");
        }

        if (request.correctOption() == null ||
            request.correctOption() < 0 ||
            request.correctOption() > 3) {
            throw badRequest("Correct option must be between 0 and 3.");
        }

        if (request.testCases() != null && !request.testCases().isEmpty()) {
            throw badRequest("Aptitude questions cannot have coding test cases.");
        }
    }

    // Coding validation
    private void validateCoding(QuestionRequest request) {

        if (!"CODING".equalsIgnoreCase(request.type())) {
            throw badRequest("This operation supports coding problems only.");
        }

        Integer validTopic = jdbcTemplate.queryForObject("""
            SELECT COUNT(*)
            FROM topics
            WHERE id = ? AND category = 'CODING'
            """,
            Integer.class,
            request.topicId()
        );

        if (validTopic == null || validTopic == 0) {
            throw badRequest("Please select a valid coding topic.");
        }

        if (request.testCases() == null ||
            request.testCases().stream().anyMatch(test ->
                test == null ||
                test.stdin() == null ||
                test.expectedOutput() == null ||
                test.sample() == null)) {
            throw badRequest("Coding questions require valid test cases.");
        }

        long samples = request.testCases().stream()
            .filter(TestCaseRequest::sample)
            .count();

        long hidden = request.testCases().size() - samples;

        if (samples < 2 || hidden < 5) {
            throw badRequest("Add at least 2 sample and 5 hidden test cases.");
        }
    }

    // Insert test cases
    private void insertTestCases(
            Long questionId,
            List<TestCaseRequest> testCases) {

        for (TestCaseRequest test : testCases) {
            jdbcTemplate.update("""
                INSERT INTO test_cases
                    (question_id, stdin, expected_output, is_sample)
                VALUES (?, ?, ?, ?)
                """,
                questionId,
                test.stdin(),
                test.expectedOutput(),
                test.sample()
            );
        }
    }

    // Check that the question exists and is a coding problem
    private void ensureCodingProblemExists(Long id) {

        Integer count = jdbcTemplate.queryForObject("""
            SELECT COUNT(*)
            FROM questions
            WHERE id = ? AND type = 'CODING'
            """,
            Integer.class,
            id
        );

        if (count == null || count == 0) {
            throw notFound("Coding problem not found.");
        }
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }

    public record QuestionRequest(
        String type,
        Integer topicId,
        Integer band,
        String title,
        String statement,
        List<String> options,
        Integer correctOption,
        Integer timeLimitSec,
        List<TestCaseRequest> testCases
    ) {}

    public record TestCaseRequest(
        String stdin,
        String expectedOutput,
        Boolean sample
    ) {}
}
