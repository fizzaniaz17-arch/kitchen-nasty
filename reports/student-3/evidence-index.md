# Student 3 evidence index (reconciled 2026-11-29)

This index points to the member-owned specification, executable checks, and raw evidence. The latest scoped Playwright run passed 23/23 tests; its log is `evidence/tests/member3-final-playwright-2026-11-29.txt`.

| Area | Summary / reproduction | Primary raw evidence |
|---|---|---|
| Use cases and traceability | `use-cases.md`; `npx playwright test --project=student-3` | `evidence/tests/member3-final-playwright-2026-11-29.txt`; test sources in `../../e2e/student-3/` |
| Customer and staff real DB workflow | Rejected past-date attempt, corrected reservation, persistence read-back, staff status update | Same full-suite log; screenshots under `screenshots/` |
| Mocked alternatives and error flows | Explicitly labeled in traceability; no mock is presented as DB persistence | Full-suite log; `member3-mocked-flows-2026-11-29.txt` |
| Usability / keyboard | Customer completes keyboard-only task; staff confirms a mocked pending reservation | `../../e2e/student-3/usability-keyboard.spec.ts`; full-suite log; `screenshots/customer-keyboard-reservation-confirmed.png` |
| Accessibility | Customer reservation before/after Lighthouse and axe; current Playwright scans cover customer, staff list and detail | `accessibility.md`; raw Lighthouse in `lighthouse/`; axe JSON in `accessibility/`; full-suite log |
| Passive ZAP | ZAP 2.17.0, passive only, customer and staff browser traffic through local proxy; **62 raw alert instances / 9 distinct groups; 8 customer and 5 staff requests**; no production targets | `security/zap-passive.json`; sanitized `evidence/security/zap-workflows-raw.json`; `evidence/tests/member3-zap-workflows-2026-11-29.txt` |
| Authorization | Reverified: unauthenticated 401, staff allow 200, customer deny 403 on staff list and mutations, own-reservations allow 200 (5/5) | `evidence/tests/member3-security-rbac-2026-11-29.txt`; `../../e2e/student-3/security-rbac.spec.ts` |
| Dependency audit | Full audit retains every finding; the gate allows only the exact image-size exception proposed for repository-owner review and fails on expired/unmatched scope or other high/critical findings | `security/npm-audit-enforcement-2026-11-29.json`, `security/npm-audit-enforcement-2026-11-29.stderr.txt`, `evidence/tests/security-audit-gate-exception-2026-11-29.txt`, `evidence/tests/expo-install-compatibility-check-2026-11-29.txt`; proposal `../../docs/student-3/security-audit-exception-proposal.md` |
| Performance | Four comparable 60-second runs; 1 and 5 VUs; p95 <800 ms and errors <1% | `performance.md`; matching `evidence/performance/member3-*-summary.json` and `*-console.txt`; script `../../performance/student-3/reservation-load-test.js` |
| Automated outage/retry recovery and error-disclosure check | Disposable PostgreSQL; generic HTTP 500 while unavailable; no Prisma/path details returned; retry and idempotent repeat leave exactly one reservation | `recovery.md`; latest `recovery-evidence/automated-recovery-1795956281061-14320.jsonl`; regression test `evidence/tests/security-error-disclosure-regression.txt`; runner `../../tests/student-3/recovery/recovery.mjs` |
| General prior project evidence | Historical tests and scans retain their original outputs and dates | `evidence/tests/`, `evidence/accessibility/`, `recovery-evidence/`; consult each report's date and workload |

General hosted E2E chronology: PR #44 passed 166/166 on 2026-11-28; the later PR #45 run passed 165/165 on 2026-11-29. The focused Student 3 project passed 23/23 locally. Counts differ because these runs cover distinct commits and scopes.

## Limits and handoff

- Lighthouse's verified reservation-form comparison is dated 2026-11-21 (accessibility 0.88 to 1.00; best practices 0.74 unchanged; SEO 0.82 unchanged; axe violations 2 to 0). Admin Lighthouse before-fix reports were not found; no admin improvement is claimed.
- ZAP observed local Vite development traffic. Its medium CSP alerts require review against a production resource policy; passive scan is not proof of exploitability or production security.
- Full dependency audit retains one high package finding and 24 moderate findings after adding c8 for accurate Sonar coverage. Two high advisories affect `image-size@1.2.1` in the Expo/Metro development/build chain. The gate permits only those advisories for the exact locked path/version, pending repository-owner review through 2026-12-29; all other high/critical findings still fail. The deployment workflow remains for Member 1's follow-up.
- Performance uses a small, paced local sample, not a capacity test.
- Personal effort and AI-use confirmations are self-reported in `final-contribution.md`. The reporter says no report/submission file remains local-only; this describes the requested individual evidence files, not Member 2's separately owned final PDF/ZIP.
