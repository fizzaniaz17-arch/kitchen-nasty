const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const gatePath = path.join(__dirname, '../scripts/security-audit-gate.cjs');
const exceptionPath = path.join(__dirname, '../scripts/security-audit-exception.json');
const expectedAdvisories = ['GHSA-w3rx-r6r6-pgpr', 'GHSA-5p2g-fcmc-qvqq'];
const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'security-audit-gate-'));

function makeLock() {
  return { packages: {
    'packages/mobile': { dependencies: { expo: '~52.0.0', 'react-native': '0.76.7' } },
    'node_modules/@react-native/community-cli-plugin': { version: '0.76.7', dependencies: { metro: '^0.81.0' } },
    'node_modules/metro': { version: '0.81.5', dependencies: { 'image-size': '^1.0.2' } },
    'node_modules/image-size': { version: '1.2.1' },
  } };
}

function makeReport({ extraHigh = false, critical = false, advisories = expectedAdvisories } = {}) {
  const vulnerabilities = {
    'image-size': {
      severity: 'high',
      nodes: ['node_modules/image-size'],
      via: advisories.map((id) => ({ url: `https://github.com/advisories/${id}` })),
    },
  };
  if (extraHigh) vulnerabilities.other = { severity: 'high', nodes: ['node_modules/other'], via: [] };
  if (critical) vulnerabilities.critical = { severity: 'critical', nodes: ['node_modules/critical'], via: [] };
  return {
    metadata: { vulnerabilities: {
      critical: critical ? 1 : 0,
      high: 1 + (extraHigh ? 1 : 0),
      moderate: 0,
      low: 0,
      info: 0,
      total: Object.keys(vulnerabilities).length,
    } },
    vulnerabilities,
  };
}

function runGate({ report = makeReport(), lock = makeLock(), policy, asOf = '2026-11-29', invalidReport = false } = {}) {
  const fixtureDirectory = fs.mkdtempSync(path.join(temporaryDirectory, 'case-'));
  fs.mkdirSync(path.join(fixtureDirectory, 'scripts'));
  const auditPath = path.join(fixtureDirectory, 'npm-audit.json');
  const lockPath = path.join(fixtureDirectory, 'package-lock.json');
  const policyPath = path.join(fixtureDirectory, 'scripts/security-audit-exception.json');
  fs.writeFileSync(auditPath, invalidReport ? '{not json' : JSON.stringify(report));
  fs.writeFileSync(lockPath, JSON.stringify(lock));
  if (policy) fs.writeFileSync(policyPath, JSON.stringify(policy));
  else fs.copyFileSync(exceptionPath, policyPath);
  return spawnSync(process.execPath, [gatePath], {
    cwd: fixtureDirectory,
    encoding: 'utf8',
    env: { ...process.env, SECURITY_AUDIT_AS_OF: asOf },
  });
}

test('the security audit gate permits only its exact temporary exception', () => {
  try {
  const allowed = runGate();
  assert.equal(allowed.status, 0, `exact temporary exception should pass: ${allowed.stderr}`);
  assert.match(allowed.stdout, /owner review is pending/);

  for (const [name, options] of [
    ['other high', { report: makeReport({ extraHigh: true }) }],
    ['critical', { report: makeReport({ critical: true }) }],
    ['advisory mismatch', { report: makeReport({ advisories: [expectedAdvisories[0], 'GHSA-unknown'] }) }],
    ['unmatched exception', { report: { metadata: { vulnerabilities: { critical: 0, high: 0, moderate: 0, low: 0, info: 0 } }, vulnerabilities: {} } }],
    ['wrong resolved version', { lock: { ...makeLock(), packages: { ...makeLock().packages, 'node_modules/image-size': { version: '1.2.2' } } } }],
    ['wrong Metro path', { lock: { ...makeLock(), packages: { ...makeLock().packages, 'node_modules/metro': { version: '0.82.0', dependencies: { 'image-size': '^1.0.2' } } } } }],
    ['expired exception', { asOf: '2026-12-30' }],
    ['invalid JSON', { invalidReport: true }],
    ['incomplete audit data', { report: { metadata: { vulnerabilities: { high: 1 } }, vulnerabilities: {} } }],
    ['inconsistent audit totals', { report: { ...makeReport(), metadata: { vulnerabilities: { critical: 0, high: 0, moderate: 0, low: 0, info: 0, total: 0 } } } }],
  ]) {
    assert.notEqual(runGate(options).status, 0, `${name} must fail closed`);
  }

  const policy = JSON.parse(fs.readFileSync(exceptionPath, 'utf8'));
  policy.exception.advisories = ['GHSA-w3rx-r6r6-pgpr'];
  assert.notEqual(runGate({ policy }).status, 0, 'modified or overbroad exception policy must fail');

    process.stdout.write('Security audit gate verification passed: exact exception, unmatched/expired/drifted scope, other high, critical, malformed, and incomplete reports checked.\n');
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});
