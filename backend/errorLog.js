const crypto = require('crypto');
const db = require('./db');

function scrub(str) {
  let s = String(str || '').slice(0, 1000);
  // emails
  s = s.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig, '[email]');
  // bearer tokens / long hex/jwt-ish
  s = s.replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/g, 'Bearer [redacted]');
  s = s.replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9._-]{10,}\.[A-Za-z0-9._-]{10,}/g, '[jwt]');
  // long numbers (possible phones/ids) - keep short numbers
  s = s.replace(/\b\d{6,}\b/g, '[number]');
  return s.slice(0, 500);
}

function logError({ source = 'backend', route = '', message = '', stack = '', status = 500, requestId = '' }) {
  try {
    const data = db.read();
    data.errorLogs = data.errorLogs || [];
    const cleanRoute = String(route || '').split('?')[0].split('#')[0].slice(0, 200);
    const cleanMessage = scrub(message);
    const cleanStack = scrub(stack).split('\n').slice(0, 4).join('\n');
    const fingerprint = crypto.createHash('sha1').update(`${source}|${cleanRoute}|${cleanMessage}`).digest('hex').slice(0, 16);
    const now = new Date().toISOString();
    const existing = data.errorLogs.find(e => e.fingerprint === fingerprint);
    if (existing) {
      existing.count = (existing.count || 1) + 1;
      existing.lastSeen = now;
      existing.status = status;
      if (requestId) existing.requestId = scrub(requestId).slice(0, 120);
    } else {
      data.errorLogs.unshift({ id: 'err-' + crypto.randomBytes(4).toString('hex'), fingerprint, source, route: cleanRoute, message: cleanMessage, stack: cleanStack, status, requestId: scrub(requestId).slice(0, 120), count: 1, createdAt: now, lastSeen: now, resolved: false });
    }
    // keep 30 days
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    data.errorLogs = data.errorLogs.filter(e => new Date(e.lastSeen || e.createdAt || 0).getTime() >= cutoff).slice(0, 500);
    db.write(data);
  } catch (e) {
    // never break the request because logging failed
    console.error('[errorLog] failed:', e.message);
  }
}

module.exports = { logError, scrub };
