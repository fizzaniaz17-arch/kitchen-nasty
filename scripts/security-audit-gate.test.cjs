const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const gatePath = path.join(__dirname, 'security-audit-gate.cjs');
const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'security-audit-gate-'));

function runGate(filename, content) {
  const inputPath = path.join(temporaryDirectory, filename);
  fs.writeFileSync(inputPath, content);
  return spawnSync(process.execPath, [gatePath, inputPath], { encoding: 'utf8' });
}

try {
  const cleanReport = JSON.stringify({ metadata: { vulnerabilities: { critical: 0, high: 0, moderate: 8, low: 2, info: 0 } } });
  const highReport = JSON.stringify({ metadata: { vulnerabilities: { critical: 0, high: 1, moderate: 0, low: 0, info: 0 } } });
  const criticalReport = JSON.stringify({ metadata: { vulnerabilities: { critical: 1, high: 0, moderate: 0, low: 0, info: 0 } } });

  assert.equal(runGate('clean.json', cleanReport).status, 0, 'moderate and lower findings must not fail the high threshold');
  const highResult = runGate('high.json', highReport);
  assert.equal(highResult.status, 1, 'a high finding must fail the security gate');
  assert.match(highResult.stderr, /high or critical vulnerabilities/);
  assert.equal(runGate('critical.json', criticalReport).status, 1, 'a critical finding must fail the security gate');
  assert.equal(runGate('invalid.json', '{not json').status, 2, 'malformed audit output must fail closed');
  assert.equal(runGate('missing-counts.json', JSON.stringify({ metadata: {} })).status, 2, 'missing audit counts must fail closed');

  process.stdout.write('Security audit gate verification passed: clean, high, critical, malformed, and incomplete reports checked.\n');
} finally {
  fs.rmSync(temporaryDirectory, { recursive: true, force: true });
}
