'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const { REQUIRED_CHECKS, evaluateDeploymentGate, runCli } = require('../scripts/deployment-gate.cjs');

const TARGET_SHA = '2e2ddbb10ff1ab39ac76d48caa2f25496f2d05e3';
const OTHER_PR_SHA = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';

function allPassingRuns(sha = TARGET_SHA) {
  return REQUIRED_CHECKS.map((name, idx) => ({
    id: idx + 1,
    name,
    status: 'completed',
    conclusion: 'success',
    head_sha: sha,
  }));
}

test('allows deployment only when commit is on main and all 9 required checks succeed on exact SHA', () => {
  const result = evaluateDeploymentGate({
    targetSha: TARGET_SHA,
    isMainAncestor: true,
    checkRuns: allPassingRuns(TARGET_SHA),
  });
  assert.equal(result.allowed, true);
  assert.equal(result.failures.length, 0);
  assert.equal(result.results.length, 9);
});

test('blocks deployment when commit is outside protected main history', () => {
  const result = evaluateDeploymentGate({
    targetSha: TARGET_SHA,
    isMainAncestor: false,
    checkRuns: allPassingRuns(TARGET_SHA),
  });
  assert.equal(result.allowed, false);
  assert.match(result.failures[0], /not in protected main history/);
});

test('blocks deployment when a required check is failed or cancelled', () => {
  const runs = allPassingRuns(TARGET_SHA).map((run) => {
    if (run.name === 'Security Audit') return { ...run, conclusion: 'failure' };
    if (run.name === 'E2E Tests') return { ...run, conclusion: 'cancelled' };
    return run;
  });
  const result = evaluateDeploymentGate({
    targetSha: TARGET_SHA,
    isMainAncestor: true,
    checkRuns: runs,
  });
  assert.equal(result.allowed, false);
  assert.equal(result.failures.length, 2);
});

test('blocks deployment when a required check is missing or only ran on a different PR head SHA', () => {
  const runs = allPassingRuns(TARGET_SHA).map((run) =>
    run.name === 'Member 2 / Reservation API (PostgreSQL)'
      ? { ...run, head_sha: OTHER_PR_SHA }
      : run,
  );
  const result = evaluateDeploymentGate({
    targetSha: TARGET_SHA,
    isMainAncestor: true,
    checkRuns: runs,
  });
  assert.equal(result.allowed, false);
  assert.match(result.failures[0], /Missing required check.*Member 2 \/ Reservation API \(PostgreSQL\)/);
});

test('blocks deployment when a required check is still in progress', () => {
  const runs = allPassingRuns(TARGET_SHA).map((run) =>
    run.name === 'SonarCloud Code Analysis'
      ? { ...run, status: 'in_progress', conclusion: null }
      : run,
  );
  const result = evaluateDeploymentGate({
    targetSha: TARGET_SHA,
    isMainAncestor: true,
    checkRuns: runs,
  });
  assert.equal(result.allowed, false);
  assert.match(result.failures[0], /Incomplete required check.*SonarCloud Code Analysis/);
});

test('allows deployment when Member 2 check is verified in-workflow on exact tagged SHA and remaining 8 checks pass on SHA', () => {
  const runs = allPassingRuns(TARGET_SHA).filter(
    (run) => run.name !== 'Member 2 / Reservation API (PostgreSQL)',
  );
  const result = evaluateDeploymentGate({
    targetSha: TARGET_SHA,
    isMainAncestor: true,
    checkRuns: runs,
    workflowVerifiedChecks: ['Member 2 / Reservation API (PostgreSQL)'],
  });
  assert.equal(result.allowed, true);
  assert.equal(result.failures.length, 0);
});

test('runCli reads check-runs.json and statuses.json from cwd and enforces fail-closed exit codes', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'deploy-gate-'));
  const origCwd = process.cwd();
  try {
    process.chdir(tmpDir);
    const runs = allPassingRuns(TARGET_SHA).filter((r) => r.name !== 'SonarCloud Code Analysis');
    fs.writeFileSync('check-runs.json', JSON.stringify(runs));
    fs.writeFileSync('statuses.json', JSON.stringify([{ context: 'SonarCloud Code Analysis', state: 'success' }]));
    const passCode = runCli(['node', 'deployment-gate.cjs', '--sha', TARGET_SHA, '--main-ancestor', 'true']);
    assert.equal(passCode, 0);

    fs.writeFileSync('statuses.json', JSON.stringify([{ context: 'SonarCloud Code Analysis', state: 'failure' }]));
    const failCode = runCli(['node', 'deployment-gate.cjs', '--sha', TARGET_SHA, '--main-ancestor', 'true']);
    assert.equal(failCode, 1);

    fs.writeFileSync('check-runs.json', '{bad-json');
    const errCode = runCli(['node', 'deployment-gate.cjs', '--sha', TARGET_SHA, '--main-ancestor', 'true']);
    assert.equal(errCode, 2);
  } finally {
    process.chdir(origCwd);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
