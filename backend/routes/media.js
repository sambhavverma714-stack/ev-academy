const express = require('express');
const crypto = require('crypto');
const db = require('../db');
const { authRequired } = require('../middleware/auth');
const { requirePermission } = require('../middleware/permissions');
const { rateLimit } = require('../middleware/rateLimit');
const { makeId, nowIso, cleanString, cleanUrl, audit } = require('../cms');

const router = express.Router();
router.use(authRequired);
router.use(requirePermission('media.manage'));
router.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }));

function cloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

function signParams(params, apiSecret) {
  const sorted = Object.keys(params).filter(k => params[k] !== undefined && params[k] !== '').sort().map(k => `${k}=${params[k]}`).join('&');
  return crypto.createHash('sha1').update(sorted + apiSecret).digest('hex');
}

const ALLOWED = {
  image: { types: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: 5 * 1024 * 1024, exts: ['jpg','jpeg','png','webp'] },
  video: { types: ['video/mp4', 'video/webm'], maxBytes: 50 * 1024 * 1024, exts: ['mp4','webm'] },
  document: { types: ['application/pdf'], maxBytes: 5 * 1024 * 1024, exts: ['pdf'] },
};

function detectKind(mime, name) {
  const lower = String(name || '').toLowerCase();
  if (ALLOWED.image.types.includes(mime) || /\.(jpg|jpeg|png|webp)$/.test(lower)) return 'image';
  if (ALLOWED.video.types.includes(mime) || /\.(mp4|webm)$/.test(lower)) return 'video';
  if (ALLOWED.document.types.includes(mime) || /\.pdf$/.test(lower)) return 'document';
  return null;
}

router.get('/config', (req, res) => {
  const cfg = cloudinaryConfig();
  res.json({ configured: !!cfg, cloudName: cfg?.cloudName || '', accept: 'image/jpeg,image/png,image/webp,video/mp4,video/webm,application/pdf' });
});

// Returns signature for direct browser upload to Cloudinary
router.post('/sign', (req, res) => {
  const cfg = cloudinaryConfig();
  if (!cfg) return res.status(400).json({ error: 'Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.' });
  const folder = 'ev-academy';
  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = cleanString(req.body?.publicId, 120) || undefined;
  const resourceType = cleanString(req.body?.resourceType, 20) || 'image';
  const paramsToSign = { folder, timestamp, ...(publicId ? { public_id: publicId } : {}) };
  const signature = signParams(paramsToSign, cfg.apiSecret);
  res.json({ cloudName: cfg.cloudName, apiKey: cfg.apiKey, timestamp, folder, signature, resourceType });
});

// Record an uploaded asset (after direct Cloudinary upload) or an external https URL.
router.post('/', (req, res) => {
  const b = req.body || {};
  const url = cleanUrl(b.url);
  if (!url) return res.status(400).json({ error: 'A valid https URL is required.' });

  const mime = cleanString(b.mime, 100).toLowerCase();
  const originalName = cleanString(b.originalName, 200);
  const kind = cleanString(b.kind, 20) || detectKind(mime, originalName) || (url.match(/\.pdf(\?|$)/i) ? 'document' : (url.match(/\.(mp4|webm)(\?|$)/i) ? 'video' : 'image'));
  if (!['image', 'video', 'document'].includes(kind)) return res.status(400).json({ error: 'Unsupported file type.' });

  const size = Number(b.size || 0);
  const maxBytes = ALLOWED[kind]?.maxBytes || (5 * 1024 * 1024);
  if (size && size > maxBytes) return res.status(400).json({ error: `File is too large. Max ${Math.round(maxBytes / (1024 * 1024))} MB for ${kind}s.` });

  // reject SVG
  if (mime === 'image/svg+xml' || /\.svg$/i.test(originalName) || /\.svg(\?|$)/i.test(url)) {
    return res.status(400).json({ error: 'SVG files are not allowed.' });
  }

  const data = db.read();
  data.media = data.media || [];
  const asset = {
    id: makeId('med'),
    createdAt: nowIso(),
    url,
    publicId: cleanString(b.publicId, 200),
    kind,
    mime,
    size: Number.isFinite(size) ? size : 0,
    width: Number(b.width) || null,
    height: Number(b.height) || null,
    alt: cleanString(b.alt, 160),
    originalName,
    uploadedBy: req.user.id,
    uploadedByName: req.user.name || '',
  };
  data.media.unshift(asset);
  audit(data, { actor: req.user, action: 'create', collection: 'media', entityId: asset.id, summary: `Added media ${asset.originalName || asset.kind}` });
  db.write(data);
  res.status(201).json({ asset });
});

router.get('/', (req, res) => {
  const data = db.read();
  const q = cleanString(req.query.q, 100).toLowerCase();
  const kind = cleanString(req.query.kind, 20);
  let items = [...(data.media || [])];
  if (kind) items = items.filter(x => x.kind === kind);
  if (q) items = items.filter(x => (x.originalName || '').toLowerCase().includes(q) || (x.alt || '').toLowerCase().includes(q) || (x.url || '').toLowerCase().includes(q));
  res.json({ items: items.slice(0, 200) });
});

router.patch('/:id', (req, res) => {
  const data = db.read();
  const idx = (data.media || []).findIndex(x => x.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  data.media[idx].alt = cleanString(req.body?.alt, 160);
  audit(data, { actor: req.user, action: 'update', collection: 'media', entityId: data.media[idx].id, summary: 'Updated media alt text' });
  db.write(data);
  res.json({ asset: data.media[idx] });
});

router.delete('/:id', (req, res) => {
  const data = db.read();
  const arr = data.media || [];
  const idx = arr.findIndex(x => x.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  const [removed] = arr.splice(idx, 1);
  audit(data, { actor: req.user, action: 'delete', collection: 'media', entityId: removed.id, summary: 'Deleted media asset' });
  db.write(data);
  res.json({ ok: true });
});

module.exports = router;
