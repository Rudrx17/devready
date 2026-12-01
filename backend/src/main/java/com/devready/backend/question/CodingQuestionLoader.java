package com.devready.backend.question;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;

@Component
public class CodingQuestionLoader implements ApplicationRunner {
    private final JdbcTemplate db;
    private final ObjectMapper mapper;

    public CodingQuestionLoader(JdbcTemplate db, ObjectMapper mapper) {
        this.db = db;
        this.mapper = mapper;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws IOException {
        var resolver = new PathMatchingResourcePatternResolver();
        var resources = resolver.getResources("classpath*:questions/coding/*.json");
        Arrays.sort(resources, Comparator.comparing(Resource::getFilename));
        for (var resource : resources) {
            var key = "coding/" + resource.getFilename();
            Seed seed;
            try (var input = resource.getInputStream()) {
                seed = mapper.readValue(input, Seed.class);
            }
            if (!seed.valid()) {
                throw new IllegalArgumentException("Invalid coding question seed: " + key);
            }
            var ids = db.queryForList("""
                    INSERT INTO questions (seed_key, type, topic_id, band, title, statement, time_limit_sec)
                    VALUES (?, 'CODING', (SELECT id FROM topics WHERE name = ? AND category = 'CODING'),
                            ?, ?, ?, ?)
                    ON CONFLICT (seed_key) DO NOTHING RETURNING id
                    """, Long.class, key, seed.topic(), seed.band(), seed.title(), seed.statement(), seed.timeLimitSec());
            if (ids.isEmpty()) {
                continue;
            }
            for (var test : seed.tests()) {
                db.update("INSERT INTO test_cases (question_id, stdin, expected_output, is_sample) VALUES (?, ?, ?, ?)",
                        ids.getFirst(), test.stdin(), test.expected(), test.sample());
            }
        }
    }

    record Seed(String type, String topic, int band, String title, String statement,
                int timeLimitSec, List<Case> tests) {
        boolean valid() {
            return "CODING".equals(type) && topic != null && !topic.isBlank()
                    && band >= 1 && band <= 3 && timeLimitSec > 0
                    && title != null && !title.isBlank() && statement != null && !statement.isBlank()
                    && tests != null && tests.stream().allMatch(t -> t != null && t.valid())
                    && tests.stream().filter(Case::sample).count() >= 2
                    && tests.stream().filter(t -> !t.sample()).count() >= 5;
        }
    }

    record Case(String stdin, String expected, Boolean sample) {
        boolean valid() {
            return stdin != null && expected != null && sample != null;
        }
    }
}
