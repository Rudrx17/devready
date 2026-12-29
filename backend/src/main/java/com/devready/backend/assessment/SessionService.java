package com.devready.backend.assessment;

import com.devready.backend.common.ApiException;
import com.devready.backend.judge.Judge0Client;
import java.time.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import static org.springframework.http.HttpStatus.*;
import tools.jackson.databind.ObjectMapper;

@Service
@Transactional
public class SessionService {
    private final JdbcTemplate db;
    private final ObjectMapper json;
    private final Judge0Client judge;
    private final ReportService reports;
    public SessionService(JdbcTemplate db,ObjectMapper json,Judge0Client judge,ReportService reports) {
        this.db=db; this.json=json; this.judge=judge; this.reports=reports;
    }
    record Session(long id,String type,String status,double level,Instant deadline,int live,String phase,String seedSource,Double seed,boolean proctored) {
        boolean coding() { return type.equals("CODING"); }
        int limit() { return coding()?6:20; }
        int burstLength() { return "PROFILE".equals(seedSource)?(coding()?2:3):DifficultyEngine.burst(coding()); }
        int target(int answered) {
            if (!"PROFILE".equals(seedSource)) return DifficultyEngine.band(coding(),answered,level);
            if (answered>=burstLength()) return (int)Math.round(level);
            return coding() ? 1+2*answered : 1+answered;
        }
        boolean expired() { return !Instant.now().isBefore(deadline); }
    }
    private Session lock(long user,long id) {
        return db.query("""
                SELECT * FROM sessions WHERE user_id=? AND id=? FOR UPDATE
                """,(r,n)->new Session(id,r.getString("type"),r.getString("status"),r.getDouble("level"),
                        r.getTimestamp("deadline_at").toInstant(),r.getInt("live_answers"),r.getString("phase"),r.getString("seed_source"),(Double)r.getObject("seed_value"),r.getBoolean("proctored")),
                user,id).stream().findFirst().orElseThrow(()->new ApiException(NOT_FOUND,"Session not found"));
    }
    public Object start(long user,String type) { return start(user,type,false); }
    public Object start(long user,String type,boolean proctored) {
        if (!"CODING".equals(type) && !"APTITUDE".equals(type)) throw new ApiException(BAD_REQUEST,"Choose coding or aptitude.");
        var seeds=db.queryForList("""
                SELECT a.provider,p.payload->>'seed' AS seed FROM external_accounts a
                JOIN LATERAL (SELECT payload FROM profile_snapshots WHERE external_account_id=a.id AND status='OK' ORDER BY id DESC LIMIT 1) p ON true
                WHERE a.user_id=? AND (p.payload->>'seed') IS NOT NULL ORDER BY (a.provider='SELF'),a.id DESC LIMIT 1
                """,user);
        Double seed=seeds.isEmpty()?null:Double.valueOf((String)seeds.getFirst().get("seed"));
        String source=seed==null?"BURST":"SELF".equals(seeds.getFirst().get("provider"))?"SELF":"PROFILE";
        long id=db.queryForObject("""
                INSERT INTO sessions(user_id,type,seed_source,seed_value,deadline_at,proctored) VALUES(?,?,?,?,now()+? * interval '1 minute',?) RETURNING id
                """,Long.class,user,type,source,seed,type.equals("CODING")?90:30,proctored);
        if(seed!=null) db.update("INSERT INTO score_events(session_id,user_id,source_type,value,note) VALUES(?,?,'PROFILE',?,?)",
                id,user,seed,"Starting prior from "+source);
        return Map.of("id",id,"proctored",proctored);
    }
    public Object history(long user) {
        return db.queryForList("""
                SELECT s.id,s.type,s.status,s.proctored,s.termination_reason,s.started_at,s.deadline_at,s.ended_at,
                       count(a.id)::int AS answered,count(a.id) FILTER (WHERE a.is_correct)::int AS correct
                FROM sessions s LEFT JOIN session_questions sq ON sq.session_id=s.id
                LEFT JOIN submissions a ON a.session_question_id=sq.id
                WHERE s.user_id=? GROUP BY s.id ORDER BY s.id DESC
                """,user);
    }
    public Object next(long user,long id) {
        var s=lock(user,id);
        if (!s.status.equals("IN_PROGRESS") || s.expired()) return finish(user,id);
        int answered=db.queryForObject("SELECT count(*) FROM session_questions WHERE session_id=? AND answered_at IS NOT NULL",Integer.class,id);
        if (answered>=s.limit()) return finish(user,id);
        var current=db.queryForList("SELECT question_id FROM session_questions WHERE session_id=? AND answered_at IS NULL",Long.class,id);
        if (current.isEmpty()) {
            int band=s.target(answered);
            var choices=db.queryForList("""
                    SELECT q.id FROM questions q WHERE q.active AND q.type=?
                    AND NOT EXISTS(SELECT 1 FROM session_questions sq WHERE sq.session_id=? AND sq.question_id=q.id)
                    ORDER BY abs(q.band-?), (SELECT count(*) FROM session_questions sq JOIN questions prev
                    ON prev.id=sq.question_id WHERE sq.session_id=? AND prev.topic_id=q.topic_id),random() LIMIT 1
                    """,Long.class,s.type,id,band,id);
            if (choices.isEmpty()) return finish(user,id);
            db.update("INSERT INTO session_questions(session_id,question_id,seq,phase,level_before) VALUES(?,?,?,?,?)",
                    id,choices.getFirst(),answered+1,s.phase,s.level);
        }
        var q=db.queryForMap("""
                SELECT q.id,q.band,q.title,q.statement,q.options::text AS options,q.time_limit_sec,t.name AS topic,
                sq.served_at FROM session_questions sq JOIN questions q ON q.id=sq.question_id JOIN topics t ON t.id=q.topic_id
                WHERE sq.session_id=? AND sq.answered_at IS NULL
                """,id);
        q.put("options",q.get("options")==null?List.of():json.readValue((String)q.get("options"),String[].class));
        q.put("samples",db.queryForList("SELECT stdin,expected_output FROM test_cases WHERE question_id=? AND is_sample ORDER BY id",q.get("id")));
        return Map.of("status",s.status,"type",s.type,"phase",s.phase,"proctored",s.proctored,"deadline",s.deadline,"serverTime",Instant.now(),"question",q,"number",answered+1,"limit",s.limit());
    }
    public Object runCustom(long user,long id,long questionId,String language,String source,String stdin) {
        var s=lock(user,id);
        if (!s.status.equals("IN_PROGRESS") || s.expired()) throw new ApiException(CONFLICT,"Session closed. Open your report.");
        if (!s.coding()) throw new ApiException(BAD_REQUEST,"Custom input runs are only available in coding rounds.");
        var active=db.queryForList("""
                SELECT sq.id FROM session_questions sq
                WHERE sq.session_id=? AND sq.question_id=? AND sq.answered_at IS NULL
                """,Long.class,id,questionId);
        if (active.isEmpty()) throw new ApiException(CONFLICT,"Question has changed. Refresh the round.");
        return judge.runCustom(language,source,stdin);
    }
    public Object evaluate(long user,long id,SessionController.Answer body,boolean sample) {
        var s=lock(user,id);
        if (!s.status.equals("IN_PROGRESS") || s.expired()) throw new ApiException(CONFLICT,"Session closed. Open your report.");
        var rows=db.queryForList("""
                SELECT sq.id AS sqid,sq.seq,q.band,q.topic_id,q.time_limit_sec,q.correct_option,
                jsonb_array_length(q.options) AS choices,
                greatest(0,extract(epoch FROM clock_timestamp()-sq.served_at)*1000)::int AS elapsed
                FROM session_questions sq JOIN questions q ON q.id=sq.question_id
                WHERE sq.session_id=? AND q.id=? AND sq.answered_at IS NULL
                """,id,body.questionId());
        if (rows.isEmpty()) throw new ApiException(CONFLICT,"Question has changed. Refresh the round.");
        var q=rows.getFirst();
        long sq=((Number)q.get("sqid")).longValue();
        int elapsed=(int)q.get("elapsed");
        Judge0Client.Result result;
        if (s.coding()) {
            var cases=db.query("SELECT stdin,expected_output FROM test_cases WHERE question_id=? AND is_sample=? ORDER BY id",
                    (r,n)->new Judge0Client.Case(r.getString(1),r.getString(2)),body.questionId(),sample);
            result=judge.evaluate(body.language(),body.source(),cases,sample);
        } else {
            if (sample || body.option()==null || body.option()<0 || body.option()>=(int)q.get("choices"))
                throw new ApiException(BAD_REQUEST,"Select an available option.");
            boolean correct=body.option()==((Number)q.get("correct_option")).intValue();
            result=new Judge0Client.Result(correct?1:0,1,correct?3:4,correct?"Correct":"Incorrect");
        }
        if (sample) {
            db.update("""
                    INSERT INTO code_runs(session_question_id,language,passed_samples,total_samples,judge_status_id,judge_status,ms_since_served)
                    VALUES(?,?,?,?,?,?,?)
                    """,sq,body.language(),result.passed(),result.total(),result.status(),result.description(),elapsed);
            return result;
        }
        var runs=db.queryForMap("""
                SELECT count(*)::int AS runs,count(*) FILTER(WHERE judge_status_id=6)::int AS errors,
                count(*) FILTER(WHERE judge_status_id=5)::int AS tles,min(ms_since_served) AS first FROM code_runs WHERE session_question_id=?
                """,sq);
        var process=new ProcessSignal((int)runs.get("runs"),(int)runs.get("errors"),elapsed,(int)q.get("time_limit_sec"));
        boolean correct=result.passed()==result.total();
        double signal=s.coding()?process.signal(result.passed(),result.total()):(correct?1:-1);
        long submission=db.queryForObject("""
                INSERT INTO submissions(session_question_id,language,source_code,selected_option,passed_tests,total_tests,is_correct,signal,judge_status,
                time_taken_ms,run_count,compile_errors,tle_count,first_run_ms,efficiency) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id
                """,Long.class,sq,body.language(),s.coding()?body.source():null,body.option(),result.passed(),result.total(),correct,signal,result.description(),
                elapsed,process.runs(),process.errors(),runs.get("tles"),runs.get("first"),s.coding()?process.efficiency():1);
        db.update("UPDATE session_questions SET answered_at=clock_timestamp() WHERE id=?",sq);
        int seq=(int)q.get("seq");
        double level=s.level;
        String phase=s.phase;
        boolean live=phase.equals("LIVE");
        if (live) level=DifficultyEngine.next(level,s.live+1,signal);
        else if (seq==s.burstLength()) {
            var weights=db.queryForMap("""
                    SELECT sum(q.band)::int AS weight,sum(CASE WHEN sub.is_correct THEN q.band ELSE 0 END)::int AS correct
                    FROM submissions sub JOIN session_questions sq ON sq.id=sub.session_question_id
                    JOIN questions q ON q.id=sq.question_id WHERE sq.session_id=?
                    """,id);
            double estimate=Math.clamp(DifficultyEngine.estimate((int)weights.get("correct"),(int)weights.get("weight")),1.2,2.8);
            level=Math.clamp(s.seed==null?estimate:(s.seed+estimate)/2,1.2,2.8);
            phase="LIVE";
        }
        db.update("UPDATE sessions SET phase=?,level=?,live_answers=? WHERE id=?",phase,level,s.live+(live?1:0),id);
        db.update("INSERT INTO score_events(session_id,user_id,topic_id,source_type,source_id,value,note) VALUES(?,?,?,'ANSWER',?,?,?)",
                id,user,q.get("topic_id"),submission,signal,result.description()+"; level "+s.level+" → "+level);
        if (((Number)q.get("band")).intValue()==3 && correct && elapsed<5000)
            db.update("INSERT INTO anticheat_events(session_id,session_question_id,type,severity) VALUES(?,?,'FAST_CORRECT','REVIEW')",id,sq);
        if (s.coding() && correct && process.runs()==0)
            db.update("""
                    INSERT INTO anticheat_events(session_id,session_question_id,type,severity)
                    SELECT ?,?,'NO_RUN_PASTE','REVIEW' WHERE EXISTS (SELECT 1 FROM anticheat_events
                    WHERE session_question_id=? AND type='PASTE' AND severity='REVIEW')
                    """,id,sq,sq);
        if (seq>=s.limit()) finish(user,id);
        return result;
    }
    public Object finish(long user,long id) {
        var s=lock(user,id);
        if (s.status.equals("IN_PROGRESS")) {
            reports.save(user,id);
            db.update("UPDATE sessions SET status=?,ended_at=clock_timestamp() WHERE id=?",s.expired()?"EXPIRED":"COMPLETED",id);
        }
        return Map.of("status",s.status.equals("IN_PROGRESS")?(s.expired()?"EXPIRED":"COMPLETED"):s.status);
    }
    public Object terminate(long user,long id,String reason) {
        var s=lock(user,id);
        if (!s.status.equals("IN_PROGRESS")) return Map.of("status",s.status);
        if (!s.proctored) throw new ApiException(CONFLICT,"Only proctored sessions can be terminated for rule violations.");
        if (s.expired()) return finish(user,id);
        String safeReason=reason==null||reason.isBlank()?"STRIKE_LIMIT":reason.trim();
        if (!List.of("FULLSCREEN_EXIT","TAB_SWITCH","CAMERA_OFF","MIC_MUTED","STRIKE_LIMIT").contains(safeReason))
            throw new ApiException(BAD_REQUEST,"Unknown termination reason.");
        db.update("""
                INSERT INTO anticheat_events(session_id,session_question_id,type,severity,detail) VALUES(?,
                (SELECT id FROM session_questions WHERE session_id=? AND answered_at IS NULL),'PROCTORING_TERMINATED','HIGH',?::jsonb)
                """,id,id,json.writeValueAsString(Map.of("reason",safeReason)));
        reports.save(user,id,false);
        db.update("UPDATE sessions SET status='TERMINATED',termination_reason=?,ended_at=clock_timestamp() WHERE id=?",safeReason,id);
        return Map.of("status","TERMINATED","reason",safeReason);
    }
    public Object report(long user,long id) {
        var s=lock(user,id);
        if (s.status.equals("IN_PROGRESS")) {
            if (s.expired()) finish(user,id);
            else throw new ApiException(CONFLICT,"Finish the session to view the report.");
        }
        return reports.read(id);
    }
    public void event(long user,long id,String type,int length) {
        var s=lock(user,id);
        if (!s.status.equals("IN_PROGRESS") || s.expired()) return;
        if (type==null || !List.of("TAB_SWITCH","PASTE","FULLSCREEN_EXIT","WINDOW_BLUR","CAMERA_OFF","MIC_MUTED").contains(type))
            throw new ApiException(BAD_REQUEST,"Unknown event.");
        boolean review=type.equals("FULLSCREEN_EXIT") || type.equals("CAMERA_OFF") || type.equals("MIC_MUTED") || type.equals("PASTE") && length>200;
        if (type.equals("TAB_SWITCH")) review=db.queryForObject("SELECT count(*) FROM anticheat_events WHERE session_id=? AND type=?",Integer.class,id,type)>=2;
        db.update("""
                INSERT INTO anticheat_events(session_id,session_question_id,type,severity) VALUES(?,
                (SELECT id FROM session_questions WHERE session_id=? AND answered_at IS NULL),?,?)
                """,id,id,type,review?"REVIEW":"INFO");
    }
}
