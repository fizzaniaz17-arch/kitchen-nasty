# End-to-End Requirement Traceability Matrix

This matrix establishes forward and backward traceability connecting **Functional Requirements** -> **Product Risks** -> **Business Rules** -> **Test Cases (Unit, API, E2E)** -> **Actual Outcome** -> **Defect Issue** -> **Owner & Resolution Status**.

---

## Traceability Table

| Req ID | Description | Risk | Rule | Test Verification Case | Expected Result | Actual Outcome | Defect / Issue | Owner | Status |
|---|---|---|---|---|---|---|---|---|---|
| **REQ-RES-01** | Reject past reservation dates | R-P04 | Custom Guard | Vitest: `past-date.test.ts`<br>PR #8 regression suite | HTTP 400 `Cannot reserve in the past` | 400 returned, zero DB writes | Resolved in PR #8 | Member 1 | **VERIFIED PASS** |
| **REQ-RES-02** | Enforce party size between 1 and 50 | R-P03 | M1-BR-01 | Vitest: `reservation.test.ts` (0, 1, 50, 51)<br>API: EP/BVA generated cases | 1, 50 accept; 0, 51 reject (400) | Valid bounded; 0 & 51 rejected | None (Protected) | Member 1 & 2 | **VERIFIED PASS** |
| **REQ-RES-03** | Require authenticated customer & active location | R-P03, R-P08 | M1-BR-02 | Vitest: `mcc-mcdc.test.ts` (MCC-01..03)<br>Playwright: `UC-M1-01-MAIN` | Missing token: 401; Inactive: 400; Valid: 201 | Auth context verified, 201 booking created | PR #15 mock fix | Member 1 | **VERIFIED PASS** |
| **REQ-RES-04** | Return accurate 22 half-hour availability slots | R-P05 | M1-BR-04 | Vitest: `reservation-table.whitebox.test.ts`<br>API: `reservations.db.member2.ts` | 22 slots (11:00–21:30) + requested-time `available`/`tables` | Automated tests pass on `main` (`5084013`); contract/mobile discrepancy remains open | [Issue #26](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues/26) (M2-D09, **OPEN**) | Member 2 | **RESIDUAL RISK (OPEN)** |
| **REQ-RES-05** | Filter reservations by date, status, location | R-PR02 | Schema filter | Vitest: `reservation-table.whitebox.test.ts`<br>API: `reservations.db.member2.ts` | Reject malformed filters with 400; return matching records | Validated query filters & date policy enforced (`124/124`, `485/485` pass) | [Issue #25](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues/25) (M2-D08, **CLOSED**) | Member 2 | **VERIFIED PASS** |
| **REQ-RES-06** | Assign eligible table (matching location, capacity) | R-P03 | Table logic | Playwright: `UC-M1-02-MAIN`<br>API: `reservations.db.member2.ts` | 200 persisted table; undersized/inactive/other-loc rejected | Automated tests pass on `5084013`; issues kept open as documented residual risks | [Issue #19](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues/19), [Issue #22](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues/22) (**OPEN**) | Member 2 | **RESIDUAL RISK (OPEN)** |
| **REQ-RES-07** | Prevent double booking same table & time slot | R-P01 | Conflict guard | API: `reservations.db.member2.ts` | Second booking rejected (4xx) | Conflict locking tested on `5084013`; issue kept open as residual risk | [Issue #20](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues/20) (M2-D03, **OPEN**) | Member 2 | **RESIDUAL RISK (OPEN)** |
| **REQ-RES-08** | Enforce status transition lifecycle | R-P02 | State Machine | Vitest: `controller-completeness.test.ts`<br>API: `reservations.db.member2.ts` | Invalid jumps return 409 | Forward lifecycle enforced on `5084013` | [Issue #21](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues/21) (M2-D04, **CLOSED**) | Member 2 | **VERIFIED PASS** |
| **REQ-RES-09** | Idempotency on duplicate create retry | R-P01 | Idempotency | Vitest + API: `reservations.db.member2.ts` | Single reservation ID for duplicate retry | Customer-scoped idempotency tested on `5084013`; retention/encryption conditions tracked | [Issue #18](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues/18) (M2-D01, **OPEN**) | Member 2 | **RESIDUAL RISK (OPEN)** |
| **REQ-RES-10** | Safe error handling on malformed URI escape & internal server errors | M2-R02 | Express decode & global error boundary | API: `reservations.db.member2.ts`, `error-disclosure.test.ts` | Controlled 400 on client error; generic HTTP 500 without Prisma/filesystem disclosure | Controlled 400 & generic HTTP 500 error handling verified on `main` (`2e2ddbb`, PR #46) | [Issue #27](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues/27) (M2-D10, **CLOSED**) | Member 2 & Member 3 | **VERIFIED PASS** |

---

## Cross-Workflow Verification Summary
- **Workflow 1 -> Workflow 2 Continuity:** Verified by Member 1 Playwright flow (`10/10` passed), Member 2 Playwright flow (`10/10` local run), and Member 3 scoped Playwright suite (`23/23` passed, plus `165/165` general E2E on PR #46).
- **Automated EP/BVA Execution:** On `main` (`5084013` / `2e2ddbb`), **305/305** generated cases executed once (`7/7` generator checks passed) and **485/485** PostgreSQL API tests passed (historical PR #14 baseline had 382 cases: 346 passed, 36 failed).
- **Root-Cause Defect Correlation:** Five issues are resolved/closed (`#21`, `#23`, `#24`, `#25`, `#27`) and five remain intentionally open as documented residual risks (`#18`, `#19`, `#20`, `#22`, `#26`) supporting the production **HOLD** recommendation.
