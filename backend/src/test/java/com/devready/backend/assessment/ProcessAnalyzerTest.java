package com.devready.backend.assessment;

import java.util.Map;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import com.devready.backend.ability.AbilityBlender;

class ProcessAnalyzerTest {
    @Test void emptyRunsHaveNoProcessWarnings() {
        assertTrue(ProcessAnalyzer.observations(Map.of("runs",0,"errors",0,"solved",0,"attempts",2,"name","Arrays","slow",0,"tles",0)).isEmpty());
    }
    @Test void reportsMeasuredEvidence() {
        assertEquals(4,ProcessAnalyzer.observations(Map.of("runs",7,"errors",3,"solved",1,"attempts",2,"name","Arrays","slow",1,"tles",1)).size());
    }
    @Test void priorDecaysWithRepeatedSessions() {
        assertEquals(2,AbilityBlender.shown(2,null,1));
        assertEquals(2.25,AbilityBlender.shown(2,3.0,1));
        assertEquals(2.125,AbilityBlender.shown(2,3.0,2));
    }
}
