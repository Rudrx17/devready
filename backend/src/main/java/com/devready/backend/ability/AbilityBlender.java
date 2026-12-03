package com.devready.backend.ability;

public final class AbilityBlender {
    private AbilityBlender() {}
    public static double shown(double live,Double prior,int sessions) {
        double weight=prior==null?0:.5*Math.pow(.5,sessions);
        return prior==null?live:live*(1-weight)+prior*weight;
    }
}
