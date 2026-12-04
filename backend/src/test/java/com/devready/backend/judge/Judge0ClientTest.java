package com.devready.backend.judge;

import com.sun.net.httpserver.HttpServer;
import com.devready.backend.common.ApiException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;
import static org.junit.jupiter.api.Assertions.*;

class Judge0ClientTest {
    @Test void submitsAndPollsThroughPendingStatus() throws Exception {
        var json=new ObjectMapper();
        var server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        var polls=new AtomicInteger();
        server.createContext("/submissions",exchange->{
            String response;
            if(exchange.getRequestMethod().equals("POST")) {
                var body=json.readTree(exchange.getRequestBody());
                response=body.get("expected_output").asString().equals("42")?"{\"token\":\"abc-123\"}":"{}";
            } else {
                var details = exchange.getRequestURI().getQuery().contains("stdout");
                response = polls.incrementAndGet()==1 ? "{\"status\":{\"id\":2}}" :
                        details ? "{\"status\":{\"id\":4,\"description\":\"Wrong Answer\"},\"stdout\":\"aGVsbG8K\"}" :
                        "{\"status\":{\"id\":3,\"description\":\"Accepted\"}}";
            }
            byte[] bytes=response.getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(200,bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        });
        server.start();
        try {
            var judge=new Judge0Client(json,"http://127.0.0.1:"+server.getAddress().getPort(),"",62,71,54);
            var cases=List.of(new Judge0Client.Case("","42"));
            assertEquals(1,judge.evaluate("python","print(42)",cases,false).passed());
            assertEquals(2,polls.get());
            var samples = judge.evaluate("python","print('hello')",cases,true);
            assertEquals(0,samples.passed());
            assertEquals("hello\n",samples.samples().getFirst().stdout());
            assertEquals("",samples.samples().getFirst().stderr());
            assertTrue(judge.evaluate("python","print(42)",cases,false).samples().isEmpty());
            assertThrows(ApiException.class,()->judge.evaluate("unknown","src",cases,false));
        } finally {server.stop(0);}
    }
}
