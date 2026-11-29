# Team Risk Register, 5x5 Matrix & Group Exit Criteria

**Module:** KitchenAsty Reservations  
**Date:** November 2026

---

## 1. Risk Register (8 Product Risks + 2 Project Risks + 2 Proposed Risks)

Likelihood (L) and Impact (I) scale: 1 (Lowest) to 5 (Highest).  
**Score = L × I:** Low (1–4), Medium (5–9), High (10–16), Critical (17–25).

| Risk ID | Category | L | I | Score / Level | Risk Description | Owner | Mitigation & Testing Technique | Linked Defect / Status |
|---|---|---:|---:|---|---|---|---|---|
| **R-P01** | Product | 4 | 5 | **20 Critical** | Double booking: System permits simultaneous overlapping bookings or unhandled create retries. | Member 2 | Concurrency integration tests; idempotent request handling. | [M2-D01 (#18)](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues/18), [M2-D03 (#20)](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues/20) (**OPEN residual risks**) |
| **R-P02** | Product | 4 | 4 | **16 High** | Invalid status transitions: Reservations skip lifecycle stages (e.g. `PENDING` -> `COMPLETED`). | Member 2 | State machine matrix verification; negative PATCH tests. | [M2-D04 (#21)](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues/21) (**CLOSED**) |
| **R-P03** | Product | 4 | 5 | **20 Critical** | Table mismatch: Assigning undersized, inactive, or tables from other locations. | Member 1 & 2 | Boundary and cross-entity table validation checks. | [M2-D02 (#19)](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues/19), [M2-D05 (#22)](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues/22) (**OPEN residual risks**); [M2-D06 (#23)](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues/23) (**CLOSED**) |
| **R-P04** | Product | 3 | 4 | **12 High** | Past bookings: Reservations accepted for elapsed calendar dates/times. | Member 1 | Date comparison guard prior to DB query. Verified in PR #8. | Resolved & Merged (PR #8) |
| **R-P05** | Product | 4 | 3 | **12 High** | Availability contract divergence: API doc specifies `{available, tables}` while API returns 22 slots. | Member 2 | Contract verification tests; OpenAPI alignment. | [M2-D09 (#26)](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues/26) (**OPEN residual risk**) |
| **R-P06** | Product | 3 | 3 | **9 Medium** | Duplicate table names within location: Concurrent creates produce naming collision. | Member 1 | Database unique constraints; table creation unit tests. | Monitored |
| **R-P07** | Product | 2 | 3 | **6 Medium** | Foreign key cascade block: Deleting a table with historic reservations is permanently rejected. | Member 1 | Negative delete test assertions. | Monitored |
| **R-P08** | Product | 3 | 4 | **12 High** | Staff IDOR: Staff can view or mutate reservations belonging to another branch. | Member 3 | Role-based authorization integration tests. | Monitored |
| **R-PR01** | Project | 4 | 3 | **12 High** | Toolchain metric permission blocker: SonarCloud Browse permission returned HTTP 403/404 on non-main scratch branch. | Member 1 | Resolved in PR #43 (`46163492454`): scanned onto default `master` branch (`1fe23821`), returning SonarCloud Cyclomatic Complexity `9` (matching manual `V(G)=9`). | **Resolved (PR #43)** |
| **R-PR02** | Project | 4 | 4 | **16 High** | Scope expansion: Testing unconstrained components outside Reservations jeopardizes deadline. | Shared | Strict scope fencing to reservations controllers and routes. | Mitigated |
| *M2-R01* | *Proposed* | 3 | 4 | *12 High* | Semantic date/clock invalidity: System accepts Feb 31 or invalid time formats. | Member 2 | Strict regex and date parser validation. | [M2-D07](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues/24) (Proposed) |
| *M2-R02* | *Proposed* | 3 | 4 | *12 High* | Malformed input causes server hangs / unhandled rejections. | Member 2 | Global Express async error boundaries. | [M2-D08](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues/25), [M2-D10](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues/27) (Proposed) |

---

## 2. 5×5 Risk Heatmap

| Impact \ Likelihood | 1 (Rare) | 2 (Unlikely) | 3 (Possible) | 4 (Likely) | 5 (Almost Certain) |
|---|---:|---:|---:|---:|---:|
| **5 (Catastrophic)** | 5 Medium | 10 High | 15 High | **R-P01, R-P03** (20 Critical) | 25 Critical |
| **4 (Major)** | 4 Low | 8 Medium | **R-P04, R-P08, M2-R01\*, M2-R02\*** (12 High) | **R-P02, R-PR02** (16 High) | 20 Critical |
| **3 (Moderate)** | 3 Low | **R-P07** (6 Medium) | **R-P06** (9 Medium) | **R-P05, R-PR01** (12 High) | 15 High |
| **2 (Minor)** | 2 Low | 4 Low | 6 Medium | 8 Medium | 10 High |
| **1 (Insignificant)**| 1 Low | 2 Low | 3 Low | 4 Low | 5 Medium |

*\*Proposed by Member 2 pending group review.*

---

## 3. Group Exit / Release Criteria (3 Measurable Criteria Tied to Highest Risks)

| Exit Criterion ID | Tied Risk | Target & Measurable Requirement | Evidence Source | Actual Value Achieved | Release Decision Status |
|---|---|---|---|---|---|
| **EC-GROUP-01** | **R-P01 & R-P03** (Critical double bookings & table mismatches) | **Zero High/Critical unhandled booking conflicts or table capacity violations.** 100% of tested reservation booking and table assignment constraints must enforce positive rejection (4xx) without corrupting database state. | Member 2 PostgreSQL API Suite on `main` (`50840139811b5e2cbc3047dd8a1d02285abfb260`, PR #38 merged) | **485/485 passed** (`305/305` generated cases, `7/7` generator checks, `10/10` local Playwright). Historical PR #14 baseline had 36 failures. Issues `#18, #19, #20, #22, #26` remain intentionally **OPEN** as documented residual risks. | **Academic Integration PASSED / Production HOLD** |
| **EC-GROUP-02** | **R-P01, R-P02, R-P03** (Core controller logic reliability) | **100% Statement & Branch Coverage + >=60% Mutation Score on Core Reservation Logic.** Quality gates must pass in CI without suppressing tests. | Member 1 Vitest LCOV & Stryker CI on `main` `5084013` ([run `46139889830`](https://github.com/fizzaniaz17-arch/kitchen-nasty/actions/runs/46139889830); `reports/mutation/main-5084013/`) | **PASSED.** **124/124** Member 1 tests passed; **100%** statements, branches, functions, and lines. Stryker mutation score **71.24%** (705 killed, 285 survived, 1 timeout / 991 total; CM-A & CM-B killed). | **PASSED** |
| **EC-GROUP-03** | **R-P08 & Defensive Security** | **Zero unexpected Critical/High Vulnerabilities in `npm audit` + Generic HTTP 500 error responses + Valid Security Headers + SonarCloud New-Code Rating A.** | PR #46 (`2e2ddbb`), `scripts/security-audit-gate.cjs`, `scripts/security-audit-exception.json`, `packages/server/src/app.ts`, SonarCloud PR #46, Student 3 reports (`reports/student-3/`) | **PASSED (Academic Gate) / HOLD (Production Hardening).** PR #46: 14/14 GH Actions jobs + SonarCloud passed (new-code coverage **92.8%**, Security & Reliability **A**). `npm audit` gate active: **0 critical, 1 high, 24 moderate** (temporary exception scoped to `GHSA-w3rx-r6r6-pgpr` & `GHSA-5p2g-fcmc-qvqq` on `image-size@1.2.1` via Expo 52 / Metro 0.81.5, expiring `2026-12-29`, repository-owner review pending). Generic HTTP 500 & 5/5 RBAC verified. Production CSP hardening, missing historical admin accessibility baselines, local Vite-only ZAP scope, and limited local k6 workload remain tracked before production. | **PASSED (Academic) / HOLD (Production)** |

### Official Release Recommendation: **HOLD PRODUCTION RELEASE (Academic Integration Complete)**
On `main` (`2e2ddbb10ff1ab39ac76d48caa2f25496f2d05e3`, PR #46 merged) and `final/member1-team-reconciliation`, all hosted CI checks, Member 1 quality gates (`124/124`, `100%` scoped coverage, `71.24%` mutation, `complexity = 9`), Member 2 PostgreSQL suites (`485/485`), Member 3 security/accessibility/performance/recovery checks, and fail-closed deployment gates (`.github/workflows/demo.yml`) pass. However, **the production release recommendation remains HOLD** because Issues **#18, #19, #20, #22, and #26** remain intentionally open as documented residual risks, the temporary `image-size@1.2.1` audit exception (`expiresOn: 2026-12-29`, 0 critical / 1 high / 24 moderate) awaits owner sign-off/remediation, and production CSP hardening, missing historical admin accessibility baselines, local Vite-only ZAP scope, and limited local k6 workload remain open for production readiness.
