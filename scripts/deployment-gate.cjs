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

  const verifiedSet = new Set(workflowVerifiedChecks);
  const checkMap = new Map();

  for (const run of checkRuns) {
    if (!run || typeof run.name !== 'string') continue;
    if (run.head_sha && targetSha && run.head_sha.toLowerCase() !== targetSha.toLowerCase()) {
      continue;
    }
    const existing = checkMap.get(run.name);
    if (!existing || (run.id ?? 0) > (existing.id ?? 0)) {
      checkMap.set(run.name, {
        source: 'check_run',
        status: run.status,
        conclusion: run.conclusion,
        head_sha: run.head_sha ?? targetSha,
      });
    }
  }

  for (const st of commitStatuses) {
    if (!st || typeof st.context !== 'string') continue;
    if (!checkMap.has(st.context)) {
      checkMap.set(st.context, {
        source: 'commit_status',
        status: st.state === 'pending' ? 'in_progress' : 'completed',
        conclusion: st.state === 'success' ? 'success' : st.state,
        head_sha: targetSha,
      });
    }
  }

  const results = [];
  for (const checkName of REQUIRED_CHECKS) {
    if (verifiedSet.has(checkName)) {
      results.push({ check: checkName, outcome: 'pass', detail: 'verified-in-workflow-on-exact-sha' });
      continue;
    }

    const entry = checkMap.get(checkName);
    if (!entry) {
      failures.push(`Missing required check on commit ${targetSha}: ${checkName}`);
      results.push({ check: checkName, outcome: 'blocked', detail: 'missing-on-target-sha' });
      continue;
    }

    if (entry.status !== 'completed') {
      failures.push(`Incomplete required check on commit ${targetSha}: ${checkName} (status=${entry.status})`);
      results.push({ check: checkName, outcome: 'blocked', detail: `status=${entry.status}` });
      continue;
    }

    if (entry.conclusion !== 'success') {
      failures.push(`Non-passing required check on commit ${targetSha}: ${checkName} (conclusion=${entry.conclusion})`);
      results.push({ check: checkName, outcome: 'blocked', detail: `conclusion=${entry.conclusion}` });
      continue;
    }

    results.push({ check: checkName, outcome: 'pass', detail: `${entry.source}:success` });
  }

  return {
    allowed: failures.length === 0,
    targetSha,
    isMainAncestor: isMainAncestor === true,
    results,
    failures,
  };
}

function parseArgs(argv) {
  const opts = {
    sha: process.env.TARGET_SHA || process.env.GITHUB_SHA || '',
    mainAncestor: process.env.IS_MAIN_ANCESTOR === 'true',
    checkRunsFile: '',
    statusesFile: '',
    workflowVerified: [],
  };
  for (let i = 2; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--sha' && argv[i + 1]) {
      opts.sha = argv[++i];
    } else if (arg === '--main-ancestor' && argv[i + 1]) {
      opts.mainAncestor = argv[++i] === 'true';
    } else if (arg === '--check-runs' && argv[i + 1]) {
      opts.checkRunsFile = argv[++i];
    } else if (arg === '--statuses' && argv[i + 1]) {
      opts.statusesFile = argv[++i];
    } else if (arg === '--workflow-verified' && argv[i + 1]) {
      opts.workflowVerified.push(argv[++i]);
    }
  }
  return opts;
}

if (require.main === module) {
  const opts = parseArgs(process.argv);
  let checkRuns = [];
  let commitStatuses = [];
  try {
    if (opts.checkRunsFile) {
      const parsed = JSON.parse(fs.readFileSync(opts.checkRunsFile, 'utf8'));
      checkRuns = Array.isArray(parsed) ? parsed : (parsed.check_runs ?? []);
    }
    if (opts.statusesFile) {
      const parsed = JSON.parse(fs.readFileSync(opts.statusesFile, 'utf8'));
      commitStatuses = Array.isArray(parsed) ? parsed : (parsed.statuses ?? []);
    }
  } catch (err) {
    console.error(`Deployment gate failed: unable to read check metadata (${err.message})`);
    process.exit(2);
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
    for (const failure of evaluation.failures) {
      console.error(`Deployment blocked: ${failure}`);
    }
    process.exit(1);
  }

  console.log(`Deployment gate passed for main commit ${evaluation.targetSha}: all ${REQUIRED_CHECKS.length} required checks verified.`);
}

module.exports = {
  REQUIRED_CHECKS,
  evaluateDeploymentGate,
};
