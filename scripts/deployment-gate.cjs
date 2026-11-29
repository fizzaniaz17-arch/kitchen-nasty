#!/usr/bin/env node
'use strict';

const fs = require('node:fs');

const REQUIRED_CHECKS = [
  'Member 1 / Required',
  'Member 2 / Reservation API (PostgreSQL)',
  'Lint',
  'Unit Tests',
  'Integration Tests',
  'E2E Tests',
  'Security Audit',
  'Build',
  'SonarCloud Code Analysis',
];

function buildCheckMap(targetSha, checkRuns, commitStatuses) {
  const checkMap = new Map();

  for (const run of checkRuns) {
    if (!run || typeof run.name !== 'string') continue;
    if (run.head_sha && targetSha && run.head_sha.toLowerCase() !== targetSha.toLowerCase()) {
      continue;
    }
    const existing = checkMap.get(run.name);
    if (!existing || (run.id ?? 0) > (existing.id ?? 0)) {
      checkMap.set(run.name, {
        id: run.id ?? 0,
        source: 'check_run',
        status: run.status,
        conclusion: run.conclusion,
      });
    }
  }

  for (const st of commitStatuses) {
    if (!st || typeof st.context !== 'string' || checkMap.has(st.context)) continue;
    checkMap.set(st.context, {
      id: 0,
      source: 'commit_status',
      status: st.state === 'pending' ? 'in_progress' : 'completed',
      conclusion: st.state === 'success' ? 'success' : st.state,
    });
  }

  return checkMap;
}

function evaluateSingleCheck(checkName, targetSha, checkMap, verifiedSet) {
  if (verifiedSet.has(checkName)) {
    return { result: { check: checkName, outcome: 'pass', detail: 'verified-in-workflow-on-exact-sha' } };
  }

  const entry = checkMap.get(checkName);
  if (!entry) {
    return {
      result: { check: checkName, outcome: 'blocked', detail: 'missing-on-target-sha' },
      failure: `Missing required check on commit ${targetSha}: ${checkName}`,
    };
  }
  if (entry.status !== 'completed') {
    return {
      result: { check: checkName, outcome: 'blocked', detail: `status=${entry.status}` },
      failure: `Incomplete required check on commit ${targetSha}: ${checkName} (status=${entry.status})`,
    };
  }
  if (entry.conclusion !== 'success') {
    return {
      result: { check: checkName, outcome: 'blocked', detail: `conclusion=${entry.conclusion}` },
      failure: `Non-passing required check on commit ${targetSha}: ${checkName} (conclusion=${entry.conclusion})`,
    };
  }
  return { result: { check: checkName, outcome: 'pass', detail: `${entry.source}:success` } };
}

function evaluateDeploymentGate({
  targetSha,
  isMainAncestor,
  checkRuns = [],
  commitStatuses = [],
  workflowVerifiedChecks = [],
}) {
  const failures = [];

  if (!targetSha || typeof targetSha !== 'string' || !/^[0-9a-f]{7,40}$/i.test(targetSha)) {
    failures.push('Target commit SHA is missing or invalid.');
  }
  if (isMainAncestor !== true) {
    failures.push(`Commit ${targetSha || '<unknown>'} is not in protected main history.`);
  }

  const checkMap = buildCheckMap(targetSha, checkRuns, commitStatuses);
  const verifiedSet = new Set(workflowVerifiedChecks);
  const results = [];

  for (const checkName of REQUIRED_CHECKS) {
    const evaluated = evaluateSingleCheck(checkName, targetSha, checkMap, verifiedSet);
    results.push(evaluated.result);
    if (evaluated.failure) failures.push(evaluated.failure);
  }

  return {
    allowed: failures.length === 0,
    targetSha,
    isMainAncestor: isMainAncestor === true,
    results,
    failures,
  };
}

function parseCliArgs(argv) {
  const opts = {
    sha: process.env.TARGET_SHA || process.env.GITHUB_SHA || '',
    mainAncestor: process.env.IS_MAIN_ANCESTOR === 'true',
    workflowVerified: [],
  };
  for (let i = 2; i < argv.length; i += 1) {
    if (argv[i] === '--sha' && argv[i + 1]) opts.sha = argv[++i];
    else if (argv[i] === '--main-ancestor' && argv[i + 1]) opts.mainAncestor = argv[++i] === 'true';
    else if (argv[i] === '--workflow-verified' && argv[i + 1]) opts.workflowVerified.push(argv[++i]);
  }
  return opts;
}

function runCli(argv = process.argv) {
  const opts = parseCliArgs(argv);
  let checkRuns = [];
  let commitStatuses = [];
  try {
    if (fs.existsSync('check-runs.json')) {
      const parsed = JSON.parse(fs.readFileSync('check-runs.json', 'utf8'));
      checkRuns = Array.isArray(parsed) ? parsed : (parsed.check_runs ?? []);
    }
    if (fs.existsSync('statuses.json')) {
      const parsed = JSON.parse(fs.readFileSync('statuses.json', 'utf8'));
      commitStatuses = Array.isArray(parsed) ? parsed : (parsed.statuses ?? []);
    }
  } catch (err) {
    console.error(`Deployment gate failed: unable to read check metadata (${err.message})`);
    return 2;
  }

  const evaluation = evaluateDeploymentGate({
    targetSha: opts.sha,
    isMainAncestor: opts.mainAncestor,
    checkRuns,
    commitStatuses,
    workflowVerifiedChecks: opts.workflowVerified,
  });

  for (const item of evaluation.results) {
    console.log(`[${item.outcome.toUpperCase()}] ${item.check} (${item.detail})`);
  }
  if (!evaluation.allowed) {
    for (const failure of evaluation.failures) console.error(`Deployment blocked: ${failure}`);
    return 1;
  }
  console.log(`Deployment gate passed for main commit ${evaluation.targetSha}: all ${REQUIRED_CHECKS.length} required checks verified.`);
  return 0;
}

if (require.main === module) {
  process.exit(runCli(process.argv));
}

module.exports = {
  REQUIRED_CHECKS,
  evaluateDeploymentGate,
  runCli,
};
