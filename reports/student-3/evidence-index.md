# Student 3 evidence index (reconciled 2026-11-29)

This index points to the member-owned specification, executable checks, and raw evidence. The latest scoped Playwright run passed 23/23 tests; its log is `evidence/tests/member3-final-playwright-2026-11-29.txt`.

| Area | Summary / reproduction | Primary raw evidence |
|---|---|---|
| Use cases and traceability | `use-cases.md`; `npx playwright test --project=student-3` | `evidence/tests/member3-final-playwright-2026-11-29.txt`; test sources in `../../e2e/student-3/` |
| Customer and staff real DB workflow | Rejected past-date attempt, corrected reservation, persistence read-back, staff status update | Same full-suite log; screenshots under `screenshots/` |
| Mocked alternatives and error flows | Explicitly labeled in traceability; no mock is presented as DB persistence | Full-suite log; `member3-mocked-flows-2026-11-29.txt` |
| Usability / keyboard | Customer completes keyboard-only task; staff confirms a mocked pending reservation | `../../e2e/student-3/usability-keyboard.spec.ts`; full-suite log; `screenshots/customer-keyboard-reservation-confirmed.png` |
| Accessibility | Customer reservation before/after Lighthouse and axe; current Playwright scans cover customer, staff list and detail | `accessibility.md`; raw Lighthouse in `lighthouse/`; axe JSON in `accessibility/`; full-suite log |
| Passive ZAP | ZAP 2.17.0, passive only, customer and staff browser traffic through local proxy; no production targets | `security/zap-passive.json`; sanitized `evidence/security/zap-workflows-raw.json`; `evidence/tests/member3-zap-workflows-2026-11-29.txt` |
| Authorization | Unauthenticated 401, staff allow 200, customer deny 403 on staff list and mutations, own-reservations allow 200 | `evidence/tests/member3-rbac-2026-11-29.txt`; `../../e2e/student-3/security-rbac.spec.ts` |
| Dependency audit | Findings and conditional risks summarized in `security.md` and `security/dependency-audit.md` | `security/npm-audit-final.json`, production audit JSONs, `evidence/tests/npm-audit-production-rerun.json` |
| Performance | Four comparable 60-second runs; 1 and 5 VUs; p95 <800 ms and errors <1% | `performance.md`; matching `evidence/performance/member3-*-summary.json` and `*-console.txt`; script `../../performance/student-3/reservation-load-test.js` |
| Automated outage/retry recovery | Disposable PostgreSQL; controlled 500 during outage; retry and repeated idempotent request leave exactly one reservation | `recovery.md`; `recovery-evidence/automated-recovery-1795945722035-19432.jsonl`; runner `../../tests/student-3/recovery/recovery.mjs` |
| General prior project evidence | Historical tests and scans retain their original outputs and dates | `evidence/tests/`, `evidence/accessibility/`, `recovery-evidence/`; consult each report's date and workload |

## Limits and handoff

- Lighthouse's verified reservation-form comparison is dated 2026-11-21 (accessibility 0.88 to 1.00; best practices 0.74 unchanged; SEO 0.82 unchanged; axe violations 2 to 0). Admin Lighthouse before-fix reports were not found; no admin improvement is claimed.
- ZAP observed local Vite development traffic. Its medium CSP alerts require review against a production resource policy; passive scan is not proof of exploitability or production security.
- Full dependency audit retains one high and 22 moderate findings; the high `image-size` advisory is in the Expo/Metro development/build dependency chain. Shared audit bypass and deployment workflow remain for the subsequent coordinated team task.
- Performance uses a small, paced local sample, not a capacity test.
- Personal effort and AI-use confirmations are self-reported in `final-contribution.md`. The reporter says no report/submission file remains local-only; this describes the requested individual evidence files, not Member 2's separately owned final PDF/ZIP.
