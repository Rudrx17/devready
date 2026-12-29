package com.devready.backend.assessment;

import com.devready.backend.judge.Judge0Client;
import java.net.URI;
import java.net.http.*;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import tools.jackson.databind.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT,properties={"GEMINI_API_KEY=","JUDGE0_URL="})
class AssessmentFlowTest {
    @LocalServerPort int port;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate db;
    @MockitoBean Judge0Client judge;
    private final HttpClient http=HttpClient.newHttpClient();
    private String token;
    private final java.util.List<String> emails=new java.util.ArrayList<>();
    @org.junit.jupiter.api.AfterEach void cleanAccounts() {
        for(String email:emails) {
            db.update("DELETE FROM sessions WHERE user_id=(SELECT id FROM users WHERE email=?)",email);
            db.update("DELETE FROM users WHERE email=?",email);
        }
    }
    private JsonNode request(String path,Object body,int status) throws Exception {
        var req=HttpRequest.newBuilder(URI.create("http://localhost:"+port+"/api/"+path));
        if(token!=null) req.header("Authorization","Bearer "+token);
        if(body!=null) req.header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)));
        var response=http.send(req.build(),HttpResponse.BodyHandlers.ofString());
        assertEquals(status,response.statusCode(),response.body());
        return response.body().isBlank()?json.createObjectNode():json.readTree(response.body());
    }
    private void register() throws Exception {
        String email=UUID.randomUUID()+"@example.org";
        emails.add(email);
        token=request("auth/register",Map.of("email",email,"password","testpass123","fullName","Assessment test"),201).get("token").asString();
    }
    @Test void notebookKeepsFreshPracticeSeparateFromAssessmentScores() throws Exception {
        register();
        long id=request("sessions",Map.of("type","APTITUDE"),200).get("id").asLong();
        String session="sessions/"+id;
        long question=db.queryForObject("SELECT id FROM questions WHERE seed_key='apt-2'",Long.class);
        db.update("INSERT INTO session_questions(session_id,question_id,seq,phase,level_before) VALUES(?,?,1,'BURST',2)",id,question);
        var live=request(session+"/next",null,200).get("question");
        assertFalse(live.has("worked_solution"));
        request(session+"/answers",Map.of("questionId",question,"option",0),200);
        long missed=db.queryForObject("SELECT a.id FROM submissions a JOIN session_questions sq ON sq.id=a.session_question_id WHERE sq.session_id=?",Long.class,id);
        String entry="practice/"+missed;
        request(entry,null,404);
        assertTrue(request("practice",null,200).isEmpty());
        request(session+"/finish",Map.of(),200);
        var report=request(session+"/report",null,200);
        var abilities=request("abilities",null,200);
        assertEquals("Percentages",report.at("/answers/0/skill").asString());
        assertTrue(report.at("/answers/0/worked_solution").asString().contains("240"));
        assertEquals(missed,request("practice",null,200).get(0).get("id").asLong());
        var owner=token; register(); request(entry,null,404); request(entry+"/attempts",Map.of("retry",false),404); token=owner;
        var questions=new java.util.HashSet<String>();
        for(int round=0;round<4;round++) {
            var a=request(entry+"/attempts",Map.of("retry",false),200).at("/attempts/0");
            assertEquals(round==3,a.get("retry").asBoolean());
            assertTrue(a.get("solution").isNull());
            assertFalse(a.has("expected"));
            assertTrue(questions.add(a.get("statement").asString()));
            assertEquals(a,request(entry,null,200).at("/attempts/0"));
            assertEquals(a,request(entry+"/attempts",Map.of("retry",true),200).at("/attempts/0"));
            String answer=entry+"/attempts/"+a.get("id").asLong()+"/answer";
            request(answer,Map.of("option",99),400);
            int choice=round==3?2:0;
            var checked=request(answer,Map.of("option",choice),200);
            assertFalse(checked.at("/attempts/0/solution").isNull());
            if(round==3) assertTrue(checked.at("/attempts/0/correct").asBoolean());
            assertEquals(checked,request(answer,Map.of("option",choice),200));
            request(answer,Map.of("option",1),409);
        }
        assertEquals(4,request(entry,null,200).get("attempts").size());
        assertEquals(report,request(session+"/report",null,200));
        assertEquals(abilities,request("abilities",null,200));
    }

    @Test void aptitudeRoundAndReport() throws Exception {
        register();
        String path="sessions/"+request("sessions",Map.of("type","APTITUDE"),200).get("id").asLong();
        for(int i=1;i<=20;i++) {
            var page=request(path+"/next",null,200);
            var q=page.get("question");
            assertFalse(q.has("correct_option"));
            assertEquals(i,page.get("number").asInt());
            assertEquals(i<=6?"BURST":"LIVE",page.get("phase").asString());
            if(i==1) {
                var restored=request(path+"/next",null,200);
                assertEquals(q,restored.get("question"));assertEquals(page.get("deadline"),restored.get("deadline"));
                String owner=token;register();request(path+"/next",null,404);token=owner;
            }
            var answer=Map.of("questionId",q.get("id").asLong(),"option",0);
            request(path+"/answers",answer,200);
            request(path+"/answers",answer,409);
        }
        assertEquals("COMPLETED",request(path+"/next",null,200).get("status").asString());
        var report=request(path+"/report",null,200);
        assertEquals("TEMPLATE",report.get("generated_by").asString());
        assertTrue(report.get("events").size()>=20);
        var answers=report.get("answers");
        assertEquals(20,answers.size());
        int correct=0;
        for(int i=0;i<answers.size();i++) {
            var a=answers.get(i);
            assertEquals(i+1,a.get("seq").asInt());
            if(a.get("is_correct").asBoolean()) correct++;
            if(i>0) assertEquals(answers.get(i-1).get("level_after"),a.get("level_before"));
        }
        assertEquals(report.at("/session/level"),answers.get(19).get("level_after"));
        var history=request("sessions",null,200).get(0);
        assertEquals(20,history.get("answered").asInt());
        assertEquals(correct,history.get("correct").asInt());
        var abilities=request("abilities",null,200);
        request(path+"/finish",Map.of(),200);
        assertEquals(abilities,request("abilities",null,200));
    }
    @Test void codingSamplesAndHiddenCasesAreSeparated() throws Exception {
        register();
        String path="sessions/"+request("sessions",Map.of("type","CODING"),200).get("id").asLong();
        var q=request(path+"/next",null,200).get("question");
        long id=q.get("id").asLong();
        assertEquals(2,q.get("samples").size());
        var answer=Map.of("questionId",id,"source","print(0)","language","python");
        when(judge.evaluate(anyString(),anyString(),anyList(),anyBoolean())).thenThrow(new com.devready.backend.common.ApiException(
                org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,"offline"));
        request(path+"/answers",answer,503);
        assertEquals(q,request(path+"/next",null,200).get("question"));
        doAnswer(inv->{int n=((java.util.List<?>)inv.getArgument(2)).size();return new Judge0Client.Result(n,n,3,"Accepted");})
                .when(judge).evaluate(anyString(),anyString(),anyList(),anyBoolean());
        long session=Long.parseLong(path.substring(9));
        when(judge.runCustom(anyString(),anyString(),anyString()))
                .thenReturn(new Judge0Client.SampleOutput("Accepted","99\n","",""));
        assertEquals("99\n",request("code/run-custom",Map.of("sessionId",session,"questionId",id,"source","print(99)","language","python","stdin",""),200).get("stdout").asString());
        assertEquals(2,request("code/run",Map.of("sessionId",session,"questionId",id,"source","print(0)","language","python"),200).get("total").asInt());
        for(int i=0;i<6;i++) {
            var question=request(path+"/next",null,200).get("question");
            var result=request(path+"/answers",Map.of("questionId",question.get("id").asLong(),"source","print(0)","language","python"),200);
            assertTrue(result.get("total").asInt()>=5);
        }
        var codingReport=request(path+"/report",null,200);
        assertTrue(codingReport.get("topics").size()>0);
        assertEquals("print(0)",codingReport.at("/answers/0/source_code").asString());
        assertEquals("python",codingReport.at("/answers/0/language").asString());
    }
    @Test void cachedExternalRatingShortensCodingCalibrationAndDisconnectRestoresColdStart() throws Exception {
        register();
        long user=db.queryForObject("SELECT id FROM users WHERE email=?",Long.class,emails.getFirst());
        long account=db.queryForObject("INSERT INTO external_accounts(user_id,provider,handle) VALUES(?,'CODEFORCES','fixture') RETURNING id",Long.class,user);
        db.update("INSERT INTO profile_snapshots(external_account_id,status,payload) VALUES(?,'OK','{\"seed\":2.3,\"rating\":1500}'::jsonb)",account);
        String path="sessions/"+request("sessions",Map.of("type","CODING"),200).get("id").asLong();
        doAnswer(inv->{int n=((java.util.List<?>)inv.getArgument(2)).size();return new Judge0Client.Result(n,n,3,"Accepted");})
                .when(judge).evaluate(anyString(),anyString(),anyList(),anyBoolean());
        for(int band:new int[]{1,3}) {
            var page=request(path+"/next",null,200);
            assertEquals(band,page.at("/question/band").asInt());
            request(path+"/answers",Map.of("questionId",page.at("/question/id").asLong(),"language","java","source","example"),200);
        }
        assertEquals("LIVE",request(path+"/next",null,200).get("phase").asString());
        var del=HttpRequest.newBuilder(URI.create("http://localhost:"+port+"/api/profiles/CODEFORCES"))
                .DELETE().header("Authorization","Bearer "+token).build();
        assertEquals(200,http.send(del,HttpResponse.BodyHandlers.ofString()).statusCode());
        long next=request("sessions",Map.of("type","CODING"),200).get("id").asLong();
        assertEquals("BURST",db.queryForObject("SELECT seed_source FROM sessions WHERE id=?",String.class,next));
    }
    @Test void selfReportRetainsFullBurstAndFlagsStaySeparate() throws Exception {
        register();
        request("profiles/self-report",Map.of("handle","Advanced"),200);
        long id=request("sessions",Map.of("type","APTITUDE"),200).get("id").asLong();
        assertEquals("SELF",db.queryForObject("SELECT seed_source FROM sessions WHERE id=?",String.class,id));
        String path="sessions/"+id;
        for(int n=0;n<3;n++) request(path+"/events",Map.of("type","TAB_SWITCH","length",0),200);
        for(int n=0;n<6;n++) {
            var page=request(path+"/next",null,200);
            assertEquals("BURST",page.get("phase").asString());
            request(path+"/answers",Map.of("questionId",page.at("/question/id").asLong(),"option",1),200);
        }
        assertEquals("LIVE",request(path+"/next",null,200).get("phase").asString());
        request(path+"/finish",Map.of(),200);
        var report=request(path+"/report",null,200);
        var counts=new java.util.HashMap<String,Integer>();
        for(var event:report.get("integrity")) {
            if("TAB_SWITCH".equals(event.get("type").asString())) counts.put(event.get("severity").asString(),event.get("count").asInt());
        }
        assertEquals(Map.of("INFO",2,"REVIEW",1),counts);
    }
    @Test void expiredSessionRejectsAnswersAndProducesReport() throws Exception {
        register();
        long id=request("sessions",Map.of("type","APTITUDE"),200).get("id").asLong();
        var page=request("sessions/"+id+"/next",null,200);
        db.update("UPDATE sessions SET deadline_at=now()-interval '1 second' WHERE id=?",id);
        request("sessions/"+id+"/answers",Map.of("questionId",page.at("/question/id").asLong(),"option",0),409);
        assertEquals("EXPIRED",request("sessions/"+id+"/next",null,200).get("status").asString());
        assertEquals(0,request("sessions/"+id+"/report",null,200).get("topics").size());
    }
    @Test void proctoredSessionTerminatesWithoutUpdatingAbilities() throws Exception {
        register();
        long practice=request("sessions",Map.of("type","APTITUDE"),200).get("id").asLong();
        request("sessions/"+practice+"/terminate",Map.of("reason","FULLSCREEN_EXIT"),409);
        long id=request("sessions",Map.of("type","APTITUDE","proctored",true),200).get("id").asLong();
        String path="sessions/"+id;
        var page=request(path+"/next",null,200);
        assertTrue(page.get("proctored").asBoolean());
        request(path+"/events",Map.of("type","CAMERA_OFF","length",0),200);
        request(path+"/events",Map.of("type","MIC_MUTED","length",0),200);
        request(path+"/answers",Map.of("questionId",page.at("/question/id").asLong(),"option",0),200);
        request(path+"/terminate",Map.of("reason","INVALID"),400);
        var ended=request(path+"/terminate",Map.of("reason","FULLSCREEN_EXIT"),200);
        assertEquals("TERMINATED",ended.get("status").asString());
        assertTrue(request("abilities",null,200).isEmpty());
        var report=request(path+"/report",null,200);
        assertTrue(report.at("/session/proctored").asBoolean());
        assertEquals("TERMINATED",report.at("/session/status").asString());
        assertEquals("FULLSCREEN_EXIT",report.at("/session/termination_reason").asString());
        assertEquals(1,report.get("answers").size());
    }
}
