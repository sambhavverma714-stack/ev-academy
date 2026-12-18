const express = require('express');
const db = require('../db');
const { authRequired } = require('../middleware/auth');
const { requirePermission } = require('../middleware/permissions');
const { rateLimit } = require('../middleware/rateLimit');
const { makeId, nowIso, cleanString, cleanText, cleanUrl, cleanSlug, isValidSlug, cleanBool, cleanInt, cleanEnum, cleanStringArray, cleanStatus, audit } = require('../cms');

const router = express.Router();
router.use(authRequired);
router.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 300 }));

function can(req, permission) {
  const { hasPermission } = require('../middleware/permissions');
  return hasPermission(req.user?.role, permission);
}
function ensure(req, res, permission) {
  if (can(req, permission)) return true;
  res.status(403).json({ error: 'You do not have permission to do this.' });
  return false;
}

async function triggerRevalidate(tags) {
  const frontendUrl = String(process.env.FRONTEND_URL || '').replace(/\/+$/, '');
  const secret = process.env.REVALIDATE_SECRET;
  if (!frontendUrl || !secret) return;
  try {
    await fetch(`${frontendUrl}/api/revalidate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-revalidate-secret': secret },
      body: JSON.stringify({ tags }),
      signal: AbortSignal.timeout(8000),
    });
  } catch (err) {
    console.warn('[cms] revalidate failed:', err.message);
  }
}

// ---------- Settings ----------
const DEFAULT_SETTINGS = {
  companyName: 'EV Academy',
  legalName: 'FIRSTRICOZ PRIVATE LIMITED',
  cin: 'U72900DL2021PTC384199',
  tagline: 'Connecting Audience',
  shortDescription: '',
  productFactoryDescription: '',
  mission: '',
  vision: '',
  usps: [],
  journey: '',
  address: { line1: '', line2: '', city: '', state: '', postalCode: '', country: '' },
  phone: '',
  email: '',
  supportHours: '',
  socialLinks: { website: 'https://innovation.ricoz.in', linkedin: '', x: '', instagram: '', youtube: '' },
  mapUrl: '',
  builtByCreditEnabled: false,
  builtByName: 'Ricoz Innovation',
  builtByUrl: 'https://innovation.ricoz.in',
  seo: { titleTemplate: '%s · EV Academy', defaultDescription: '' },
  announcement: { enabled: false, text: '', link: '', startDate: '', endDate: '' },
};

function normalizeSettings(input, existing) {
  const s = existing || DEFAULT_SETTINGS;
  const src = input || {};
  const addressSrc = src.address || {};
  const socialSrc = src.socialLinks || {};
  const seoSrc = src.seo || {};
  const annSrc = src.announcement || {};
  return {
    companyName: cleanString(src.companyName ?? s.companyName, 120),
    legalName: cleanString(src.legalName ?? s.legalName, 160),
    cin: cleanString(src.cin ?? s.cin, 40),
    tagline: cleanString(src.tagline ?? s.tagline, 120),
    shortDescription: cleanText(src.shortDescription ?? s.shortDescription, 2000),
    productFactoryDescription: cleanText(src.productFactoryDescription ?? s.productFactoryDescription, 2000),
    mission: cleanText(src.mission ?? s.mission, 2000),
    vision: cleanText(src.vision ?? s.vision, 2000),
    usps: cleanStringArray(src.usps ?? s.usps, { maxItems: 12, maxLen: 160 }),
    journey: cleanText(src.journey ?? s.journey, 4000),
    address: {
      line1: cleanString(addressSrc.line1 ?? s.address?.line1, 200),
      line2: cleanString(addressSrc.line2 ?? s.address?.line2, 200),
      city: cleanString(addressSrc.city ?? s.address?.city, 80),
      state: cleanString(addressSrc.state ?? s.address?.state, 80),
      postalCode: cleanString(addressSrc.postalCode ?? s.address?.postalCode, 20),
      country: cleanString(addressSrc.country ?? s.address?.country, 80),
    },
    phone: cleanString(src.phone ?? s.phone, 40),
    email: cleanString(src.email ?? s.email, 120),
    supportHours: cleanString(src.supportHours ?? s.supportHours, 120),
    socialLinks: {
      website: cleanUrl(socialSrc.website ?? s.socialLinks?.website) || cleanString(socialSrc.website ?? s.socialLinks?.website, 200),
      linkedin: cleanUrl(socialSrc.linkedin ?? s.socialLinks?.linkedin),
      x: cleanUrl(socialSrc.x ?? s.socialLinks?.x),
      instagram: cleanUrl(socialSrc.instagram ?? s.socialLinks?.instagram),
      youtube: cleanUrl(socialSrc.youtube ?? s.socialLinks?.youtube),
    },
    mapUrl: cleanUrl(src.mapUrl ?? s.mapUrl),
    builtByCreditEnabled: cleanBool(src.builtByCreditEnabled ?? s.builtByCreditEnabled, false),
    builtByName: cleanString(src.builtByName ?? s.builtByName, 120),
    builtByUrl: cleanUrl(src.builtByUrl ?? s.builtByUrl),
    seo: {
      titleTemplate: cleanString(seoSrc.titleTemplate ?? s.seo?.titleTemplate, 120) || '%s · EV Academy',
      defaultDescription: cleanText(seoSrc.defaultDescription ?? s.seo?.defaultDescription, 300),
    },
    announcement: {
      enabled: cleanBool(annSrc.enabled ?? s.announcement?.enabled, false),
      text: cleanString(annSrc.text ?? s.announcement?.text, 200),
      link: cleanString(annSrc.link ?? s.announcement?.link, 300),
      startDate: cleanString(annSrc.startDate ?? s.announcement?.startDate, 40),
      endDate: cleanString(annSrc.endDate ?? s.announcement?.endDate, 40),
    },
  };
}

router.get('/settings', (req, res) => {
  const { hasPermission } = require('../middleware/permissions');
  const role = req.user?.role;
  if (!(hasPermission(role, 'settings.read') || hasPermission(role, 'pages.manage') || role === 'admin')) {
    return res.status(403).json({ error: 'You do not have permission to do this.' });
  }
  const data = db.read();
  res.json({ settings: data.siteSettings || DEFAULT_SETTINGS });
});

router.put('/settings', (req, res) => {
  if (!ensure(req, res, 'pages.manage')) return; // admin/editor? actually admin only is better
  // Only admin can change settings
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Only admins can change site settings.' });
  const data = db.read();
  const before = data.siteSettings || DEFAULT_SETTINGS;
  data.siteSettings = normalizeSettings(req.body || {}, before);
  audit(data, { actor: req.user, action: 'update', collection: 'siteSettings', entityId: 'site-settings', summary: 'Updated site settings' });
  db.write(data);
  triggerRevalidate(['cms', 'settings']);
  res.json({ settings: data.siteSettings });
});

// ---------- Generic collection CRUD ----------
function listCollection(collection, permission) {
  return (req, res) => {
    if (!ensure(req, res, permission)) return;
    const data = db.read();
    const items = [...(data[collection] || [])].sort((a,b) => (a.order ?? 0) - (b.order ?? 0) || String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
    res.json({ items });
  };
}

function getCollectionItem(collection, permission) {
  return (req, res) => {
    if (!ensure(req, res, permission)) return;
    const data = db.read();
    const item = (data[collection] || []).find(x => x.id === req.params.id);
    if (!item) return res.status(404).json({ error: 'Not found' });
    res.json({ item });
  };
}

function deleteCollectionItem(collection, permission, tag) {
  return (req, res) => {
    if (!ensure(req, res, permission)) return;
    const data = db.read();
    const arr = data[collection] || [];
    const idx = arr.findIndex(x => x.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Not found' });
    const [removed] = arr.splice(idx, 1);
    audit(data, { actor: req.user, action: 'delete', collection, entityId: removed.id, summary: `Deleted ${collection} item` });
    db.write(data);
    triggerRevalidate([tag, 'cms']);
    res.json({ ok: true });
  };
}

function normalizeService(body, existing) {
  const b = body || {}; const e = existing || {};
  const title = cleanString(b.title ?? e.title, 120);
  const slug = cleanSlug(b.slug ?? e.slug ?? title);
  return {
    title,
    slug,
    summary: cleanText(b.summary ?? e.summary, 400),
    description: cleanText(b.description ?? e.description, 20000),
    features: cleanStringArray(b.features ?? e.features, { maxItems: 20, maxLen: 200 }),
    priceLabel: cleanString(b.priceLabel ?? e.priceLabel, 80),
    imageUrl: cleanUrl(b.imageUrl ?? e.imageUrl) || (String(b.imageUrl ?? e.imageUrl ?? '').startsWith('/') ? cleanString(b.imageUrl ?? e.imageUrl, 500) : ''),
    imageAlt: cleanString(b.imageAlt ?? e.imageAlt, 160),
    order: cleanInt(b.order ?? e.order, 0, 0, 9999),
    status: cleanStatus(b.status ?? e.status, 'draft'),
    seoTitle: cleanString(b.seoTitle ?? e.seoTitle, 70),
    seoDescription: cleanString(b.seoDescription ?? e.seoDescription, 160),
  };
}

function normalizePartner(body, existing) {
  const b = body || {}; const e = existing || {};
  return {
    name: cleanString(b.name ?? e.name, 120),
    type: cleanEnum(b.type ?? e.type, ['client','partner','alliance'], 'partner'),
    logoUrl: cleanUrl(b.logoUrl ?? e.logoUrl) || (String(b.logoUrl ?? e.logoUrl ?? '').startsWith('/') ? cleanString(b.logoUrl ?? e.logoUrl, 500) : ''),
    logoAlt: cleanString(b.logoAlt ?? e.logoAlt, 160),
    website: cleanUrl(b.website ?? e.website),
    description: cleanText(b.description ?? e.description, 1000),
    order: cleanInt(b.order ?? e.order, 0, 0, 9999),
    status: cleanStatus(b.status ?? e.status, 'draft'),
  };
}

function normalizeTestimonial(body, existing) {
  const b = body || {}; const e = existing || {};
  const ratingRaw = b.rating ?? e.rating;
  const rating = (ratingRaw === '' || ratingRaw === null || ratingRaw === undefined) ? null : cleanInt(ratingRaw, 5, 1, 5);
  return {
    name: cleanString(b.name ?? e.name, 120),
    role: cleanString(b.role ?? e.role, 120),
    company: cleanString(b.company ?? e.company, 120),
    photoUrl: cleanUrl(b.photoUrl ?? e.photoUrl) || (String(b.photoUrl ?? e.photoUrl ?? '').startsWith('/') ? cleanString(b.photoUrl ?? e.photoUrl, 500) : ''),
    photoAlt: cleanString(b.photoAlt ?? e.photoAlt, 160),
    quote: cleanText(b.quote ?? e.quote, 1200),
    story: cleanText(b.story ?? e.story, 8000),
    rating,
    source: cleanString(b.source ?? e.source, 200),
    permissionConfirmed: cleanBool(b.permissionConfirmed ?? e.permissionConfirmed, false),
    order: cleanInt(b.order ?? e.order, 0, 0, 9999),
    status: cleanStatus(b.status ?? e.status, 'draft'),
  };
}

function normalizeFaq(body, existing) {
  const b = body || {}; const e = existing || {};
  return {
    question: cleanText(b.question ?? e.question, 300),
    answer: cleanText(b.answer ?? e.answer, 2000),
    category: cleanString(b.category ?? e.category, 60) || 'General',
    order: cleanInt(b.order ?? e.order, 0, 0, 9999),
    status: cleanStatus(b.status ?? e.status, 'draft'),
  };
}

function normalizeTeamMember(body, existing) {
  const b = body || {}; const e = existing || {};
  return {
    name: cleanString(b.name ?? e.name, 120),
    role: cleanString(b.role ?? e.role, 120),
    bio: cleanText(b.bio ?? e.bio, 2000),
    photoUrl: cleanUrl(b.photoUrl ?? e.photoUrl) || (String(b.photoUrl ?? e.photoUrl ?? '').startsWith('/') ? cleanString(b.photoUrl ?? e.photoUrl, 500) : ''),
    photoAlt: cleanString(b.photoAlt ?? e.photoAlt, 160),
    linkedin: cleanUrl(b.linkedin ?? e.linkedin),
    email: cleanString(b.email ?? e.email, 120),
    order: cleanInt(b.order ?? e.order, 0, 0, 9999),
    status: cleanStatus(b.status ?? e.status, 'draft'),
  };
}

function normalizeMilestone(body, existing) {
  const b = body || {}; const e = existing || {};
  return {
    year: cleanString(b.year ?? e.year, 20),
    title: cleanString(b.title ?? e.title, 160),
    description: cleanText(b.description ?? e.description, 1000),
    order: cleanInt(b.order ?? e.order, 0, 0, 9999),
    status: cleanStatus(b.status ?? e.status, 'draft'),
  };
}

function normalizeAchievement(body, existing) {
  const b = body || {}; const e = existing || {};
  return {
    title: cleanString(b.title ?? e.title, 160),
    description: cleanText(b.description ?? e.description, 1000),
    year: cleanString(b.year ?? e.year, 20),
    order: cleanInt(b.order ?? e.order, 0, 0, 9999),
    status: cleanStatus(b.status ?? e.status, 'draft'),
  };
}

function normalizeJob(body, existing) {
  const b = body || {}; const e = existing || {};
  const title = cleanString(b.title ?? e.title, 120);
  const slug = cleanSlug(b.slug ?? e.slug ?? title);
  return {
    title,
    slug,
    type: cleanEnum(b.type ?? e.type, ['full-time','part-time','internship','contract'], 'full-time'),
    location: cleanString(b.location ?? e.location, 120),
    department: cleanString(b.department ?? e.department, 120),
    summary: cleanText(b.summary ?? e.summary, 400),
    description: cleanText(b.description ?? e.description, 20000),
    requirements: cleanText(b.requirements ?? e.requirements, 20000),
    howToApply: cleanText(b.howToApply ?? e.howToApply, 2000),
    closingDate: cleanString(b.closingDate ?? e.closingDate, 40) || null,
    order: cleanInt(b.order ?? e.order, 0, 0, 9999),
    status: cleanStatus(b.status ?? e.status, 'draft'),
    seoTitle: cleanString(b.seoTitle ?? e.seoTitle, 70),
    seoDescription: cleanString(b.seoDescription ?? e.seoDescription, 160),
  };
}

function ensureSlugUnique(data, collection, slug, excludeId) {
  return !(data[collection] || []).some(x => x.slug === slug && x.id !== excludeId);
}

function upsertFactory({ collection, permission, tag, normalize, requireSlug }) {
  return {
    list: listCollection(collection, permission),
    get: getCollectionItem(collection, permission),
    remove: deleteCollectionItem(collection, permission, tag),
    create: (req, res) => {
      if (!ensure(req, res, permission)) return;
      const data = db.read();
      const normalized = normalize(req.body || {}, null);
      if (requireSlug) {
        if (!normalized.slug || !isValidSlug(normalized.slug)) return res.status(400).json({ error: 'A valid slug is required.' });
        if (!ensureSlugUnique(data, collection, normalized.slug, null)) return res.status(409).json({ error: 'This slug is already in use.' });
      }
      if (Object.prototype.hasOwnProperty.call(normalized, 'title') && !normalized.title) return res.status(400).json({ error: 'Title is required.' });
      if (Object.prototype.hasOwnProperty.call(normalized, 'name') && !normalized.name) return res.status(400).json({ error: 'Name is required.' });
      if (Object.prototype.hasOwnProperty.call(normalized, 'question') && !normalized.question) return res.status(400).json({ error: 'Question is required.' });
      if (Object.prototype.hasOwnProperty.call(normalized, 'quote') && !normalized.quote) return res.status(400).json({ error: 'Quote is required.' });
      const now = nowIso();
      const item = { id: makeId(collection.slice(0, 3)), ...normalized, createdAt: now, updatedAt: now, createdBy: req.user.id, updatedBy: req.user.id };
      data[collection] = data[collection] || [];
      data[collection].push(item);
      audit(data, { actor: req.user, action: 'create', collection, entityId: item.id, summary: `Created ${collection} item` });
      db.write(data);
      triggerRevalidate([tag, 'cms']);
      res.status(201).json({ item });
    },
    update: (req, res) => {
      if (!ensure(req, res, permission)) return;
      const data = db.read();
      const arr = data[collection] || [];
      const idx = arr.findIndex(x => x.id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'Not found' });
      const normalized = normalize(req.body || {}, arr[idx]);
      if (requireSlug) {
        if (!normalized.slug || !isValidSlug(normalized.slug)) return res.status(400).json({ error: 'A valid slug is required.' });
        if (!ensureSlugUnique(data, collection, normalized.slug, arr[idx].id)) return res.status(409).json({ error: 'This slug is already in use.' });
      }
      if (Object.prototype.hasOwnProperty.call(normalized, 'title') && !normalized.title) return res.status(400).json({ error: 'Title is required.' });
      if (Object.prototype.hasOwnProperty.call(normalized, 'name') && !normalized.name) return res.status(400).json({ error: 'Name is required.' });
      if (Object.prototype.hasOwnProperty.call(normalized, 'question') && !normalized.question) return res.status(400).json({ error: 'Question is required.' });
      if (Object.prototype.hasOwnProperty.call(normalized, 'quote') && !normalized.quote) return res.status(400).json({ error: 'Quote is required.' });
      arr[idx] = { ...arr[idx], ...normalized, updatedAt: nowIso(), updatedBy: req.user.id };
      audit(data, { actor: req.user, action: 'update', collection, entityId: arr[idx].id, summary: `Updated ${collection} item` });
      db.write(data);
      triggerRevalidate([tag, 'cms']);
      res.json({ item: arr[idx] });
    },
  };
}

function mountCrud(name, cfg) {
  const f = upsertFactory(cfg);
  router.get(`/${name}`, f.list);
  router.get(`/${name}/:id`, f.get);
  router.post(`/${name}`, f.create);
  router.put(`/${name}/:id`, f.update);
  router.delete(`/${name}/:id`, f.remove);
}

mountCrud('services', { collection: 'services', permission: 'services.manage', tag: 'services', normalize: normalizeService, requireSlug: true });
mountCrud('partners', { collection: 'partners', permission: 'partners.manage', tag: 'partners', normalize: normalizePartner, requireSlug: false });
mountCrud('testimonials', { collection: 'testimonials', permission: 'testimonials.manage', tag: 'testimonials', normalize: normalizeTestimonial, requireSlug: false });
mountCrud('faqs', { collection: 'faqs', permission: 'faqs.manage', tag: 'faqs', normalize: normalizeFaq, requireSlug: false });
mountCrud('team', { collection: 'teamMembers', permission: 'pages.manage', tag: 'team', normalize: normalizeTeamMember, requireSlug: false });
mountCrud('milestones', { collection: 'milestones', permission: 'pages.manage', tag: 'milestones', normalize: normalizeMilestone, requireSlug: false });
mountCrud('achievements', { collection: 'achievements', permission: 'pages.manage', tag: 'achievements', normalize: normalizeAchievement, requireSlug: false });
mountCrud('jobs', { collection: 'jobs', permission: 'careers.manage', tag: 'jobs', normalize: normalizeJob, requireSlug: true });

// ---------- Pages (privacy/terms) with version history ----------
function normalizePage(body, existing) {
  const b = body || {}; const e = existing || {};
  const title = cleanString(b.title ?? e.title, 160);
  const slug = cleanSlug(b.slug ?? e.slug ?? title);
  return {
    title,
    slug,
    body: cleanText(b.body ?? e.body, 100000),
    effectiveDate: cleanString(b.effectiveDate ?? e.effectiveDate, 40),
    status: cleanStatus(b.status ?? e.status, 'draft'),
    seoTitle: cleanString(b.seoTitle ?? e.seoTitle, 70),
    seoDescription: cleanString(b.seoDescription ?? e.seoDescription, 160),
  };
}

router.get('/pages', (req, res) => {
  if (!ensure(req, res, 'pages.manage')) return;
  const data = db.read();
  const items = (data.pages || []).map(p => ({ ...p, history: Array.isArray(p.history) ? p.history.slice(0, 10) : [] }));
  res.json({ items });
});

router.get('/pages/:id', (req, res) => {
  if (!ensure(req, res, 'pages.manage')) return;
  const data = db.read();
  const item = (data.pages || []).find(p => p.id === req.params.id || p.slug === req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.json({ item });
});

router.post('/pages', (req, res) => {
  if (!ensure(req, res, 'pages.manage')) return;
  const data = db.read();
  const normalized = normalizePage(req.body || {}, null);
  if (!normalized.slug || !isValidSlug(normalized.slug)) return res.status(400).json({ error: 'A valid slug is required.' });
  if (!normalized.title) return res.status(400).json({ error: 'Title is required.' });
  if ((data.pages || []).some(p => p.slug === normalized.slug)) return res.status(409).json({ error: 'This slug is already in use.' });
  const now = nowIso();
  const item = { id: makeId('page'), ...normalized, history: [], createdAt: now, updatedAt: now, createdBy: req.user.id, updatedBy: req.user.id };
  data.pages = data.pages || [];
  data.pages.push(item);
  audit(data, { actor: req.user, action: 'create', collection: 'pages', entityId: item.id, summary: `Created page ${item.slug}` });
  db.write(data);
  triggerRevalidate(['pages', 'cms']);
  res.status(201).json({ item });
});

router.put('/pages/:id', (req, res) => {
  if (!ensure(req, res, 'pages.manage')) return;
  const data = db.read();
  const arr = data.pages || [];
  const idx = arr.findIndex(p => p.id === req.params.id || p.slug === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  const prev = arr[idx];
  const normalized = normalizePage(req.body || {}, prev);
  if (!normalized.slug || !isValidSlug(normalized.slug)) return res.status(400).json({ error: 'A valid slug is required.' });
  if (!normalized.title) return res.status(400).json({ error: 'Title is required.' });
  if (arr.some(p => p.slug === normalized.slug && p.id !== prev.id)) return res.status(409).json({ error: 'This slug is already in use.' });
  const history = Array.isArray(prev.history) ? prev.history.slice(0, 9) : [];
  history.unshift({ savedAt: nowIso(), savedBy: req.user.id, savedByName: req.user.name || '', title: prev.title, body: prev.body, effectiveDate: prev.effectiveDate || '' });
  arr[idx] = { ...prev, ...normalized, history, updatedAt: nowIso(), updatedBy: req.user.id };
  audit(data, { actor: req.user, action: 'update', collection: 'pages', entityId: prev.id, summary: `Updated page ${arr[idx].slug}` });
  db.write(data);
  triggerRevalidate(['pages', 'cms']);
  res.json({ item: arr[idx] });
});

// ---------- Enquiries (admin) ----------
router.get('/enquiries', (req, res) => {
  if (!ensure(req, res, 'enquiries.manage')) return;
  const data = db.read();
  const status = cleanString(req.query.status, 30);
  let items = [...(data.enquiries || [])].sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
  if (status) items = items.filter(x => x.status === status);
  res.json({ items });
});

router.patch('/enquiries/:id', (req, res) => {
  if (!ensure(req, res, 'enquiries.manage')) return;
  const data = db.read();
  const idx = (data.enquiries || []).findIndex(x => x.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  const item = data.enquiries[idx];
  const status = cleanEnum(req.body?.status ?? item.status, ['new','in-progress','closed'], item.status);
  const notes = cleanText(req.body?.notes ?? item.notes, 5000);
  data.enquiries[idx] = { ...item, status, notes, updatedAt: nowIso(), updatedBy: req.user.id };
  audit(data, { actor: req.user, action: 'update', collection: 'enquiries', entityId: item.id, summary: `Updated enquiry status to ${status}` });
  db.write(data);
  res.json({ item: data.enquiries[idx] });
});

router.delete('/enquiries/:id', (req, res) => {
  if (!ensure(req, res, 'enquiries.manage')) return;
  const data = db.read();
  const arr = data.enquiries || [];
  const idx = arr.findIndex(x => x.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  const [removed] = arr.splice(idx, 1);
  audit(data, { actor: req.user, action: 'delete', collection: 'enquiries', entityId: removed.id, summary: 'Deleted enquiry' });
  db.write(data);
  res.json({ ok: true });
});

// ---------- Applications (admin) ----------
router.get('/applications', (req, res) => {
  if (!ensure(req, res, 'careers.manage')) return;
  const data = db.read();
  const status = cleanString(req.query.status, 30);
  const jobId = cleanString(req.query.jobId, 100);
  let items = [...(data.applications || [])].sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
  if (status) items = items.filter(x => x.status === status);
  if (jobId) items = items.filter(x => x.jobId === jobId);
  res.json({ items });
});

router.patch('/applications/:id', (req, res) => {
  if (!ensure(req, res, 'careers.manage')) return;
  const data = db.read();
  const idx = (data.applications || []).findIndex(x => x.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  const item = data.applications[idx];
  const status = cleanEnum(req.body?.status ?? item.status, ['new','reviewing','shortlisted','rejected','hired'], item.status);
  const notes = cleanText(req.body?.notes ?? item.notes, 5000);
  data.applications[idx] = { ...item, status, notes, updatedAt: nowIso(), updatedBy: req.user.id };
  audit(data, { actor: req.user, action: 'update', collection: 'applications', entityId: item.id, summary: `Updated application status to ${status}` });
  db.write(data);
  res.json({ item: data.applications[idx] });
});

router.delete('/applications/:id', (req, res) => {
  if (!ensure(req, res, 'careers.manage')) return;
  const data = db.read();
  const arr = data.applications || [];
  const idx = arr.findIndex(x => x.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  const [removed] = arr.splice(idx, 1);
  audit(data, { actor: req.user, action: 'delete', collection: 'applications', entityId: removed.id, summary: 'Deleted application' });
  db.write(data);
  res.json({ ok: true });
});

// ---------- Audit log (admin only) ----------
router.get('/audit', (req, res) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Admins only' });
  const data = db.read();
  const collection = cleanString(req.query.collection, 60);
  let items = [...(data.auditLog || [])];
  if (collection) items = items.filter(x => x.collection === collection);
  res.json({ items: items.slice(0, 200) });
});

module.exports = router;
