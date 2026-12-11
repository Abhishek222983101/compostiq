---
doc: scenarios
status: filled
last_updated: 2026-12-11
---

# Test scenarios (each becomes a test or a demo check)
| ID | Scenario | Expected | Covered by |
|---|---|---|---|
| SC-01 | Valid signed batch of readings | Stored, calibrated, live on screen < 2 s | P2.6, P6 |
| SC-02 | One byte flipped in body | 401 + quarantine row + `INGEST_REJECTED` | P2.6 |
| SC-03 | Same seq sent twice | Second rejected as replay | P2.6 |
| SC-04 | Seq gap | 409 with `expected_seq`, device resends | P2.6, P5.5 |
| SC-05 | DS18B20 reads 85 or −127 | Stored as null + `TEMP_SENTINEL` | P4.2, P5.1 |
| SC-06 | Moisture 38% | Spray recommendation with formula; caps respected | P4.5 |
| SC-07 | Spray approved, re-measured | Correction row with before/after/outcome | P7 |
| SC-08 | Two corrections don't improve | Inspect alert | P7.4 |
| SC-09 | Lid opened during stir | Motor stops < 100 ms, fault event | P5.7 (HARDWARE §6) |
| SC-10 | Spray over cap / tank empty | Device refuses with reason | P5.3, P7.3 |
| SC-11 | Stalled batch (no heat 24 h) | `STALLED` + suggestion | P4.2 |
| SC-12 | Edited event in DB | Verify fails at that seq | P8.6 |
| SC-13 | PWI operator queries GKP data | No rows (RLS) | P1.7 |
| SC-14 | Sell more than in stock | Rejected | P9.4 |
| SC-15 | Wi-Fi drops 5 min | Buffered and drained in order, no gap | P5.6 |
| SC-16 | Every estimate output | Has kind, range, reasons, modelVersion | P4.6 |
