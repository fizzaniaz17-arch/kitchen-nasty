# KitchenAsty SQE — Reproducibility, Tooling, CI & PR Reference Guide

**Team Repository:** https://github.com/fizzaniaz17-arch/kitchen-nasty  
**Primary Documentation Branch:** `final-audit`  
**Final Integration PR:** https://github.com/fizzaniaz17-arch/kitchen-nasty/pull/32 (`integration/sqe-reservation-final-review`)

---

## 1. Upstream Reference & Baseline Commit

| Item | Reference |
| :--- | :--- |
| **Upstream Repository** | https://github.com/mighty840/kitchenasty |
| **License** | MIT (`LICENSE`) |
| **Exact Upstream Baseline Commit** | `d6af7237e9569ebeab19ccab375362f9d144e25e` (`chore: release 0.3.2 (#63)`) |
| **Team `main` HEAD (Latest Verified before Team Reconciliation)** | `2e2ddbb10ff1ab39ac76d48caa2f25496f2d05e3` (`Merge pull request #46`) |
| **Prior `main` Integration Checkpoints** | `d2b85bbeab997c4875861ed7930826e8f5cbcd1f` (PR #43), `1d4e30e9f7fba790d5583f2e0ac2677c50f03d48` (PR #44) |
| **Historical `main` Pre-Integration** | `9b4ff76b113878d754cfd73e1b5ef04e08cbf9f1` (`Merge pull request #28`) |
| **Latest Member 1 Quality Gates Run (PR #46)** | https://github.com/fizzaniaz17-arch/kitchen-nasty/actions/runs/46268378696 (prior `main` run: https://github.com/fizzaniaz17-arch/kitchen-nasty/actions/runs/46165315180) |

---

## 2. Reproducible Setup & Reset Instructions

### Initial Setup
```bash
# 1. Clone team repository and checkout target branch
git clone https://github.com/fizzaniaz17-arch/kitchen-nasty.git
cd kitchen-nasty

# 2. Install workspace dependencies
npm install

# 3. Configure environment (PostgreSQL DATABASE_URL and JWT_SECRET required)
# Example: JWT_SECRET must not use known placeholder secrets

# 4. Generate Prisma client & apply PostgreSQL migrations
npx prisma generate --schema prisma/schema.prisma
npx prisma migrate deploy --schema prisma/schema.prisma

# 5. Seed initial data (locations, tables, users, sample reservations)
npm run db:seed -w packages/server

# 6. Start development servers (in separate terminals)
npm run dev:server
npm run dev:storefront
npm run dev:admin
```

### Database Reset
```bash
# Reset PostgreSQL database, re-apply migrations, and re-run seed script
npm run db:reset -w packages/server
```
*(For isolated PostgreSQL 16 test containers used in Member 2 API testing on PR #32, see `tests/team/member-2/compose.test.yml`.)*

---

## 3. Runnable Scripts & Test Data

### Runnable Scripts (`package.json` & `packages/server/package.json`)
| Script | Command | Purpose |
| :--- | :--- | :--- |
| **Lint** | `npm run lint` | ESLint across `packages/*/src` (`.ts`, `.tsx`) |
| **Build** | `npm run build` | Build `shared`, `server`, `admin`, and `storefront` |
| **Unit Tests** | `npm run test:unit` | Vitest unit suites (`shared` + `server`) |
| **Integration Tests** | `npm run test:integration` | Vitest integration suite (`packages/server/src/__tests__/integration`) |
| **Member 1 White-Box** | `npm run test:member1` | Run Member 1 white-box & controller completeness tests |
| **Member 1 Coverage** | `npm run coverage:member1` | Run Member 1 suite with V8 100% statement/branch/function/line gate (`vitest.member1.config.ts`) |
| **Member 1 Mutation** | `npm run mutation:member1` | Run Stryker mutation testing (`stryker.member1.config.json`, 60% break gate) |
| **Member 1 E2E** | `npm run test:e2e:member1` | Run Playwright E2E reservation flows (`playwright.member1.config.ts`) |
| **Full E2E** | `npm run test:e2e` | Run full Playwright suite (`npx playwright test`) |

### Test Files & Test Data Locations
- **Member 1 White-Box Suites:**
  - [`packages/server/src/__tests__/team/member-1/reservation-table.whitebox.test.ts`](../../packages/server/src/__tests__/team/member-1/reservation-table.whitebox.test.ts)
  - [`packages/server/src/__tests__/team/member-1/controller-completeness.test.ts`](../../packages/server/src/__tests__/team/member-1/controller-completeness.test.ts)
  - [`e2e/storefront/member1-reservation.spec.ts`](../../e2e/storefront/member1-reservation.spec.ts)
- **Member 2 OpenAPI Spec & PostgreSQL Suite (on PR #32 / PR #14):**
  - `tests/team/member-2/reservations.openapi.json` (OpenAPI specification driving EP/BVA generation)
  - `packages/server/src/__tests__/team/member-2/reservations.db.member2.ts`
- **Seed Data:** [`prisma/seed.ts`](../../prisma/seed.ts) & [`prisma/schema.prisma`](../../prisma/schema.prisma)
- **SQE Documentation & Evidence:**
  - Member 1: [`docs/sqe/member-1/quality-report.md`](../member-1/quality-report.md), [`mcc-mcdc.md`](../member-1/mcc-mcdc.md), [`mutation-analysis.md`](../member-1/mutation-analysis.md), [`custom-mutations.md`](../member-1/custom-mutations.md), [`finalization-summary.md`](../member-1/finalization-summary.md)
  - Team: [`docs/sqe/team/test-plan.md`](./test-plan.md), [`risk-matrix-and-exit-criteria.md`](./risk-matrix-and-exit-criteria.md), [`traceability-matrix.md`](./traceability-matrix.md), [`weekly-gqm-metrics.md`](./weekly-gqm-metrics.md), [`completion-and-release-recommendation.md`](./completion-and-release-recommendation.md)
  - Student 3: [`docs/sqe/student-3/dependency-audit.md`](../student-3/dependency-audit.md), [`security-remediation.md`](../student-3/security-remediation.md)

---

## 4. Tool Versions (from `package.json` & `packages/server/package.json`)

| Tool / Dependency | Version |
| :--- | :--- |
| **Node.js Types (`@types/node`)** | `^22.0.0` |
| **TypeScript** | `^5.7.0` |
| **Vitest** | `^4.1.12` |
| **V8 Coverage (`@vitest/coverage-v8`)** | `4.1.12` |
| **Stryker Mutator (`@stryker-mutator/core`, `vitest-runner`)** | `9.6.1` |
| **Playwright (`@playwright/test`, `playwright`)** | `^1.58.2` |
| **Prisma & `@prisma/client`** | `^5.22.0` |
| **Express** | `^4.21.0` |
| **Zod** | `^4.6.7` |
| **SonarCloud** | Project `fizzaniaz17-arch_kitchen-nasty` ([`sonar-project.properties`](../../sonar-project.properties)) |

---

## 5. CI Configuration

| Workflow / Config File | Purpose & Gates |
| :--- | :--- |
| [`.github/workflows/member1-quality.yml`](../../.github/workflows/member1-quality.yml) | Runs `Member 1 / 100% Coverage`, `Member 1 / Mutation 60%`, `Member 1 / Custom Mutations` (CM-A & CM-B), `Member 1 / Sonar Quality Gate`, and the required aggregator `Member 1 / Required` (no `continue-on-error` or `\|\| true`). |
| [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) | Runs `Lint`, `Unit Tests`, `Integration Tests`, `E2E Tests`, `Security Audit` (fail-closed `scripts/security-audit-gate.cjs`), and `Build`. |
| [`.github/workflows/mobile.yml`](../../.github/workflows/mobile.yml) | Builds Android and iOS bundles (`Build Android Bundle`, `Build iOS Bundle`). |
| [`.github/workflows/demo.yml`](../../.github/workflows/demo.yml) & [`docs.yml`](../../.github/workflows/docs.yml) | Fail-closed deployment gating (`scripts/deployment-gate.cjs`: verifies `origin/main` ancestry, Member 2 PostgreSQL verification on the tagged commit, and all 9 required checks on the exact tagged SHA before `build-and-push`/`deploy`) and documentation workflow. |
| [`sonar-project.properties`](../../sonar-project.properties) | Defines SonarCloud source/test roots, exclusions, and LCOV coverage paths (`packages/server/coverage/sonar/lcov.info`, `packages/storefront/coverage/sonar/lcov.info`). |
| [`.github/workflows/member2-api.yml`](../../.github/workflows/member2-api.yml) | Runs `Member 2 / Reservation API (PostgreSQL)` against Docker PostgreSQL 16 on PRs and `workflow_dispatch` (and is re-executed on tagged commits by `demo.yml`). |

---

## 6. Documented Change (Fail-to-Pass PR) & Blocked Pull Request

### A. Documented Change — Fail-to-Pass Fix (**PR #8**)
- **Branch:** `demo/fix-fail-to-pass` → `main` (merged 22 November 2026)
- **Defect:** Past-date reservations were not rejected before database access.
- **Red (Before Fix):** Commit `d405f83` added a failing white-box test expecting HTTP `400` (`Cannot reserve in the past`). Evidence: [`docs/sqe/member-1/evidence/fix-pr-red.txt`](../member-1/evidence/fix-pr-red.txt), [`pr8-member1-red-d405f83.png`](../member-1/screenshots/pr8-member1-red-d405f83.png).
- **Green (After Fix):** Commit `80f720c` added the past-date guard in `createReservation`, turning the test and CI gate green while maintaining 100% branch coverage. Evidence: [`docs/sqe/member-1/evidence/fix-pr-green.txt`](../member-1/evidence/fix-pr-green.txt), [`pr8-member1-green-03d977c.png`](../member-1/screenshots/pr8-member1-green-03d977c.png).

### B. Intentionally Blocked Pull Request (**PR #6** — Historically Blocked, Subsequently Merged)
- **Branch:** `demo/blocked-party-size-v2` (Commit `1eedc87cd139459b0f053e47d72bddc1f5de2e6c`)
- **Regression:** Controlled change reducing maximum party size from `.max(50)` to `.max(40)`.
- **Pipeline Block Proof:** `Member 1 / Required` failed and repository ruleset enforcement blocked merging. PR #6 was subsequently merged after restoring the gate. Evidence: [`docs/sqe/member-1/evidence/blocked-pr-red.txt`](../member-1/evidence/blocked-pr-red.txt), [`pr6-member1-blocked-run-1eedc87.png`](../member-1/screenshots/pr6-member1-blocked-run-1eedc87.png).

### C. Latest Verified `main` Integration (**PR #38** / `50840139811b5e2cbc3047dd8a1d02285abfb260` -> **PR #46** / `2e2ddbb10ff1ab39ac76d48caa2f25496f2d05e3`)
- **Member 1 Quality Gates:** https://github.com/fizzaniaz17-arch/kitchen-nasty/actions/runs/46139889830 & https://github.com/fizzaniaz17-arch/kitchen-nasty/actions/runs/46268378696 — **PASSED** (124/124 tests, 100% coverage, 71.24% mutation score, CM-A & CM-B killed, Sonar Quality Gate PASSED).
- **Member 2 PostgreSQL Suite:** 485/485 passed, 305/305 generated cases executed once, 7/7 generator checks passed, 10/10 local Playwright passed (generic HTTP 500 expectations reconciled in PR #46).
- **Member 3 Security Enforcement (PR #46):** Removed `npm audit || true` bypass; enforced `scripts/security-audit-gate.cjs` (`0` critical, `1` high `image-size@1.2.1` temporary exception expiring `2026-12-29` pending repository-owner review, `24` moderate); generic HTTP 500 error-disclosure fix (`packages/server/src/app.ts`); 14/14 GitHub Actions jobs + SonarCloud passed (`92.8%` new-code coverage, Security & Reliability **A**, `165/165` general E2E).
- **Deployment Quality-Gate Enforcement:** `.github/workflows/demo.yml` enforces `origin/main` ancestry, tagged-commit Member 2 PostgreSQL verification, and exact-SHA 9-check verification via `scripts/deployment-gate.cjs` (`tests/deployment-gate.test.js`, evidence in [`docs/sqe/member-1/evidence/deployment-gate-validation.txt`](../member-1/evidence/deployment-gate-validation.txt)).
