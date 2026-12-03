package com.devready.backend.profile;

import com.devready.backend.common.ApiException;
import java.net.*;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import static org.springframework.http.HttpStatus.*;

@Service
@Transactional
public class ProfileService {
    private final JdbcTemplate db;
    private final ObjectMapper json;
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();
    private final String client,secret,redirect,frontend;
    @Value("${LEETCODE_ENABLED:false}") private boolean leetcodeEnabled;
    @Value("${LEETCODE_GRAPHQL_URL:}") private String leetcodeUrl;
    public ProfileService(JdbcTemplate db,ObjectMapper json,@Value("${GITHUB_CLIENT_ID:}") String client,
          @Value("${GITHUB_CLIENT_SECRET:}") String secret,@Value("${GITHUB_CALLBACK:http://localhost:8080/api/profiles/github/callback}") String redirect,
          @Value("${FRONTEND_URL:http://localhost:5173}") String frontend) {
        this.db=db;this.json=json;this.client=client;this.secret=secret;this.redirect=redirect;this.frontend=frontend;
    }
    public Object summary(long user) {
        return db.queryForList("""
                SELECT a.provider,a.handle,p.fetched_at,p.payload->>'publicRepos' AS repos,p.payload->>'rating' AS rating,p.payload->>'solved' AS solved,p.payload->>'languages' AS languages,p.payload->>'recentEvents' AS recent_events
                FROM external_accounts a LEFT JOIN LATERAL (SELECT * FROM profile_snapshots
                WHERE external_account_id=a.id AND status='OK' ORDER BY id DESC LIMIT 1) p ON true
                WHERE a.user_id=? ORDER BY a.provider
                """,user);
    }
    public void self(long user,String level) {
        double seed=switch(level==null?"":level) {
            case "Beginner"->1.3; case "Intermediate"->2.0; case "Advanced"->2.6;
            default->throw new ApiException(BAD_REQUEST,"Choose a listed experience level.");
        };
        save(user,"SELF",level,Map.of("seed",seed));
    }
    public void remove(long user,String provider) {
        db.update("DELETE FROM external_accounts WHERE user_id=? AND provider=?",user,provider);
        if ("CODEFORCES".equals(provider)) db.update("UPDATE ability_estimates SET external_prior=NULL WHERE user_id=?",user);
    }
    private static String enc(String s) { return URLEncoder.encode(s,StandardCharsets.UTF_8); }
    public String authorize(long user) {
        if(client.isBlank() || secret.isBlank()) throw new ApiException(SERVICE_UNAVAILABLE,"GitHub OAuth credentials are not configured.");
        var state=UUID.randomUUID();
        db.update("DELETE FROM github_authorizations WHERE expires_at<now()");
        db.update("INSERT INTO github_authorizations VALUES(?,?,now()+interval '10 minutes')",state,user);
        return "https://github.com/login/oauth/authorize?client_id="+enc(client)+"&redirect_uri="+enc(redirect)+"&state="+state;
    }
    public String callback(String state,String code) {
        var users=db.queryForList("DELETE FROM github_authorizations WHERE state::text=? AND expires_at>now() RETURNING user_id",Long.class,state);
        if(users.isEmpty()) throw new ApiException(BAD_REQUEST,"GitHub authorization expired.");
        var access=exchange("https://github.com/login/oauth/access_token","client_id="+enc(client)+"&client_secret="+enc(secret)
                +"&code="+enc(code)+"&redirect_uri="+enc(redirect),"").path("access_token").asString("");
        if(access.isBlank()) throw new ApiException(BAD_GATEWAY,"GitHub authorization failed.");
        var profile=exchange("https://api.github.com/user",null,access);
        String login=profile.path("login").asString();
        var languages=new TreeMap<String,Integer>();
        for(var repo:exchange("https://api.github.com/users/"+enc(login)+"/repos?per_page=100&sort=updated",null,access)) {
            var language=repo.path("language").asString("");
            if(!language.isBlank() && !language.equals("null")) languages.merge(language,1,Integer::sum);
        }
        var events=exchange("https://api.github.com/users/"+enc(login)+"/events/public?per_page=30",null,access);
        save(users.getFirst(),"GITHUB",login,Map.of("publicRepos",profile.path("public_repos").asInt(),"languages",languages,"recentEvents",events.size()));
        return frontend+"/profile";
    }
    @Transactional(noRollbackFor=ApiException.class)
    public void leetcode(long user,String handle) {
        if(!leetcodeEnabled || leetcodeUrl.isBlank()) throw new ApiException(SERVICE_UNAVAILABLE,"LeetCode sync is disabled.");
        if(handle==null || !handle.matches("[A-Za-z0-9_-]{1,50}")) throw new ApiException(BAD_REQUEST,"Invalid handle.");
        int reserved=db.update("""
                INSERT INTO profile_sync_limits(user_id,provider,requested_at) VALUES(?,'LEETCODE',now())
                ON CONFLICT(user_id,provider) DO UPDATE SET requested_at=now()
                WHERE profile_sync_limits.requested_at<=now()-interval '24 hours'
                """,user);
        if(reserved==0) throw new ApiException(TOO_MANY_REQUESTS,"A sync was already requested in the past 24 hours.");
        try {
            String query="query($name:String!){matchedUser(username:$name){submitStatsGlobal{acSubmissionNum{difficulty count}}}}";
            var body=json.writeValueAsString(Map.of("query",query,"variables",Map.of("name",handle)));
            var req=HttpRequest.newBuilder(URI.create(leetcodeUrl)).timeout(Duration.ofSeconds(8))
                    .header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofString(body)).build();
            var res=http.send(req,HttpResponse.BodyHandlers.ofString());
            if(res.statusCode()!=200) throw new IllegalStateException();
            var counts=json.readTree(res.body()).at("/data/matchedUser/submitStatsGlobal/acSubmissionNum");
            int total=-1,hard=0;
            for(var row:counts) {
                String difficulty=row.path("difficulty").asString("");
                if(difficulty.equals("All")) total=row.path("count").asInt(-1);
                if(difficulty.equals("Hard")) hard=row.path("count").asInt();
            }
            if(total<0 || hard<0 || hard>total) throw new IllegalStateException();
            double seed=total<20?1.3:total<100?1.8:total<250?2.2:hard>.15*total?2.7:2.4;
            save(user,"LEETCODE",handle,Map.of("seed",seed,"solved",total));
        } catch(Exception e) {
            if(e instanceof InterruptedException) Thread.currentThread().interrupt();
            throw new ApiException(BAD_GATEWAY,"LeetCode sync failed. Your previous snapshot is preserved.");
        }
    }
    public void codeforces(long user,String handle) {
        if(handle==null || !handle.matches("[A-Za-z0-9_.-]{1,24}")) throw new ApiException(BAD_REQUEST,"Invalid handle.");
        var response=exchange("https://codeforces.com/api/user.info?handles="+enc(handle),null,"");
        if(!response.path("status").asString("").equals("OK") || response.path("result").size()!=1)
            throw new ApiException(BAD_REQUEST,"Codeforces handle unavailable.");
        var info=response.path("result").get(0);
        int rating=info.path("rating").asInt(0);
        var stats=new HashMap<String,Object>();
        stats.put("rating",rating);
        if(rating>0) stats.put("seed",rating<1000?1.3:rating<1400?1.8:rating<1800?2.3:2.8);
        // Count unique accepted problems within the latest 500 submissions.
        try { Thread.sleep(2100); } catch(InterruptedException e) {
            Thread.currentThread().interrupt();throw new ApiException(SERVICE_UNAVAILABLE,"Sync interrupted.");
        }
        var submissions=exchange("https://codeforces.com/api/user.status?from=1&count=500&handle="+enc(handle),null,"");
        if(!"OK".equals(submissions.path("status").asString(""))) throw new ApiException(BAD_GATEWAY,"Submission history unavailable.");
        var tags=Map.of("dp","Dynamic Programming","sortings","Sorting and Searching","binary search","Sorting and Searching",
                "hashing","Hashing","strings","Strings","trees","Trees","math","Math");
        var counts=new HashMap<String,Integer>();
        var seen=new HashSet<String>();
        for(var entry:submissions.path("result")) {
            if(!"OK".equals(entry.path("verdict").asString(""))) continue;
            var problem=entry.path("problem");
            if(!seen.add(problem.path("contestId").asString("")+"/"+problem.path("index").asString(""))) continue;
            var matched=new HashSet<String>();
            for(var tag:problem.path("tags")) if(tags.containsKey(tag.asString())) matched.add(tags.get(tag.asString()));
            matched.forEach(t->counts.merge(t,1,Integer::sum));
        }
        stats.put("topicCounts",counts);
        save(user,"CODEFORCES",handle,stats);
    }
    private JsonNode exchange(String url,String form,String bearer) {
        try {
            var req=HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(8)).header("Accept","application/json");
            if(!bearer.isEmpty()) req.header("Authorization","Bearer "+bearer);
            if(form!=null) req.header("Content-Type","application/x-www-form-urlencoded").POST(HttpRequest.BodyPublishers.ofString(form));
            var response=http.send(req.build(),HttpResponse.BodyHandlers.ofString());
            if(response.statusCode()/100!=2) throw new IllegalStateException();
            return json.readTree(response.body());
        } catch(Exception e) {
            if(e instanceof InterruptedException) Thread.currentThread().interrupt();
            throw new ApiException(BAD_GATEWAY,"Profile provider is unavailable. You can still start a round.");
        }
    }
    private void save(long user,String provider,String handle,Map<String,Object> payload) {
        long account=db.queryForObject("""
                INSERT INTO external_accounts(user_id,provider,handle) VALUES(?,?,?)
                ON CONFLICT(user_id,provider) DO UPDATE SET handle=excluded.handle RETURNING id
                """,Long.class,user,provider,handle);
        db.update("INSERT INTO profile_snapshots(external_account_id,status,payload) VALUES(?,'OK',?::jsonb)",account,json.writeValueAsString(payload));
    }
}
