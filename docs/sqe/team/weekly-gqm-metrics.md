# Weekly Progress, Control Actions & GQM Metrics

**Team Project:** KitchenAsty SQE Final Project  
**Module:** Reservations Subsystem  
**Period:** November 2026

---

## 1. Weekly Chronology & Control Actions Taken

### Week 1: Baseline Establishment, Scope Fencing & Static Analysis
- **Milestones:** Cloned and explored upstream `mighty840/kitchenasty` (baseline `d6af723`). Refactored team scope from outdated menu-management to **Reservations**. Configured SonarQube Cloud scanner in CI (`.github/workflows/member1-quality.yml`).
- **Deviations Encountered:** Local Docker engine failures prevented local SonarQube execution. Sonar PR #1 analysis initially failed quality gate on new-code coverage due to scanning `e2e` directories.
- **Control Actions Taken:** Migrated fully to SonarCloud hosted scanner. Configured path exclusions (`sonar.exclusions`) to isolate test and non-production files, establishing an authentic baseline scan on `main`.

### Week 2: White-Box Unit Testing, MCC/MC/DC & Mutation Analysis
- **Milestones:** Built comprehensive unit suite (59 tests) achieving 100% statement, branch, function, and line coverage across `reservation.controller.ts` and `table.controller.ts`. Enforced MCC and MC/DC on multi-condition location validation (`M1-BR-02`).
- **Deviations Encountered:** Initial Stryker mutation score was 27.52% (below 60% break threshold) due to unasserted response attributes and broad controller paths.
- **Control Actions Taken:** Implemented oracle strengthening with strict response payload and Prisma parameter checks. Progressively lifted mutation score: 53.78% -> 63.31% -> **65.47%** (363 killed, 192 survived). Implemented and killed two custom deterministic mutation operators (CM-A and CM-B).

### Week 3: CI/CD Quality Gates, Fail-to-Pass Demonstration & Defect Triage
- **Milestones:** Demonstrated quality gate blocking behavior via controlled party-size regression (PR #6). Executed red-to-green bugfix for past-date bookings (PR #8). Member 2 integrated 382 PostgreSQL API tests and EP/BVA generator (PR #14).
- **Deviations Encountered:** General CI failed on 4 Playwright storefront tests due to `/api/auth/me` mock shape mismatch. SonarCloud quality gate failed on PR #14 (Security Rating C) due to hardcoded credential regex and unhandled `npx` script risks.
- **Control Actions Taken:** Corrected Member 1 Playwright mock to match `AuthContext` (`{ customer }`), restoring 10/10 browser tests to green. Remediated YAML credential naming (`MEMBER2_DB_SECRET`) and unhandled promises, returning SonarCloud gate to **Rating A**.

### Week 4: Final Integration, Security Enforcement & Deployment-Gate Reconciliation (`main` `5084013` -> `2e2ddbb`)
- **Milestones:** Integrated Member 1 white-box updates (`124/124` tests, **100%** all 4 coverage metrics, **71.24%** Stryker score [705 killed, 285 survived, 1 timeout / 991 total], `complexity = 9` verified in PR #43) with Member 2's PostgreSQL fixes (`485/485` API tests, `305/305` generated cases, `7/7` generator checks, `10/10` local Playwright) through PR #32–#44. Subsequently, Member 3's coordinated security PR #46 (`2e2ddbb10ff1ab39ac76d48caa2f25496f2d05e3`) removed the `npm audit || true` bypass, enforced `scripts/security-audit-gate.cjs` with a narrowly scoped expiring exception (`image-size@1.2.1`), fixed generic HTTP 500 error disclosure (`packages/server/src/app.ts`), and passed all 14 GitHub Actions jobs + SonarCloud (**92.8%** new-code coverage, Security & Reliability **A**, `165/165` general E2E). Member 1 then enforced fail-closed deployment gates in `.github/workflows/demo.yml` (`scripts/deployment-gate.cjs`).
- **Deviations Encountered:** SonarCloud reliability gate initially flagged `typescript:S2871` and two Oracle `plsql:CharVarchar` false positives on the PostgreSQL idempotency migration; `demo.yml` previously triggered on `v*` tags without verifying `main` ancestry or the 9 required checks on the tagged commit SHA.
- **Control Actions Taken:** Member 2 fixed `typescript:S2871`; Member 1 verified PostgreSQL `CHAR(64)` false positives and marked both `FALSE-POSITIVE` in SonarCloud, achieving Rating **A** (`46139889830`). Member 1 added fail-closed `main`-ancestry, in-workflow tagged-commit Member 2 verification, and exact-SHA 9-check enforcement to `.github/workflows/demo.yml`.

---

## 2. GQM (Goal-Question-Metric) Framework

### Goal 1: Ensure High Functional Requirement Verification
- **Question 1.1:** What proportion of documented reservation requirements are verified through automated tests?
  - **Metric: Requirements Coverage (%)**
  - **Formula:** $\frac{\text{Requirements with Verified Automated Tests}}{\text{Total Documented Functional Requirements}} \times 100$
  - **Calculation:**
    - Total Functional Requirements: 10 (`REQ-RES-01` through `REQ-RES-10`)
    - Verified Closed / Passing: 5 (`REQ-RES-01`, `REQ-RES-02`, `REQ-RES-03`, `REQ-RES-05`/`#25`, `REQ-RES-08`/`#21`, `REQ-RES-10`/`#27`)
    - Automated & Passing on `5084013` with Intentionally Open Residual-Risk Issues (`#18, #19, #20, #22, #26`): 5
    - **Total Requirements Covered by Automated Tests:** 10 / 10 = **100%**

### Goal 2: Quantify Application Defect Density Across Core Code
- **Question 2.1:** How many defects were discovered per thousand lines of reservation application code?
  - **Metric: Defect Density (Defects / KLOC)**
  - **Formula:** $\frac{\text{Total Logged Defects (M2-D01 to M2-D10)}}{\text{Executable Lines of Code in Scoped Controllers (KLOC)}} \times 1000$
  - **Calculation:**
    - Historical baseline scoped production code: `reservation.controller.ts` (452 lines) + `table.controller.ts` (112 lines) = 564 LOC = **0.564 KLOC**.
    - Confirmed candidate defect issues logged: **10** (GitHub Issues #18–#27).
    - **Baseline Defect Density:** $\frac{10}{0.564} \approx$ **17.73 defects per KLOC**.

### Goal 3: Monitor Defect Triage & Resolution Stability
- **Question 3.1:** What percentage of reported defects were reopened after being marked fixed?
  - **Metric: Defect Reopen Rate (%)**
  - **Formula:** $\frac{\text{Number of Reopened Defects}}{\text{Total Closed/Resolved Defects}} \times 100$
  - **Calculation:**
    - Total defect issues logged: 10 ([#18–#27](https://github.com/fizzaniaz17-arch/kitchen-nasty/issues)).
    - Total closed/resolved issues on `main` (`5084013`): **5** (`#21`, `#23`, `#24`, `#25`, `#27`).
    - Remaining intentionally open as documented residual risks: **5** (`#18`, `#19`, `#20`, `#22`, `#26`).
    - Reopened defects: **0**.
    - **Defect Reopen Rate:** $\frac{0}{5} \times 100 = \mathbf{0.0\%}$ *(Note: during the earlier pre-fix triage window when 0 issues were closed, the metric was `N/A (0/0)` rather than `0%`).*
