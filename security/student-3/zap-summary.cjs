const fs = require('node:fs');
const path = require('node:path');

const ZAP = process.env.STUDENT3_ZAP_API || 'http://127.0.0.1:8080';
const projectRoot = path.resolve(__dirname, '../..');
const reportPath = path.join(projectRoot, 'reports', 'student-3', 'security', 'zap-passive.json');
const workflowEvidencePath = path.join(projectRoot, 'reports', 'student-3', 'evidence', 'security', 'zap-workflows-raw.json');
const componentsByPort = new Map([
  ['3000', 'API'],
  ['5173', 'Admin'],
  ['5174', 'Storefront'],
]);

function sanitizePath(pathname) {
  if (pathname.includes('/@fs/')) return '/<vite-file-serving>';
  if (pathname.includes('/node_modules/.vite/deps/')) return '/<vite-dependency-module>';
  if (pathname.includes('/src/')) return '/<vite-source-module>';
  return pathname;
}

async function getJson(endpoint) {
  const response = await fetch(`${ZAP}${endpoint}`);
  if (!response.ok) throw new Error(`ZAP API ${endpoint} returned HTTP ${response.status}`);
  return response.json();
}

async function main() {
  const [versionResult, queueResult, alertResult, messagesResult] = await Promise.all([
    getJson('/JSON/core/view/version/'),
    getJson('/JSON/pscan/view/recordsToScan/'),
    getJson('/JSON/core/view/alerts/'),
    getJson('/JSON/core/view/messages/?start=0&count=10000'),
  ]);
  const queuedRecords = Number(queueResult.recordsToScan);
  if (!Number.isFinite(queuedRecords) || queuedRecords !== 0) {
    throw new Error(`Passive scanner still has ${queueResult.recordsToScan} records queued`);
  }

  const traffic = { customerReservation: [], staffReservationManagement: [] };
  const methods = new Map();
  for (const message of messagesResult.messages || []) {
    const requestLine = String(message.requestHeader || '').split(/\r?\n/, 1)[0];
    const match = requestLine.match(/^(GET|POST|PATCH|DELETE|PUT)\s+(\S+)\s+HTTP\//);
    if (!match) continue;
    let url;
    try { url = new URL(match[2]); } catch { continue; }
    if (!['3000', '5173', '5174'].includes(url.port)) continue;
    const route = url.pathname;
    const isReservation = route === '/api/reservations' || /^\/api\/reservations\//.test(route);
    if (url.port === '5174' && isReservation) traffic.customerReservation.push({ method: match[1], path: route });
    if (url.port === '5173' && isReservation) traffic.staffReservationManagement.push({ method: match[1], path: route });
    const key = `${url.port}:${match[1]}:${route}`;
    methods.set(key, (methods.get(key) || 0) + 1);
  }
  const customerPost = traffic.customerReservation.some((item) => item.method === 'POST' && item.path === '/api/reservations');
  const staffRead = traffic.staffReservationManagement.some((item) => item.method === 'GET');
  const staffUpdate = traffic.staffReservationManagement.some((item) => item.method === 'PATCH');
  if (!customerPost || !staffRead || !staffUpdate) {
    throw new Error(`ZAP session does not contain both Playwright workflows: customer POST=${customerPost}, staff GET=${staffRead}, staff PATCH=${staffUpdate}`);
  }

  const groups = new Map();
  for (const alert of alertResult.alerts) {
    const url = new URL(alert.url);
    const component = componentsByPort.get(url.port);
    if (!component) continue;

    const key = `${alert.risk}:${alert.alert}`;
    if (!groups.has(key)) {
      groups.set(key, {
        alert: alert.alert,
        risk: alert.risk,
        count: 0,
        components: new Set(),
        paths: new Set(),
        recommendation: alert.solution,
      });
    }

    const group = groups.get(key);
    group.count += 1;
    group.components.add(component);
    group.paths.add(`${component}${sanitizePath(url.pathname)}`);
  }

  const findings = [...groups.values()]
    .map((group) => ({
      alert: group.alert,
      risk: group.risk,
      instances: group.count,
      components: [...group.components].sort((a, b) => a.localeCompare(b)),
      affectedPathCount: group.paths.size,
      representativePaths: [...group.paths].sort((a, b) => a.localeCompare(b)).slice(0, 5),
      recommendation: group.recommendation,
    }))
    .sort((a, b) => a.risk.localeCompare(b.risk) || a.alert.localeCompare(b.alert));

  const report = {
    generatedAt: new Date().toISOString(),
    tool: { name: 'OWASP ZAP', version: versionResult.version },
    mode: 'Passive only; no active scan was run.',
    scope: ['local API on port 3000', 'local admin UI on port 5173', 'local storefront on port 5174'],
    workflows: ['customer reservation creation', 'staff reservation confirmation'],
    workflowTraffic: {
      customerReservation: { observedRequests: traffic.customerReservation.length, methods: [...new Set(traffic.customerReservation.map((item) => item.method))].sort(), creationPostObserved: customerPost },
      staffReservationManagement: { observedRequests: traffic.staffReservationManagement.length, methods: [...new Set(traffic.staffReservationManagement.map((item) => item.method))].sort(), listReadObserved: staffRead, updatePatchObserved: staffUpdate },
    },
    passiveQueueAtCapture: queuedRecords,
    totalRawAlerts: alertResult.alerts.length,
    distinctFindings: findings.length,
    findings,
    sanitization: 'URLs are reduced to local component and path; query values and request/response evidence are omitted.',
  };

  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  const rawWorkflowReport = {
    generatedAt: report.generatedAt,
    tool: report.tool,
    mode: report.mode,
    scope: report.scope,
    workflowTraffic: traffic,
    passiveQueueAtCapture: queuedRecords,
    rawAlertCount: alertResult.alerts.length,
    rawAlerts: alertResult.alerts.map(({ evidence, url, ...alert }) => ({
      ...alert,
      url: (() => { const parsed = new URL(url); return `${parsed.origin}${sanitizePath(parsed.pathname)}`; })(),
      evidence: evidence ? '[redacted; raw ZAP finding metadata retained without request-derived values]' : evidence,
    })),
    redactions: ['Request headers and bodies are not exported; this prevents synthetic bearer credentials from being retained.', 'Alert URL query strings and request-derived evidence values are redacted.'],
  };
  fs.mkdirSync(path.dirname(workflowEvidencePath), { recursive: true });
  fs.writeFileSync(workflowEvidencePath, `${JSON.stringify(rawWorkflowReport, null, 2)}\n`);
  console.log(`Saved ${report.totalRawAlerts} passive alerts across ${findings.length} finding groups to ${reportPath}`);
}

main().catch(() => {
  process.exitCode = 1;
});
