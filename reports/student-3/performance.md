# Student 3 Performance Evaluation

## Current verified runs (2026-11-29)

Four 60-second k6 runs exercised the read-only reservation availability endpoint on the same local application build and seeded PostgreSQL database. Each run used the same seeded location and future date. One virtual user was used for two runs and five virtual users for two runs. Requests were paced at 5 seconds for 1 VU and 10 seconds for 5 VUs to keep the workload below the shared API rate limit.

| Run | VUs | Duration | Requests | Avg ms | Median ms | p95 ms | Requests/s | Failed |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Single 1 | 1 | 60 s | 13 | 37.86 | 22.11 | 139.68 | 0.215 | 0% |
| Single 2 | 1 | 60 s | 13 | 34.94 | 15.27 | 132.42 | 0.215 | 0% |
| Concurrent 1 | 5 | 60 s | 31 | 58.78 | 21.63 | 266.21 | 0.512 | 0% |
| Concurrent 2 | 5 | 60 s | 31 | 32.38 | 17.42 | 75.38 | 0.512 | 0% |

Acceptance thresholds in `performance/student-3/reservation-load-test.js` are p95 below 800 ms and unexpected HTTP failure rate below 1%. All four runs met both thresholds. The small, deliberately paced sample is a local development baseline, not a capacity or production-readiness test. The 5-VU p95 varies between runs; no claim of statistical significance is made.

Raw k6 summaries and terminal output are `evidence/performance/member3-*-summary.json` and matching `*-console.txt`. The original performance artifacts are retained with their original dates; those historical reports used different endpoints/workloads and are not substituted for these current results.

Reproduce from the repository root with Docker and a seeded local API at port 3000:

```powershell
$env:BASE_URL='http://host.docker.internal:3000'
$env:VUS='1' # repeat with 5
$env:DURATION='60s'
docker run --rm --add-host=host.docker.internal:host-gateway -v "${PWD}:/workspace" -w /workspace grafana/k6 run -e BASE_URL=$env:BASE_URL -e VUS=$env:VUS -e DURATION=$env:DURATION performance/student-3/reservation-load-test.js
```
