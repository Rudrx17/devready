package com.devready.backend.judge;

import com.devready.backend.common.ApiException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Base64;
import java.net.http.*;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Component
public class Judge0Client {
    public record Case(String stdin, String expected) {}
    public record SampleOutput(String verdict, String stdout, String stderr, String compilerOutput) {}
    public record Result(int passed, int total, int status, String description, List<SampleOutput> samples) {
        public Result(int passed, int total, int status, String description) {
            this(passed, total, status, description, List.of());
        }
    }
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();
    private final ObjectMapper json;
    private final String base, token;
    private final Map<String,Integer> languages;
    @Value("${JUDGE0_RAPIDAPI_KEY:}") private String rapidKey="";
    @Value("${JUDGE0_RAPIDAPI_HOST:}") private String rapidHost="";
    public Judge0Client(ObjectMapper json, @Value("${JUDGE0_URL:}") String base,
            @Value("${JUDGE0_AUTH_TOKEN:}") String token, @Value("${JUDGE0_JAVA_ID:62}") int java,
            @Value("${JUDGE0_PYTHON_ID:71}") int python, @Value("${JUDGE0_CPP_ID:54}") int cpp) {
        this.json=json;
        this.base=base.replaceAll("/+$", "");
        this.token=token;
        languages=Map.of("java", java, "python", python, "cpp", cpp);
    }
    public Result evaluate(String language, String source, List<Case> cases, boolean sampleRun) {
        if (language == null || !languages.containsKey(language) || source == null || source.isBlank() || source.length()>64000)
            throw new ApiException(HttpStatus.BAD_REQUEST,"Choose a supported language and supply 1 to 64000 characters of code.");
        if (base.isBlank() || cases.isEmpty()) throw unavailable();
        var outputs = new ArrayList<SampleOutput>();
        String fields = sampleRun ? "?base64_encoded=true&fields=status,stdout,stderr,compile_output" : "?fields=status";
        int passed=0, firstFailure=3;
        String description="Accepted";
        try {
            for (Case test : cases) {
                var payload=Map.of("language_id",languages.get(language),"source_code",source,
                        "stdin",test.stdin(),"expected_output",test.expected(),"cpu_time_limit",2);
                var id=exchange("/submissions",json.writeValueAsString(payload)).path("token").asString("");
                if (!id.matches("[a-zA-Z0-9-]{1,100}")) throw unavailable();
                long until=System.nanoTime()+Duration.ofSeconds(20).toNanos();
                JsonNode submission, status;
                do {
                    submission=exchange("/submissions/"+id+fields,null);
                    status=submission.path("status");
                    if (status.path("id").asInt()>2) break;
                    Thread.sleep(250);
                } while (System.nanoTime()<until);
                int code=status.path("id").asInt();
                if (code<3 || code>12) throw unavailable();
                if (sampleRun) {
                    outputs.add(new SampleOutput(status.path("description").asString("Unknown"),
                            output(submission, "stdout"), output(submission, "stderr"), output(submission, "compile_output")));
                }
                if (code==3) passed++;
                else if (firstFailure==3) {
                    firstFailure=code;
                    description=status.path("description").asString("Failed");
                }
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw unavailable();
        } catch (Exception e) { throw unavailable(); }
        return new Result(passed,cases.size(),firstFailure,description,List.copyOf(outputs));
    }
    public SampleOutput runCustom(String language, String source, String stdin) {
        if (language == null || !languages.containsKey(language) || source == null || source.isBlank() || source.length()>64000)
            throw new ApiException(HttpStatus.BAD_REQUEST,"Choose a supported language and supply 1 to 64000 characters of code.");
        String input = stdin == null ? "" : stdin;
        if (input.length() > 16000)
            throw new ApiException(HttpStatus.BAD_REQUEST,"Custom input must be 16000 characters or fewer.");
        if (base.isBlank()) throw unavailable();
        try {
            var payload=Map.of("language_id",languages.get(language),"source_code",source,
                    "stdin",input,"cpu_time_limit",2);
            var id=exchange("/submissions",json.writeValueAsString(payload)).path("token").asString("");
            if (!id.matches("[a-zA-Z0-9-]{1,100}")) throw unavailable();
            long until=System.nanoTime()+Duration.ofSeconds(20).toNanos();
            JsonNode submission, status;
            do {
                submission=exchange("/submissions/"+id+"?base64_encoded=true&fields=status,stdout,stderr,compile_output",null);
                status=submission.path("status");
                if (status.path("id").asInt()>2) break;
                Thread.sleep(250);
            } while (System.nanoTime()<until);
            int code=status.path("id").asInt();
            if (code<3 || code>12) throw unavailable();
            return new SampleOutput(status.path("description").asString("Unknown"),
                    output(submission, "stdout"), output(submission, "stderr"), output(submission, "compile_output"));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw unavailable();
        } catch (Exception e) { throw unavailable(); }
    }
    private static String output(JsonNode submission, String field) {
        var value = submission.path(field);
        if (!value.isString()) return "";
        var bytes = Base64.getMimeDecoder().decode(value.asString());
        int limit = 8192;
        String text = new String(bytes, 0, Math.min(bytes.length, limit), StandardCharsets.UTF_8);
        return bytes.length > limit ? text + "\n[Output truncated]" : text;
    }

    private JsonNode exchange(String path,String body) throws Exception {
        var req=HttpRequest.newBuilder(URI.create(base+path)).timeout(Duration.ofSeconds(8));
        if (!rapidKey.isBlank() && !rapidHost.isBlank()) req.header("X-RapidAPI-Key",rapidKey).header("X-RapidAPI-Host",rapidHost);
        if (!token.isBlank()) req.header("X-Auth-Token",token);
        if (body!=null) req.header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofString(body));
        var res=http.send(req.build(),HttpResponse.BodyHandlers.ofString());
        if (res.statusCode()/100!=2) throw unavailable();
        return json.readTree(res.body());
    }
    private ApiException unavailable() {
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE,"Judge0 unavailable. Your answer has not been scored.");
    }
}
