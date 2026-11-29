# Student 3 — Performance Test Results

Current verified results and thresholds are maintained in [`../performance.md`](../performance.md). Four 60-second runs used `performance/student-3/reservation-load-test.js`, with 1 VU twice and 5 VUs twice against `/api/reservations/availability`.

Raw summaries and console logs:

| Run | Summary | Console output |
|---|---|---|
| 1 VU, run 1 | `../evidence/performance/member3-single-1-summary.json` | `../evidence/performance/member3-single-1-console.txt` |
| 1 VU, run 2 | `../evidence/performance/member3-single-2-summary.json` | `../evidence/performance/member3-single-2-console.txt` |
| 5 VU, run 1 | `../evidence/performance/member3-concurrent-1-summary.json` | `../evidence/performance/member3-concurrent-1-console.txt` |
| 5 VU, run 2 | `../evidence/performance/member3-concurrent-2-summary.json` | `../evidence/performance/member3-concurrent-2-console.txt` |

Earlier `baseline-*` values in historical group materials are not used as current measurements; their referenced filenames were absent from this branch. See the report for exact workload, measured values and limitations.
