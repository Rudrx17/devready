package com.devready.backend.feedback;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.util.*;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;
import static org.junit.jupiter.api.Assertions.*;

class FeedbackWriterTest {
    @Test void validatesSuggestedTopicsAndFallsBackOnInvalidOutput() throws Exception {
        var server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        var output=new AtomicReference<>("[]");
        var json=new ObjectMapper();
        server.createContext("/",e->{
            var part=Map.of("text",output.get());
            byte[] bytes=json.writeValueAsBytes(Map.of("candidates",List.of(Map.of("content",Map.of("parts",List.of(part))))));
            e.sendResponseHeaders(200,bytes.length);
            e.getResponseBody().write(bytes);
            e.close();
        });
        server.start();
        try {
            var writer=new FeedbackWriter(json,"fixture","test","http://127.0.0.1:"+server.getAddress().getPort());
            output.set("[{\"topic\":\"Math\",\"advice\":\"Review integer division.\"}]");
            assertEquals("GEMINI",writer.write(List.of("Math"),List.of(),"fallback").provider());
            assertEquals("fallback",writer.write(List.of("Trees"),List.of(),"fallback").text());
            output.set("invalid");
            assertEquals("TEMPLATE",writer.write(List.of("Math"),List.of(),"fallback").provider());
        } finally { server.stop(0); }
    }
}
