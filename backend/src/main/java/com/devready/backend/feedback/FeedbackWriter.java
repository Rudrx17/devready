package com.devready.backend.feedback;

import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
public class FeedbackWriter {
    public record Feedback(String text,String provider) {}
    public record Step(String topic,String advice) {}
    private final String key,model,base;
    private final ObjectMapper json;
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
    public FeedbackWriter(ObjectMapper json,@Value("${GEMINI_API_KEY:}") String key,@Value("${GEMINI_MODEL:}") String model,
            @Value("${devready.feedback.base-url:https://generativelanguage.googleapis.com/v1beta}") String base) {
        this.base=base;this.json=json;this.key=key;this.model=model;
    }
    public Feedback write(List<String> weak,List<String> observations,String fallback) {
        var template=new Feedback(fallback,"TEMPLATE");
        if(key.isBlank() || !model.matches("[A-Za-z0-9._-]+") || weak.isEmpty()) return template;
        try {
            String prompt="Return a JSON array of 1 to 5 objects with topic and advice strings. Use only the listed weak topics. "
                    +"Give specific practice steps. "+json.writeValueAsString(Map.of("topics",weak,"observations",observations));
            var payload=Map.of("contents",List.of(Map.of("parts",List.of(Map.of("text",prompt)))),
                    "generationConfig",Map.of("responseMimeType","application/json"));
            var req=HttpRequest.newBuilder(URI.create(base+"/models/"+model+":generateContent"))
                    .timeout(Duration.ofSeconds(6)).header("Content-Type","application/json").header("x-goog-api-key",key)
                    .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(payload))).build();
            var res=http.send(req,HttpResponse.BodyHandlers.ofString());
            if(res.statusCode()!=200) return template;
            var text=json.readTree(res.body()).at("/candidates/0/content/parts/0/text").asString("");
            var steps=json.readValue(text,Step[].class);
            if(steps==null || steps.length<1 || steps.length>5) return template;
            var lines=new ArrayList<String>();
            for(var step:steps) {
                if(step==null || !weak.contains(step.topic) || step.advice==null || step.advice.isBlank() || step.advice.length()>400) return template;
                lines.add(step.topic+" — "+step.advice);
            }
            return new Feedback(String.join(" ",lines),"GEMINI");
        } catch(Exception e) {
            if(e instanceof InterruptedException) Thread.currentThread().interrupt();
            return template;
        }
    }
}
