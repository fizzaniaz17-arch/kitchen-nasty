# Student 3 Final Contribution Report

**Student:** Hamza Ahmad — 24i-3104
**Reconciliation date:** 2026-11-29

## Completed individual work

- Completed and traced customer reservation (UC-S3-01) and staff reservation management (UC-S3-02) success, alternative, and exception flows in [`use-cases.md`](use-cases.md). The matrix distinguishes API/database-backed checks from mocked UI checks and identifies when state must remain unchanged.
- Corrected flow assertions and added a real database-backed customer reservation path that first proves the past-date business-rule rejection, corrects the date, creates one record, and verifies staff status management against the same record.
- Added/strengthened two usability tasks. The customer task has keyboard-only Tab navigation, form completion, Enter submission, and a confirmation check. The staff task confirms a synthetic pending reservation in a mocked browser flow and verifies the PATCH intent and displayed state.
- Final scoped Playwright run: **23 passed, 0 failed**. Log: `evidence/tests/member3-final-playwright-2026-11-29.txt`. The automated scans cover the customer reservation form and staff reservation list/detail. Screenshots are under `screenshots/`.
- Verified customer reservation accessibility before/after evidence: Lighthouse accessibility 0.88→1.00, best practices 0.74 unchanged, SEO 0.82 unchanged; axe violations 2→0. The two tool reports describe the same missing label association root cause. Admin screens have post-fix reports only; no historical admin baseline was found, so no improvement claim is made. See [`accessibility.md`](accessibility.md).
- Proxied customer and staff workflows through local OWASP ZAP 2.17.0 in passive mode. The captured session had **62 raw alert instances across 9 groups**, with no high findings; it recorded 8 customer requests and **5 staff workflow requests**. No active scan or production target was used. Details and limitations: [`security.md`](security.md).
- Reverified role decisions: unauthenticated list 401; staff list 200; customer staff-list 403; customer update and delete 403 with staff read-back showing unchanged data; customer own-reservations 200. Latest evidence: `evidence/tests/member3-security-rbac-2026-11-29.txt` (5/5).
- Reconciled dependency findings: current full tree has 23 findings (0 critical, 1 high, 22 moderate); combined production dependencies 21 (0 critical, 1 high, 20 moderate); server production workspace 0. The high `image-size` finding covers two parser-loop advisories in the Metro build chain. The CI audit bypass has now been replaced by a fail-closed high/critical gate; because no safe compatible fix was established, that check will fail until an approved narrow exception or compatible upstream fix exists.
- Ran four same-build, same-machine, same-seeded-data 60-second k6 runs on reservation availability: 1 VU twice and 5 VUs twice. p95 ranged 75.38–266.21 ms against <800 ms; failed requests were 0% against <1%. The deliberately paced 13/31 request samples are a local baseline, not a capacity test. Raw summaries and logs are indexed in [`evidence-index.md`](evidence-index.md).
- Fixed error disclosure so unhandled 500 responses are generic in every environment while server logs retain the diagnostic. The regression suite passed 5/5. Reran the disposable PostgreSQL outage/retry scenario: generic 500 with no Prisma/path details, zero partial rows, successful 201 retry, and exactly one row after an idempotent repeat. Runner and evidence: [`recovery.md`](recovery.md).

## Personal declaration (self-reported by Hamza)

- Retrospective effort: **5–6 hours per day for 5 days, approximately 25–30 hours**.
- AI tools: **GitHub Copilot and ChatGPT**, used as assistants. Hamza reports reviewing the output and discussing problems with the AI.
- Prompt/conversation history: **retained in the AI tools**.
- Local-only submission files: Hamza reports that everything is pushed to GitHub and no reports or submission files remain only on his local computer. The repository was independently inspected for the individual evidence in this PR. The final group PDF and repository ZIP belong to Member 2 and were not generated or modified here.

## Limitations and coordination items

- Lighthouse reservation-form raw reports are historical captures from 2026-11-21, preserved with their original dates; current Playwright axe scans passed on 2026-11-29.
- ZAP used local Vite development servers, not production Nginx. The incomplete CSP alert needs a resource-aware deployment policy review. Passive scanning does not prove exploitability.
- k6's low request count and pacing limit statistical confidence and load intensity.
- Full dependency audit findings remain, including one high and 22 moderate advisories. Compatibility review is needed before major dependency upgrades.
- The tag-triggered deployment workflow was not changed and remains for Member 1's follow-up. The fail-closed security-audit change and pending exception proposal are in this team-coordinated PR.
- The definitive scoped Student 3 run is **23/23**. General hosted E2E results vary by commit: PR #44 passed **166/166** (2026-11-28); the later PR #45 run passed **165/165** (2026-11-29). These counts cover the complete project E2E suite, not just Student 3. Earlier run 45794682485 passed 142/142 and is retained as historical evidence for that commit.

## Evidence and reproduction

See [`evidence-index.md`](evidence-index.md) for raw artifact locations, exact scripts, and reproduction commands. The final PR contains this report, evidence, and Member 3-owned test/documentation updates; it does not modify the final group PDF/ZIP.
