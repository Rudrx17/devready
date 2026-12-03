package com.devready.backend.assessment;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

final class ProcessAnalyzer {
    private ProcessAnalyzer() {}
    static List<String> observations(Map<String,Object> t) {
        var evidence=new ArrayList<String>();
        int runs=(int)t.get("runs"),errors=(int)t.get("errors"),solved=(int)t.get("solved");
        String topic=t.get("name")+" — ";
        if (runs>0 && runs>=5*Math.max(1,solved)) evidence.add(topic+runs+" runs for "+solved+" solves. Trace a sample before rerunning.");
        if (runs>0 && errors>=.3*runs) evidence.add(topic+errors+" of "+runs+" runs failed to compile. Check the first compiler error.");
        if ((int)t.get("tles")>0) evidence.add(topic+t.get("tles")+" sample runs exceeded the time limit. Review loop complexity.");
        if (2*(int)t.get("slow")>=(int)t.get("attempts")) evidence.add(topic+"First run came after half the question budget on "+t.get("slow")+" questions. Try a small input earlier.");
        return evidence;
    }
}
