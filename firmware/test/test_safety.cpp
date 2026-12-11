// Native test: runs every shared vector against the C++ safety table. Build and run: make -C firmware test
#include <cstdio>
#include <cstring>
#include "../lib/safety/vectors_generated.h"

int main() {
  int fail = 0, n = 0;
  for (const auto& v : DECIDE_VECS) {
    n++;
    Decision d = safetyDecide(v.s, v.r);
    bool ok = d.allow == v.allow && (v.allow || std::strcmp(d.reason, v.reason) == 0);
    if (!ok) { fail++; std::printf("FAIL %s: allow=%d reason=%s (want %d %s)\n", v.id, d.allow, d.reason, v.allow, v.reason); }
  }
  for (const auto& v : EVENT_VECS) {
    n++;
    StopResult r = safetyOnEvent(v.s, v.e);
    bool ok = r.stop == v.stop && (!v.stop || (std::strcmp(r.reason, v.reason) == 0 && r.within_ms == v.within_ms));
    if (!ok) { fail++; std::printf("FAIL %s: stop=%d reason=%s within=%d\n", v.id, r.stop, r.reason, r.within_ms); }
  }
  std::printf("%d vectors, %d failed\n", n, fail);
  return fail ? 1 : 0;
}
