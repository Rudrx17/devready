package com.devready.backend.practice;

import com.devready.backend.common.ApiException;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;
import static org.springframework.http.HttpStatus.*;

@Service
@Transactional
public class PracticeService {
    private final JdbcTemplate db;
    private final ObjectMapper json;
    public PracticeService(JdbcTemplate db, ObjectMapper json) {
        this.db = db;
        this.json = json;
    }

    private static final String ORIGINS = """
            FROM submissions a JOIN session_questions sq ON sq.id=a.session_question_id
            JOIN sessions s ON s.id=sq.session_id JOIN questions q ON q.id=sq.question_id
            WHERE s.user_id=? AND s.status IN ('COMPLETED','EXPIRED') AND s.type='APTITUDE'
              AND NOT a.is_correct AND q.skill IS NOT NULL
            """;

    public Object list(long user) {
        return db.queryForList("""
                SELECT a.id, s.id AS session_id, q.skill, q.statement, a.created_at,
                  (SELECT count(*) FROM practice_attempts p WHERE p.submission_id=a.id AND p.answered_at IS NOT NULL) AS completed,
                  EXISTS(SELECT 1 FROM practice_attempts p WHERE p.submission_id=a.id AND p.answered_at IS NULL) AS pending
                """ + ORIGINS + " ORDER BY a.id DESC", user);
    }

    private Map<String,Object> origin(long user,long id) {
        return db.queryForList("""
                SELECT a.id,q.skill,q.statement,q.worked_solution,q.options->>(a.selected_option::int) AS chosen,
                       s.id AS session_id
                """ + ORIGINS + " AND a.id=?",user,id).stream().findFirst()
                .orElseThrow(()->new ApiException(NOT_FOUND,"Practice entry not found."));
    }

    public Object detail(long user,long id) {
        var entry=origin(user,id);
        var attempts=db.queryForList("""
                SELECT p.id,p.prompt_id IS NULL AS retry,coalesce(f.statement,q.statement) AS statement,
                       coalesce(f.options,q.options)::text AS options,p.selected_option,p.correct,
                       CASE WHEN p.answered_at IS NOT NULL THEN coalesce(f.solution,q.worked_solution) END AS solution
                FROM practice_attempts p JOIN submissions a ON a.id=p.submission_id
                JOIN session_questions sq ON sq.id=a.session_question_id JOIN questions q ON q.id=sq.question_id
                LEFT JOIN practice_prompts f ON f.id=p.prompt_id WHERE p.submission_id=? ORDER BY p.id DESC
                """,id);
        for(var row:attempts) row.put("options",json.readValue((String)row.get("options"),String[].class));
        entry.put("attempts",attempts);
        return entry;
    }

    public Object open(long user,long id,boolean retry) {
        // Serialise notebook choices per learner, including fresh picks for two different mistakes.
        db.queryForObject("SELECT id FROM users WHERE id=? FOR UPDATE",Long.class,user);
        var entry=origin(user,id);
        var pending=db.queryForList("SELECT id FROM practice_attempts WHERE submission_id=? AND answered_at IS NULL",Long.class,id);
        if(pending.isEmpty()) {
            Integer prompt=null;
            if(!retry) {
                var available=db.queryForList("""
                        SELECT f.id FROM practice_prompts f WHERE f.skill=? AND NOT EXISTS (
                          SELECT 1 FROM practice_attempts p JOIN submissions a ON a.id=p.submission_id
                          JOIN session_questions sq ON sq.id=a.session_question_id JOIN sessions s ON s.id=sq.session_id
                          WHERE p.prompt_id=f.id AND s.user_id=?)
                        ORDER BY f.id LIMIT 1
                        """,Integer.class,entry.get("skill"),user);
                if(!available.isEmpty()) prompt=available.getFirst();
            }
            db.update("INSERT INTO practice_attempts(submission_id,prompt_id) VALUES(?,?)",id,prompt);
        }
        return detail(user,id);
    }

    public Object answer(long user,long id,long attempt,Integer option) {
        origin(user,id);
        var records=db.queryForList("""
                SELECT p.selected_option,coalesce(f.correct_option,q.correct_option)::int AS expected,
                       jsonb_array_length(coalesce(f.options,q.options)) AS choices
                FROM practice_attempts p JOIN submissions a ON a.id=p.submission_id
                JOIN session_questions sq ON sq.id=a.session_question_id JOIN questions q ON q.id=sq.question_id
                LEFT JOIN practice_prompts f ON p.prompt_id=f.id WHERE p.id=? AND p.submission_id=? FOR UPDATE OF p
                """,attempt,id);
        if(records.isEmpty()) throw new ApiException(NOT_FOUND,"Practice attempt not found.");
        var row=records.getFirst();
        if(option==null || option<0 || option>=(int)row.get("choices")) throw new ApiException(BAD_REQUEST,"Select a listed answer.");
        if(row.get("selected_option")==null) {
            db.update("UPDATE practice_attempts SET selected_option=?,correct=?,answered_at=now() WHERE id=?",
                    option,option.equals(row.get("expected")),attempt);
        } else if(((Number)row.get("selected_option")).intValue()!=option)
            throw new ApiException(CONFLICT,"This attempt already has a saved answer.");
        return detail(user,id);
    }
}
