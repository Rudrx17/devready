package com.devready.backend.assessment;

record ProcessSignal(int runs, int errors, int elapsed, int seconds) {
    double efficiency() { return runs >= 6 || errors >= 3 || elapsed >= 850L * seconds ? .5 : 1; }
    double signal(int passed, int total) {
        if (passed == total) return efficiency();
        return 2 * passed >= total ? 0 : -1;
    }
}
