const crypto = require('crypto');

function makeId(prefix = 'c') {
  return prefix + '-' + crypto.randomBytes(4).toString('hex');
}

function nowIso() {
  return new Date().toISOString();
}

function cleanString(v, max = 500) {
  return String(v ?? '').trim().slice(0, max);
}

function cleanText(v, max = 5000) {
  return String(v ?? '').trim().slice(0, max);
}

function cleanOptionalString(v, max = 500) {
  const s = cleanString(v, max);
  return s;
}

function isHttpsUrl(value) {
  try {
    const u = new URL(String(value));
    return u.protocol === 'https:';
  } catch {
    return false;
  }
}

function cleanUrl(v) {
  const s = String(v ?? '').trim();
  if (!s) return '';
  return isHttpsUrl(s) ? s : '';
}

function cleanSlug(input) {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/['"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
}

function isValidSlug(slug) {
  return typeof slug === 'string' && slug.length >= 1 && slug.length <= 120 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

function cleanBool(v, def = false) {
  if (typeof v === 'boolean') return v;
  if (v === 'true') return true;
  if (v === 'false') return false;
  return def;
}

function cleanInt(v, def = 0, min = 0, max = 999999) {
  const n = Number(v);
  if (!Number.isFinite(n)) return def;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function cleanEnum(v, allowed, def) {
  const s = String(v ?? '').trim();
  return allowed.includes(s) ? s : def;
}

function cleanStringArray(v, { maxItems = 20, maxLen = 100 } = {}) {
  if (!Array.isArray(v)) return [];
  const out = [];
  const seen = new Set();
  for (const item of v) {
    const s = cleanString(item, maxLen);
    if (!s) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
    if (out.length >= maxItems) break;
  }
  return out;
}

function cleanStatus(v, def = 'draft') {
  return cleanEnum(v, ['draft', 'published'], def);
}

function audit(data, { actor, action, collection, entityId, summary }) {
  data.auditLog = data.auditLog || [];
  data.auditLog.unshift({
    id: makeId('audit'),
    createdAt: nowIso(),
    actorId: actor?.id || '',
    actorName: actor?.name || '',
    actorRole: actor?.role || '',
    action: cleanString(action, 40),
    collection: cleanString(collection, 60),
    entityId: cleanString(entityId, 100),
    summary: cleanString(summary, 200),
  });
  if (data.auditLog.length > 500) data.auditLog.length = 500;
}

function safeUserSummary(user) {
  if (!user) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

module.exports = {
  makeId,
  nowIso,
  cleanString,
  cleanText,
  cleanOptionalString,
  isHttpsUrl,
  cleanUrl,
  cleanSlug,
  isValidSlug,
  cleanBool,
  cleanInt,
  cleanEnum,
  cleanStringArray,
  cleanStatus,
  audit,
  safeUserSummary,
};
