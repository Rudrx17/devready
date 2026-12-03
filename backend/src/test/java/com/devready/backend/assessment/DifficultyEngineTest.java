package com.devready.backend.assessment;

import java.util.Random;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class DifficultyEngineTest {
    @Test void processSignals() {
        assertEquals(.5,new ProcessSignal(6,0,0,600).signal(5,5));
        assertEquals(1,new ProcessSignal(1,0,1000,600).signal(5,5));
        assertEquals(0,new ProcessSignal(0,0,0,600).signal(3,5));
        assertEquals(-1,new ProcessSignal(0,0,0,600).signal(2,5));
    }
    @Test void simulatedIntermediateAbilityConverges() {
        var random=new Random(42);
        double error=0;
        for(int run=0;run<1000;run++) {
            int weight=0,correctWeight=0;
            for(int i=0;i<6;i++) {
                int band=DifficultyEngine.band(false,i,2);
                weight+=band;
                if(correct(random,band)) correctWeight+=band;
            }
            double level=Math.clamp(DifficultyEngine.estimate(correctWeight,weight),1.2,2.8);
            for(int i=1;i<=14;i++) level=DifficultyEngine.next(level,i,correct(random,(int)Math.round(level))?1:-1);
            error+=Math.abs(level-2);
        }
        assertTrue(error/1000<.45,"Mean absolute error: "+error/1000);
    }
    private boolean correct(Random random,int band) { return random.nextDouble()<1/(1+Math.exp((band-2)*2)); }
}
