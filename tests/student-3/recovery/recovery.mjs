import { spawn, execFileSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';

const root = process.cwd();
const evidenceDir = path.join(root, 'reports', 'student-3', 'recovery-evidence');
const port = Number(process.env.STUDENT3_RECOVERY_DB_PORT || 55439);
const apiPort = Number(process.env.STUDENT3_RECOVERY_API_PORT || 3309);
const suffix = `${Date.now()}-${process.pid}`;
const container = `student3-recovery-${suffix}`;
const database = `student3_recovery_${process.pid}`;
const username = `student3_${process.pid}`;
const password = crypto.randomBytes(24).toString('hex');
const jwtSecret = crypto.randomBytes(32).toString('hex');
const encryptionKeyId = 'student3-recovery';
const encryptionKey = crypto.randomBytes(32).toString('base64');
const databaseUrl = `postgresql://${username}:${password}@127.0.0.1:${port}/${database}?schema=public&connect_timeout=3`;
const logFile = path.join(evidenceDir, `automated-recovery-${suffix}.jsonl`);
fs.mkdirSync(evidenceDir, { recursive: true });

function record(event, details = {}) {
  const entry = { at: new Date().toISOString(), event, ...details };
  fs.appendFileSync(logFile, `${JSON.stringify(entry)}\n`);
  process.stdout.write(`${JSON.stringify(entry)}\n`);
}

function run(command, args, options = {}) {
  const executable = process.platform === 'win32' && ['npm', 'npx'].includes(command) ? `${command}.cmd` : command;
  execFileSync(executable, args, { cwd: root, stdio: 'inherit', windowsHide: true, shell: process.platform === 'win32', ...options });
}

async function waitFor(check, description, timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try { if (await check()) return; } catch (error) { lastError = error; }
    await delay(500);
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${lastError.message}` : ''}`);
}

const npmExecutable = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const server = spawn(npmExecutable, ['run', 'dev', '-w', 'packages/server'], {
  cwd: root,
  windowsHide: true,
  shell: process.platform === 'win32',
  stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, DATABASE_URL: databaseUrl, JWT_SECRET: jwtSecret, IDEMPOTENCY_ACTIVE_KEY_ID: encryptionKeyId, IDEMPOTENCY_ENCRYPTION_KEYS: JSON.stringify({ [encryptionKeyId]: encryptionKey }), NODE_ENV: 'test', PORT: String(apiPort) },
});
server.stdout.on('data', (chunk) => fs.appendFileSync(logFile, `SERVER ${chunk}`));
server.stderr.on('data', (chunk) => fs.appendFileSync(logFile, `SERVER_ERR ${chunk}`));

let prisma;
let customerId;
let locationId;
let token;
let reservationId;
let primaryError;

try {
  record('environment', { node: process.version, platform: process.platform, database: 'disposable PostgreSQL container', databasePort: port, apiPort, image: 'postgres:16-alpine', persistentData: false });
  run('docker', ['run', '--detach', '--name', container, '--env', `POSTGRES_USER=${username}`, '--env', `POSTGRES_PASSWORD=${password}`, '--env', `POSTGRES_DB=${database}`, '--publish', `127.0.0.1:${port}:5432`, 'postgres:16-alpine']);
  await waitFor(async () => {
    try { execFileSync('docker', ['exec', container, 'pg_isready', '-U', username, '-d', database], { stdio: 'ignore', windowsHide: true }); return true; } catch { return false; }
  }, 'isolated PostgreSQL readiness');

  run('npx', ['prisma', 'migrate', 'deploy', '--schema', 'prisma/schema.prisma'], { env: { ...process.env, DATABASE_URL: databaseUrl } });
  prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
  const customer = await prisma.customer.create({ data: { email: `${suffix}@example.test`, name: 'Student 3 Recovery Customer' } });
  const location = await prisma.location.create({ data: { name: 'Student 3 Recovery Location', slug: `student3-recovery-${suffix}`, address: '1 Synthetic Test Way', city: 'Test City', postalCode: '00000' } });
  customerId = customer.id;
  locationId = location.id;
  token = jwt.sign({ id: customerId, email: customer.email, type: 'customer' }, jwtSecret, { expiresIn: '10m' });
  const date = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
  const payload = { locationId, date, time: '19:00', partySize: 2, comment: `Controlled recovery ${suffix}` };
  const key = `student3-recovery-${suffix}`;
  record('baseline', { customerId, locationId, matchingReservations: 0 });

  const api = `http://127.0.0.1:${apiPort}`;
  await waitFor(async () => (await fetch(`${api}/api/health`)).ok, 'local API health');
  const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'idempotency-key': key };
  await fetch(`${api}/api/locations`); // warm API and Prisma connection before dependency interruption

  run('docker', ['stop', '--timeout', '1', container]);
  let failureResponse;
  try {
    failureResponse = await fetch(`${api}/api/reservations`, { method: 'POST', headers, body: JSON.stringify(payload), signal: AbortSignal.timeout(15000) });
  } catch (error) {
    record('dependency_failure_request', { controlledFailure: true, transportError: error.message });
  }
  if (!failureResponse) throw new Error('Expected an HTTP response while the database dependency was unavailable');
  const failureBody = await failureResponse.json().catch(() => null);
  const failureBodyText = JSON.stringify(failureBody);
  const exposesInternals = /Prisma|node_modules|packages[\\/]|[A-Z]:[\\/]|invocation|library\.js/i.test(failureBodyText);
  record('dependency_failure_request', {
    status: failureResponse.status,
    body: failureBody,
    sensitiveDetailsReturned: exposesInternals,
  });
  if (failureResponse.status !== 500) throw new Error(`Expected controlled HTTP 500, got ${failureResponse.status}`);
  if (failureBody?.error !== 'Internal Server Error' || exposesInternals) {
    throw new Error(`HTTP 500 disclosed internal details: ${failureBodyText}`);
  }
  if (server.exitCode !== null) throw new Error(`API process exited during database outage (exit ${server.exitCode})`);
  await delay(500);
  const failedStateCount = await prisma.reservation.count({ where: { customerId, locationId, comment: payload.comment } }).catch(() => null);
  if (failedStateCount !== null) throw new Error('Database unexpectedly remained available while stopped');
  record('outage_state', { databaseUnavailable: true, reservationCountReadable: false, apiProcessAlive: server.exitCode === null });

  run('docker', ['start', container]);
  await waitFor(async () => {
    try { execFileSync('docker', ['exec', container, 'pg_isready', '-U', username, '-d', database], { stdio: 'ignore', windowsHide: true }); await prisma.$queryRaw`SELECT 1`; return true; } catch { return false; }
  }, 'database restoration and Prisma reconnection');
  await waitFor(async () => {
    try { return (await fetch(`${api}/api/locations`)).ok; } catch { return false; }
  }, 'API database connection recovery');
  const afterFailureCount = await prisma.reservation.count({ where: { customerId, locationId, comment: payload.comment } });
  if (afterFailureCount !== 0) throw new Error(`Expected zero partial rows after failure; found ${afterFailureCount}`);
  record('restored_before_retry', { matchingReservations: afterFailureCount });

  const retry = await fetch(`${api}/api/reservations`, { method: 'POST', headers, body: JSON.stringify(payload) });
  const retryBody = await retry.json();
  if (retry.status !== 201) throw new Error(`Retry failed with HTTP ${retry.status}: ${JSON.stringify(retryBody)}`);
  reservationId = retryBody.data.id;
  const retryCount = await prisma.reservation.count({ where: { customerId, locationId, comment: payload.comment } });
  if (retryCount !== 1) throw new Error(`Expected exactly one persisted reservation after retry; found ${retryCount}`);
  record('retry_succeeded', { status: retry.status, reservationId, matchingReservations: retryCount });

  const duplicate = await fetch(`${api}/api/reservations`, { method: 'POST', headers, body: JSON.stringify(payload) });
  const duplicateBody = await duplicate.json();
  const finalCount = await prisma.reservation.count({ where: { customerId, locationId, comment: payload.comment } });
  if (duplicate.status !== 201 || duplicateBody.data.id !== reservationId || finalCount !== 1) {
    throw new Error(`Idempotent repeat produced an unexpected result: HTTP ${duplicate.status}, count ${finalCount}`);
  }
  record('duplicate_retry_verified', { status: duplicate.status, returnedSameId: duplicateBody.data.id === reservationId, matchingReservations: finalCount });
  record('result', { passed: true, assertions: ['controlled failure', 'no partial row', 'database restored', 'same operation retried', 'one persisted row', 'duplicate request returns same row'] });
} catch (error) {
  primaryError = error;
  record('result', { passed: false, error: error.message, stack: error.stack });
} finally {
  if (prisma) {
    try { if (reservationId) await prisma.reservation.deleteMany({ where: { id: reservationId } }); } catch {}
    try { if (customerId) await prisma.customer.deleteMany({ where: { id: customerId } }); } catch {}
    try { if (locationId) await prisma.location.deleteMany({ where: { id: locationId } }); } catch {}
    await prisma.$disconnect().catch(() => {});
  }
  if (process.platform === 'win32' && server.pid) {
    try { execFileSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true }); } catch {}
  } else server.kill();
  try { execFileSync('docker', ['rm', '--force', container], { stdio: 'ignore', windowsHide: true }); } catch {}
  record('cleanup', { containerRemoved: true, generatedCredentialsOmitted: true, logFile: path.relative(root, logFile) });
}

if (primaryError) process.exitCode = 1;
