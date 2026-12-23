#!/usr/bin/env node
/**
 * SSL/TLS certificate check for EV Academy hosts.
 * Usage:
 *   node scripts/check-ssl.mjs
 *   HOSTS=ev-academy-1fed.vercel.app,ev-academy-backend.onrender.com node scripts/check-ssl.mjs
 *   node scripts/check-ssl.mjs --hosts ev-academy-1fed.vercel.app,ev-academy-backend.onrender.com --min-days 14
 *   node scripts/check-ssl.mjs --post-status (POSTs summary to BACKEND_URL/api/reports/ssl/status with REPORT_CRON_SECRET)
 * Exits non-zero when any host is invalid or below min-days.
 */
import tls from 'node:tls';

function arg(name, fallback = null) {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  return process.argv[i + 1] ?? fallback;
}
function has(name) { return process.argv.includes(`--${name}`); }

const hostsArg = arg('hosts', process.env.HOSTS || 'ev-academy-1fed.vercel.app,ev-academy-backend.onrender.com');
const minDays = Number(arg('min-days', process.env.MIN_DAYS || '14'));
const hosts = hostsArg.split(',').map(s => s.trim()).filter(Boolean);

function checkHost(hostname) {
  return new Promise((resolve) => {
    const socket = tls.connect({ host: hostname, port: 443, servername: hostname, timeout: 10000 }, () => {
      try {
        const cert = socket.getPeerCertificate();
        const authorized = socket.authorized;
        const authError = socket.authorizationError || null;
        const validFrom = cert.valid_from ? new Date(cert.valid_from) : null;
        const validTo = cert.valid_to ? new Date(cert.valid_to) : null;
        const daysLeft = validTo ? (validTo.getTime() - Date.now()) / 86400000 : null;
        const subjectCN = cert.subject?.CN || null;
        const issuer = cert.issuer?.O || cert.issuer?.CN || null;
        const sans = (cert.subjectaltname || '').split(',').map(s => s.trim().replace(/^DNS:/i, '')).filter(Boolean);
        const hostMatches = sans.length ? sans.some(s => s === hostname || (s.startsWith('*.') && hostname.endsWith(s.slice(1)))) : subjectCN === hostname;
        const protocol = socket.getProtocol();
        socket.end();
        const ok = authorized && hostMatches && daysLeft !== null && daysLeft >= minDays;
        resolve({
          host: hostname,
          ok,
          authorized,
          authError: authError ? String(authError) : null,
          hostMatches,
          subjectCN,
          issuer,
          validFrom: validFrom?.toISOString() || null,
          validTo: validTo?.toISOString() || null,
          daysLeft: daysLeft === null ? null : Math.floor(daysLeft),
          protocol,
          sansCount: sans.length,
        });
      } catch (e) {
        socket.destroy();
        resolve({ host: hostname, ok: false, error: e.message });
      }
    });
    socket.on('timeout', () => { socket.destroy(); resolve({ host: hostname, ok: false, error: 'timeout' }); });
    socket.on('error', (e) => resolve({ host: hostname, ok: false, error: e.message }));
  });
}

async function postStatus(results) {
  const backendUrl = (process.env.BACKEND_URL || '').replace(/\/$/, '');
  const secret = process.env.REPORT_CRON_SECRET;
  if (!backendUrl || !secret) {
    console.log('STATUS_POST_SKIPPED (BACKEND_URL or REPORT_CRON_SECRET not set)');
    return;
  }
  const res = await fetch(`${backendUrl}/api/reports/ssl/status`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-cron-secret': secret },
    body: JSON.stringify({ ok: results.every(r => r.ok), results }),
  });
  console.log(`STATUS_POST status=${res.status}`);
}

async function main() {
  if (hosts.length === 0) { console.error('No hosts provided.'); process.exit(2); }
  console.log(`SSL CHECK (min days: ${minDays})`);
  const results = [];
  for (const host of hosts) {
    const r = await checkHost(host);
    results.push(r);
    const status = r.ok ? 'PASS' : 'FAIL';
    console.log(`${status}  ${host}`);
    console.log(`      issuer=${r.issuer || '-'} validFrom=${r.validFrom || '-'} validTo=${r.validTo || '-'} daysLeft=${r.daysLeft ?? '-'} protocol=${r.protocol || '-'} hostMatches=${r.hostMatches} authorized=${r.authorized}`);
    if (r.error) console.log(`      error=${r.error}`);
    if (r.authError) console.log(`      authError=${r.authError}`);
  }
  if (has('post-status')) await postStatus(results);
  const failed = results.filter(r => !r.ok);
  console.log(`SUMMARY: ${results.length - failed.length} passed, ${failed.length} failed`);
  if (failed.length) process.exit(1);
}

main().catch(e => { console.error(e); process.exit(1); });
