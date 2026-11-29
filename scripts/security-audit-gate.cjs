const fs = require('node:fs');

const reportPath = 'npm-audit.json';
const lockPath = 'package-lock.json';
const exceptionPath = 'scripts/security-audit-exception.json';

function fail(message, exitCode = 2) {
  console.error(`Security Audit failed: ${message}`);
  process.exit(exitCode);
}

let report;
let lock;
let policy;
try {
  report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
  policy = JSON.parse(fs.readFileSync(exceptionPath, 'utf8'));
} catch (error) {
  fail(`could not read valid audit, lockfile, or exception JSON (${error.message})`);
}

const counts = report?.metadata?.vulnerabilities;
const severities = ['critical', 'high', 'moderate', 'low', 'info'];
if (!counts || severities.some((severity) => !Number.isInteger(counts[severity]) || counts[severity] < 0) || !Number.isInteger(counts.total) || counts.total < 0) {
  fail('npm audit JSON is missing valid vulnerability severity counts.');
}
if (!report.vulnerabilities || typeof report.vulnerabilities !== 'object' || Array.isArray(report.vulnerabilities)) {
  fail('npm audit JSON is missing the complete vulnerability map.');
}
const observedCounts = Object.fromEntries(severities.map((severity) => [severity, 0]));
for (const finding of Object.values(report.vulnerabilities)) {
  if (!finding || !severities.includes(finding.severity) || !Array.isArray(finding.via) || !Array.isArray(finding.nodes)) {
    fail('npm audit JSON contains an incomplete or invalid vulnerability entry.');
  }
  observedCounts[finding.severity] += 1;
}
if (severities.some((severity) => observedCounts[severity] !== counts[severity]) || counts.total !== Object.keys(report.vulnerabilities).length) {
  fail('npm audit severity totals do not match the complete vulnerability map.');
}

const exception = policy.exception;
const expectedAdvisories = ['GHSA-5p2g-fcmc-qvqq', 'GHSA-w3rx-r6r6-pgpr'];
if (
  policy.status !== 'proposed-for-repository-owner-review' ||
  exception?.package !== 'image-size' || exception?.version !== '1.2.1' ||
  exception?.expiresOn !== '2026-12-29' ||
  JSON.stringify([...new Set(exception?.advisories ?? [])].sort((a, b) => a.localeCompare(b))) !== JSON.stringify(expectedAdvisories) ||
  exception?.dependencyPath !== 'packages/mobile > expo@52.x > react-native@0.76.7 > @react-native/community-cli-plugin@0.76.7 > metro@0.81.5 > image-size@1.2.1'
) {
  fail('exception policy is invalid or has drifted from its exact approved scope.');
}

const asOf = process.env.SECURITY_AUDIT_AS_OF ?? new Date().toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf) || asOf > exception.expiresOn) {
  fail(`exception expired on ${exception.expiresOn} or the audit date is invalid.`);
}

const lockPackages = lock?.packages;
const exactLockScope = Boolean(
  lockPackages?.['packages/mobile']?.dependencies?.expo?.startsWith('~52.') &&
  lockPackages['packages/mobile']?.dependencies?.['react-native'] === '0.76.7' &&
  lockPackages['node_modules/@react-native/community-cli-plugin']?.version === '0.76.7' &&
  lockPackages['node_modules/@react-native/community-cli-plugin']?.dependencies?.metro?.startsWith('^0.81.') &&
  lockPackages['node_modules/metro']?.version === '0.81.5' &&
  lockPackages['node_modules/metro']?.dependencies?.['image-size']?.startsWith('^1.') &&
  lockPackages['node_modules/image-size']?.version === '1.2.1',
);
if (!exactLockScope) fail('lockfile does not match the exact Expo 52 / Metro 0.81.5 exception path.');

const highCritical = Object.entries(report.vulnerabilities).filter(([, vulnerability]) =>
  vulnerability?.severity === 'high' || vulnerability?.severity === 'critical',
);
const imageSizeFinding = report.vulnerabilities['image-size'];
const observedAdvisories = (imageSizeFinding?.via ?? [])
  .filter((item) => item && typeof item === 'object')
  .map((item) => item.url?.match(/GHSA-[\w-]+$/)?.[0])
  .filter(Boolean)
  .sort((a, b) => a.localeCompare(b));
const imageSizeMatches = imageSizeFinding?.severity === 'high' &&
  imageSizeFinding?.nodes?.length === 1 && imageSizeFinding.nodes[0] === 'node_modules/image-size' &&
  JSON.stringify(observedAdvisories) === JSON.stringify(expectedAdvisories);
if (!imageSizeMatches) fail('configured exception did not match exactly one image-size finding with both expected advisories.');

const configuredAdvisoriesPresent = expectedAdvisories.every((advisory) => observedAdvisories.includes(advisory));
if (!configuredAdvisoriesPresent) fail('configured exception is unmatched by current audit findings.');

const unexceptedHighCritical = highCritical.filter(([name]) => name !== 'image-size');
if (unexceptedHighCritical.length > 0 || counts.critical > 0) {
  console.error(`npm audit findings: ${counts.critical} critical, ${counts.high} high, ${counts.moderate} moderate, ${counts.low} low, ${counts.info} info.`);
  fail(`unexcepted high or critical findings remain: ${unexceptedHighCritical.map(([name]) => name).join(', ') || 'critical severity'}`, 1);
}

console.log(`npm audit findings: ${counts.critical} critical, ${counts.high} high, ${counts.moderate} moderate, ${counts.low} low, ${counts.info} info.`);
console.log(`Security Audit passed with the exact ${expectedAdvisories.join(' and ')} exception for image-size@1.2.1 through the Expo 52 / Metro 0.81.5 path; owner review is pending until ${exception.expiresOn}.`);
