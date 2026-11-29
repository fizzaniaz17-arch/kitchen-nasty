const fs = require('node:fs');

const reportPath = process.argv[2];
if (!reportPath) {
  console.error('Usage: node scripts/security-audit-gate.cjs <npm-audit-json>');
  process.exit(2);
}

let report;
try {
  report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
} catch (error) {
  console.error(`Security audit failed: could not read valid npm audit JSON (${error.message})`);
  process.exit(2);
}

const counts = report?.metadata?.vulnerabilities;
const severities = ['critical', 'high', 'moderate', 'low', 'info'];
if (!counts || severities.some((severity) => !Number.isInteger(counts[severity]) || counts[severity] < 0)) {
  console.error('Security audit failed: npm audit JSON is missing valid vulnerability severity counts.');
  process.exit(2);
}

console.log(
  `npm audit findings: ${counts.critical} critical, ${counts.high} high, ${counts.moderate} moderate, ${counts.low} low, ${counts.info} info.`,
);
if (counts.critical > 0 || counts.high > 0) {
  console.error('Security Audit failed: high or critical vulnerabilities require a fix or approved narrow exception.');
  process.exit(1);
}

console.log('Security Audit passed: no high or critical vulnerabilities.');
