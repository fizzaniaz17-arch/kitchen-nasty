# Mutation Analysis

## Run chronology

| Run | Tests | Killed | Survived | No coverage | Timeout | Errors | Score | Gate |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| Baseline (`1976b6c`) | 20 | 152 | 117 | 286 | 1 | 0 | 27.52% overall; 56.67% covered | Fail |
| Current before oracle strengthening | 56 | 298 | 257 | 0 | 1 | 0 | 53.78% | Fail |
| Final after oracle strengthening | 56 | 351 | 204 | 0 | 1 | 0 | 63.31% | Pass (60% break threshold) |
| Follow-up after exact table lookup oracle | 57 | 363 | 192 | 0 | 1 | 0 | 65.47% | Pass (60% break threshold) |

Stryker counts `Killed + TimedOut` as detected for the score and excludes tool errors. In the baseline, the covered score excluded `NoCoverage`; once the complete suite covered every mutant, overall and covered scores became identical.

## Fifteen genuine current-run survivors

All IDs and locations below come from `reports/mutation/current-56-tests/mutation.json`. Final dispositions were matched by the same ID, file, location, operator, and replacement in `reports/mutation/final-56-tests/mutation.json`.

| ID | File:line | Operator / mutation | Rule | Classification and evidence | Test improvement | Final |
|---:|---|---|---|---|---|---|
| 50 | reservation:34 | `===` → `!==` for customer type | BR-02 | Weak assertion: accepted customer tests did not distinguish the selected principal robustly | Exact rejection bodies and DB interaction assertions | Killed |
| 60 | reservation:38 | staff error payload → `{}` | BR-02 | Weak assertion: status/no-write checked, body omitted | Assert exact staff error object | Killed |
| 61 | reservation:38 | `success:false` → `true` | BR-02 | Weak assertion | Assert exact staff error object | Killed |
| 62 | reservation:38 | staff message → empty | BR-02 | Weak assertion | Assert exact staff error object | Killed |
| 63 | reservation:41 | anonymous error payload → `{}` | BR-02 | Weak assertion | Assert exact anonymous error object | Killed |
| 64 | reservation:41 | `success:false` → `true` | BR-02 | Weak assertion | Assert exact anonymous error object | Killed |
| 65 | reservation:41 | anonymous message → empty | BR-02 | Weak assertion | Assert exact anonymous error object | Killed |
| 66 | reservation:46 | location lookup argument → `{}` | BR-02 | Weak assertion: lookup result mocked without query oracle | Assert exact location lookup | Killed |
| 67 | reservation:46 | lookup `where` → `{}` | BR-02 | Weak assertion | Assert exact location lookup | Killed |
| 74 | reservation:48 | location error payload → `{}` | BR-02 | Weak assertion | Assert exact inactive/missing error | Killed |
| 75 | reservation:48 | `success:false` → `true` | BR-02 | Weak assertion | Assert exact inactive/missing error | Killed |
| 76 | reservation:48 | location message → empty | BR-02 | Weak assertion | Assert exact inactive/missing error | Killed |
| 434 | table:16 | location lookup argument → `{}` | Table workflow | Missing query assertion in the original list-table test | Exact `findUnique({ where: { id: 'loc-downtown' } })` assertion in the strengthened list-table test | Killed |
| 435 | table:16 | lookup `where` → `{}` | Table workflow | Missing query assertion in the original list-table test | Exact `{ where: { id: 'loc-downtown' } }` assertion plus exact table query arguments | Killed |
| 440 | table:18 | location error payload → `{}` | Table workflow | Weak assertion | Assert exact missing-location error | Killed |

None of these 15 was classified equivalent: every mutation changes an observable response or dependency call. In the follow-up 57-test rerun, mutants 434 and 435 were both killed by exact location lookup assertions; no two-query-gap survivor remains.

---

## Final 991-Mutant Build (`main` `5084013` / `d2b85bb`)

From [`reports/mutation/main-5084013/mutation.json`](../../../reports/mutation/main-5084013/mutation.json) (hosted run [`46139889830`](https://github.com/fizzaniaz17-arch/kitchen-nasty/actions/runs/46139889830) / [`46165315180`](https://github.com/fizzaniaz17-arch/kitchen-nasty/actions/runs/46165315180)):
- **Total Mutants:** 991 | **Killed:** 705 | **Survived:** 285 | **Timed Out:** 1 | **No Coverage:** 0 | **Errors:** 0
- **Final Mutation Score:** **71.24%** (exceeds the 60% break threshold).

### Fifteen Verified Survivors from the 991-Mutant Build (`reservation.controller.ts`)

| ID | Line | Operator | Replacement Summary | Classification | Reason for Survival & Proposed Discriminating Test |
|---:|---:|---|---|---|---|
| 10 | 10 | `ConditionalExpression` | `!Number.isNaN(parsed.getTime())` → `true` | Weak oracle / runtime fallback | `parsed.toISOString()` throws `RangeError` on invalid date (`500` instead of `400`). Assert `400` JSON for `'2099-02-30'` in `createReservation`. |
| 12 | 10 | `LogicalOperator` | `&&` → `\|\|` | Weak oracle / runtime fallback | Same as ID 10: `RangeError` prevents `201`, masking invalid-date `400` check. Assert exact `400` response. |
| 14 | 10 | `ConditionalExpression` | `parsed.toISOString().slice(0, 10) === value` → `true` | Missing negative test | `createReservation` tests did not pass an overflow ISO date like `'2099-02-30'` directly to `reservationDate`. |
| 19 | 15 | `MethodExpression` | `value.trim()` → `value` | Missing test | `queryDate` tests pass unpadded date strings; add leading/trailing whitespace case `' 2027-01-10 '` expecting `200`. |
| 20 | 16 | `Regex` | Removed `^` anchor in `yearFirst` | Missing test | Add prefixed junk string `'abc 2027-01-10'` to `checkAvailability` expecting `400`. |
| 33 | 16 | `Regex` | Lookahead `(?=$|[Tt\s])` → `(?=$|[^Tt\s])` | Missing test | Add trailing non-separator suffix `'2027-01-10foo'` expecting `400`. |
| 34 | 16 | `Regex` | Lookahead `(?=$|[Tt\s])` → `(?=$|[Tt\S])` | Missing test | Add trailing invalid character after `yearFirst` date (`'2027-01-10x'`) expecting `400`. |
| 35 | 17 | `Regex` | Removed `^` anchor in `monthFirst` | Missing test | Add prefixed junk `'abc 01/10/2027'` expecting `400`. |
| 48 | 17 | `Regex` | Lookahead `(?=$|[Tt\s])` → `(?=$|[^Tt\s])` in `monthFirst` | Missing test | Add `'01/10/2027foo'` expecting `400`. |
| 49 | 17 | `Regex` | Lookahead `(?=$|[Tt\s])` → `(?=$|[Tt\S])` in `monthFirst` | Missing test | Add `'01/10/2027x'` expecting `400`. |
| 50 | 18 | `Regex` | Removed `^` anchor in `named` | Missing test | Add prefixed junk `'foo Feb 28 2099'` expecting `400`. |
| 54 | 18 | `Regex` | Made comma after weekday mandatory | Missing test | Add weekday prefix without comma `'Wednesday Feb 28, 2099'` expecting `200`. |
| 55 | 18 | `Regex` | Changed `\s+` to `\s` after weekday | Missing test | Add double space after weekday `'Wednesday,  Feb 28, 2099'` expecting `200`. |
| 59 | 18 | `Regex` | Changed `[\s/-]+` to `[\s/-]` in `named` | Missing test | Add double space between month and day `'Feb  28 2099'` expecting `200`. |
| 64 | 18 | `Regex` | Changed `,\s*` to `,\s` in `named` | Missing test | Add comma without space `'February 28,2099'` in `reservation-table.whitebox.test.ts` expecting `200`. |
