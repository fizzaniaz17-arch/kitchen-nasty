# Member 1 SQE Audit Reconciliation & Handoff

**Prepared for:** Team Final Submission & Member 1 Viva Defense  
**Latest Verified Main Commit:** `d2b85bbeab997c4875861ed7930826e8f5cbcd1f` (PR #43 merged)  
**Latest Member 1 Quality Gates Run:** [Run `46165315180`](https://github.com/fizzaniaz17-arch/kitchen-nasty/actions/runs/46165315180) (and [Run `46139889830`](https://github.com/fizzaniaz17-arch/kitchen-nasty/actions/runs/46139889830) at `5084013`)  
**Date:** 28 November 2026

---

## 1. Status Corrections & Historical Reconciliation

1. **Pull Request Statuses:**
   - **PR #6 (Party-size regression demo):** Historically triggered an intentional CI failure and was blocked by `Member 1 / Required` (`1eedc87cd139459b0f053e47d72bddc1f5de2e6c`). It was subsequently **merged on 22 November 2026**. Historical blocked-PR evidence is preserved in `docs/sqe/member-1/evidence/blocked-pr-red.txt` and `screenshots/pr6-member1-blocked-run-1eedc87.png`.
   - **PR #8 (Past-date fail-to-pass fix):** Red-to-green bugfix demonstrating past-date rejection. Already **merged on 22 November 2026**.
   - **PR #15 (Playwright mock correction):** Aligned `/api/auth/me` with `AuthContext`, fixing 4 failing general CI browser tests. **Merged on 25 November 2026**.
   - **PR #16 (SonarCloud Quality Gate remediation):** Resolved S9383 unhandled promises and S6505 workflow vulnerabilities, restoring SonarCloud rating to A. **Merged on 25 November 2026**.
   - **PR #32–#38 (`main` integration):** Member 1 white-box/SonarCloud and Member 2 reservation fixes merged into `main` (`50840139811b5e2cbc3047dd8a1d02285abfb260`).

2. **Coverage & Mutation Scoping Clarification:**
   - The reported **100% Statement, Branch, Function, and Line coverage** applies specifically to the scoped reservation business logic controllers: `packages/server/src/controllers/reservation.controller.ts` and `packages/server/src/controllers/table.controller.ts`.
   - It does *not* claim 100% coverage across the entire server repository (unscoped modules like loyalty, billing, and orders are outside the reservation boundary).
   - **Latest `main` (`5084013`) Verification ([Run `46139889830`](https://github.com/fizzaniaz17-arch/kitchen-nasty/actions/runs/46139889830)):** **124/124** Member 1 white-box tests passing, **100%** in all four coverage metrics, **71.24%** Stryker mutation score (705 killed, 285 survived, 1 timeout / 991 mutants; saved in `reports/mutation/main-5084013/`), both custom mutations (CM-A, CM-B) killed, Sonar Quality Gate **PASSED**, General CI and Mobile Builds **PASSED**.
   - **Historical `9b4ff76` Baseline:** 57/59 tests, 65.47% mutation score (363 killed, 192 survived, 1 timeout, 0 errors; preserved in `reports/mutation/final-56-tests/`).

3. **CI & Ruleset Enforcement Status (Ruleset `28089176` — Active):**
   - Active repository ruleset `28089176` (`https://github.com/fizzaniaz17-arch/kitchen-nasty/rules/28089176`) now enforces all **9 required status checks** on `main` PRs: `Member 1 / Required`, `Member 2 / Reservation API (PostgreSQL)`, `Lint`, `Unit Tests`, `Integration Tests`, `E2E Tests`, `Security Audit`, `Build`, and `SonarCloud Code Analysis`.
   - Deferred shared CI limitation: `.github/workflows/ci.yml` line 126 retains `npm audit --audit-level=high || true` (deferred for Member 3 coordination). Deployment workflow `.github/workflows/demo.yml` triggers on `v*` tags without `CI`/`Member 1 / Required` dependencies (production release remains **HOLD**).

4. **Cyclomatic Complexity Comparison (Resolved in PR #43):**
   - **Manual CFG:** Evaluated for historical `updateReservation` (`03d977c`). Graph has 19 nodes, 26 edges, 1 connected component:
     $$V(G) = E - N + 2P = 26 - 19 + 2(1) = 9$$
     Corresponding to 8 explicit binary decisions plus formula baseline.
   - **SonarCloud Tool Measurement:** Analysis `1fe23821-012b-45d6-8962-dba9bd8c59d9` ([run `46163492454`](https://github.com/fizzaniaz17-arch/kitchen-nasty/actions/runs/46163492454)) on `updateReservation.ts` (`03d977c`, default `master` branch, Public scratch project) returned **Cyclomatic Complexity = 9** and **Cognitive Complexity = 8** (`docs/sqe/member-1/evidence/sonar-scratch-measures-final.json`, `screenshots/sonar-scratch-complexity-9.png`) — **0 difference** vs. manual CFG `V(G) = 9`. Earlier HTTP 403/404 Free-plan non-main-branch errors are preserved strictly as historical context.

---

## 2. Member 1 Viva Defense Guide

Use these concise, verified technical answers during oral evaluation:

1. **Q: What is the difference between Statement Coverage and Branch Coverage?**
   - *A:* Statement coverage ensures every executable line of code runs at least once. Branch coverage ensures every decision outcome (both true and false branches) is evaluated. In `reservation.controller.ts`, achieving 100% branch coverage required testing both the presence and absence of each optional patch parameter (`status`, `tableId`, `date`, `time`, `partySize`, `comment`).

2. **Q: How does Multiple Condition Coverage (MCC) differ from MC/DC?**
   - *A:* MCC requires executing all $2^n$ possible combinations of atomic boolean conditions in a compound decision. Modified Condition/Decision Coverage (MC/DC) only requires $n+1$ test cases where each condition is shown to independently affect the decision outcome while holding other conditions fixed. For our rule `!location || !location.isActive`, JavaScript short-circuits evaluation when `!location` is true; MC/DC demonstrates independence using 3 feasible test rows instead of 4.

3. **Q: Why did some mutants survive in your Stryker mutation analysis?**
   - *A:* Out of 556 total mutants, 192 survived (65.47% killed). Analysis of >=15 survivors revealed:
     - *Equivalent mutants:* Mutation changes code but cannot alter runtime output (e.g., swapping `<=` for `<` when earlier boundary filters prevent equality).
     - *Syntactic logging/formatting mutants:* Mutating internal error log strings without altering the returned HTTP status code or client JSON response.
     - *Permissive mock oracles:* Vitest mocks that do not strictly check unasserted optional parameters passed down to database stubs.

4. **Q: Describe your red-to-green fail-to-pass pull request.**
   - *A:* PR #8 addressed missing past-date rejection. First, commit `d405f83` added a test asserting HTTP 400 for a past date; this failed with status 400 'Location not found or inactive', proving the defect. Second, commit `80f720c` implemented the calendar guard before DB access, turning the test green and preserving 100% branch coverage.

5. **Q: How did you prove that your CI quality gate actually blocks invalid merges?**
   - *A:* In PR #6, we introduced an intentional party-size boundary regression (`.max(50)` -> `.max(40)`). The GitHub Actions `Member 1 / Required` status check failed, triggering repository ruleset enforcement and blocking the merge. After capturing photographic proof of the blocked check, the fix was applied and merged.
