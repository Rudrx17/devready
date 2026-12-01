package com.devready.backend.question;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest
@Transactional
class CodingQuestionLoaderTest {
    @Autowired CodingQuestionLoader loader;
    @Autowired JdbcTemplate db;

    @Test
    void loadsTheSeedOnceAcrossRepeatedRuns() throws Exception {
        var key = "coding/sum-of-array.json";
        // Simulate a fresh import inside the rolled-back test transaction.
        db.update("UPDATE questions SET seed_key = NULL WHERE seed_key = ?", key);
        loader.run(null);
        var id = db.queryForObject("SELECT id FROM questions WHERE seed_key = ?", Long.class, key);
        loader.run(null);
        assertEquals(id, db.queryForObject("SELECT id FROM questions WHERE seed_key = ?", Long.class, key));
        assertEquals(2, countCases(id, true));
        assertEquals(5, countCases(id, false));
    }

    private int countCases(long id, boolean sample) {
        return db.queryForObject("SELECT COUNT(*) FROM test_cases WHERE question_id = ? AND is_sample = ?",
                Integer.class, id, sample);
    }
}
