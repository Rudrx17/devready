package com.devready.backend.assessment;

public final class DifficultyEngine {
    private DifficultyEngine() {}
    static int burst(boolean coding) { return coding ? 3 : 6; }
    static int band(boolean coding, int answered, double level) {
        if (answered >= burst(coding)) return (int)Math.round(level);
        return 1 + (coding ? answered : answered / 2);
    }
    static double estimate(int correctWeight, int weight) { return 1 + 2.0 * correctWeight / weight; }
    static double next(double level, int n, double signal) {
        return Math.clamp(level + Math.max(.1, .5 / Math.sqrt(n)) * signal, 1, 3);
    }
}
