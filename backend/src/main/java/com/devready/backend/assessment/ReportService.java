package com.devready.backend.assessment;

import java.util.*;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

@Service
public class ReportService {
    private final JdbcTemplate db;
    private final ObjectMapper json;
    private final com.devready.backend.feedback.FeedbackWriter writer;
    public ReportService(JdbcTemplate db,ObjectMapper json,com.devready.backend.feedback.FeedbackWriter writer) {
        this.db=db; this.json=json; this.writer=writer;
    }
    private List<Map<String,Object>> topics(long id) {
        return db.queryForList("""
                SELECT t.id,t.name,count(*)::int AS attempts,count(*) FILTER(WHERE s.is_correct)::int AS solved,
                sum(q.band)::int AS weight,sum(CASE WHEN s.is_correct THEN q.band ELSE 0 END)::int AS correct_weight,
                max(q.band) FILTER(WHERE NOT s.is_correct) AS missed_band,
                sum(s.run_count)::int AS runs,sum(s.compile_errors)::int AS errors,sum(s.tle_count)::int AS tles,
                count(*) FILTER(WHERE s.first_run_ms>500*q.time_limit_sec)::int AS slow
                FROM submissions s JOIN session_questions sq ON sq.id=s.session_question_id
                JOIN questions q ON q.id=sq.question_id JOIN topics t ON t.id=q.topic_id
                WHERE sq.session_id=? GROUP BY t.id ORDER BY t.id
                """,id);
    }
    public void save(long user,long id) { save(user,id,true); }
    public void save(long user,long id,boolean updateAbility) {
        var rows=topics(id);
        var weak=rows.stream().filter(t->(int)t.get("attempts")>=2 && accuracy(t)<.5)
                .sorted(Comparator.comparingDouble(ReportService::accuracy)
                .thenComparing(t->(Integer)t.get("missed_band"),Comparator.reverseOrder())).limit(3).toList();
        var strong=rows.stream().filter(t->accuracy(t)>=.8).map(t->t.get("name")).toList();
        var observations=new ArrayList<String>();
        for (var t:rows) {
            int solved=(int)t.get("solved");
            observations.addAll(ProcessAnalyzer.observations(t));
            if (updateAbility) {
                double estimate=DifficultyEngine.estimate((int)t.get("correct_weight"),(int)t.get("weight"));
                var priors=db.queryForList("""
                        SELECT (s.payload->'topicCounts'->>?)::int FROM external_accounts a JOIN LATERAL
                        (SELECT payload FROM profile_snapshots WHERE external_account_id=a.id AND status='OK' ORDER BY id DESC LIMIT 1) s ON true
                        WHERE a.user_id=? AND a.provider='CODEFORCES' AND (s.payload->'topicCounts'->>?) IS NOT NULL
                        """,Integer.class,t.get("name"),user,t.get("name"));
                Double prior=null;
                if(!priors.isEmpty()) {
                    int count=priors.getFirst();
                    prior=count<5?1.3:count<20?1.8:count<50?2.3:2.7;
                }
                double blended=db.queryForObject("""
                        INSERT INTO ability_estimates(user_id,topic_id,live_ability,sessions_count,attempts,external_prior)
                        VALUES(?,?,?,1,?,?) ON CONFLICT(user_id,topic_id) DO UPDATE SET
                        live_ability=ability_estimates.live_ability+(excluded.live_ability-ability_estimates.live_ability)*
                        greatest(0.3,1.0/(ability_estimates.sessions_count+1)),sessions_count=ability_estimates.sessions_count+1,
                        external_prior=excluded.external_prior,attempts=ability_estimates.attempts+excluded.attempts,updated_at=now() RETURNING live_ability
                        """,Double.class,user,t.get("id"),estimate,t.get("attempts"),prior);
                db.update("INSERT INTO score_events(session_id,user_id,topic_id,source_type,value,note) VALUES(?,?,?,'BLEND',?,?)",
                        id,user,t.get("id"),blended,"Topic estimate from "+solved+" of "+t.get("attempts")+" answers, weighted by band.");
            }
        }
        String advice=weak.stream().map(t->"Practise 5 band "+t.get("missed_band")+" questions on "+t.get("name")+" and retry the missed ones.")
                .collect(Collectors.joining(" "));
        if (advice.isBlank()) advice=rows.isEmpty()?"Complete a question to receive topic feedback.":"Try another round to collect more topic evidence.";
        var topicNames=weak.stream().map(t->(String)t.get("name")).toList();
        var feedback=writer.write(topicNames,observations,advice);
        db.update("""
                INSERT INTO feedback_reports(session_id,weak_topics,strong_topics,behaviours,next_steps,generated_by)
                VALUES(?,?::jsonb,?::jsonb,?::jsonb,?,?)
                """,id,json.writeValueAsString(weak.stream().map(t->t.get("name")).toList()),json.writeValueAsString(strong),
                json.writeValueAsString(observations),feedback.text(),feedback.provider());
    }
    private static double accuracy(Map<String,Object> t) { return (int)t.get("solved")/(double)(int)t.get("attempts"); }
    public Object read(long id) {
        var report=db.queryForMap("SELECT weak_topics::text,strong_topics::text,behaviours::text,next_steps,generated_by FROM feedback_reports WHERE session_id=?",id);
        for(String key:List.of("weak_topics","strong_topics","behaviours")) report.put(key,json.readValue((String)report.get(key),String[].class));
        report.put("session",db.queryForMap("SELECT type,status,proctored,termination_reason,started_at,ended_at,phase,level FROM sessions WHERE id=?",id));
        report.put("answers",db.queryForList("""
                SELECT a.id AS submission_id,sq.question_id,q.skill,sq.seq,sq.phase,sq.level_before,
                       lead(sq.level_before,1,ss.level) OVER (ORDER BY sq.seq) AS level_after,
                       t.name AS topic,q.title,q.statement,q.options->>(a.selected_option::int) AS chosen_option,
                       CASE WHEN NOT a.is_correct THEN q.worked_solution END AS worked_solution,
                       q.band,a.is_correct,a.time_taken_ms,a.run_count,
                       a.compile_errors,a.tle_count,a.first_run_ms,a.passed_tests,a.total_tests,a.judge_status,
                       a.language,a.source_code
                FROM session_questions sq JOIN submissions a ON a.session_question_id=sq.id
                JOIN sessions ss ON sq.session_id=ss.id JOIN questions q ON sq.question_id=q.id
                JOIN topics t ON t.id=q.topic_id WHERE sq.session_id=? ORDER BY sq.seq
                """,id));
        report.put("topics",topics(id));
        report.put("events",db.queryForList("SELECT t.name,e.value,e.note,e.source_type FROM score_events e LEFT JOIN topics t ON t.id=e.topic_id WHERE session_id=? ORDER BY e.id",id));
        report.put("integrity",db.queryForList("SELECT type,severity,count(*) AS count FROM anticheat_events WHERE session_id=? GROUP BY type,severity ORDER BY type,severity",id));
        return report;
    }
}
