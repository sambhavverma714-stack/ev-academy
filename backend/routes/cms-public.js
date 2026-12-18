const express = require('express');
const db = require('../db');

const router = express.Router();

function pickPublicSettings(s) {
  if (!s) return null;
  return {
    companyName: s.companyName || '',
    legalName: s.legalName || '',
    cin: s.cin || '',
    tagline: s.tagline || '',
    shortDescription: s.shortDescription || '',
    productFactoryDescription: s.productFactoryDescription || '',
    mission: s.mission || '',
    vision: s.vision || '',
    usps: Array.isArray(s.usps) ? s.usps : [],
    journey: s.journey || '',
    address: {
      line1: s.address?.line1 || '',
      line2: s.address?.line2 || '',
      city: s.address?.city || '',
      state: s.address?.state || '',
      postalCode: s.address?.postalCode || '',
      country: s.address?.country || '',
    },
    phone: s.phone || '',
    email: s.email || '',
    supportHours: s.supportHours || '',
    socialLinks: {
      website: s.socialLinks?.website || '',
      linkedin: s.socialLinks?.linkedin || '',
      x: s.socialLinks?.x || '',
      instagram: s.socialLinks?.instagram || '',
      youtube: s.socialLinks?.youtube || '',
    },
    mapUrl: s.mapUrl || '',
    builtByCreditEnabled: !!s.builtByCreditEnabled,
    builtByName: s.builtByName || 'Ricoz Innovation',
    builtByUrl: s.builtByUrl || 'https://innovation.ricoz.in',
    seo: {
      titleTemplate: s.seo?.titleTemplate || '%s · EV Academy',
      defaultDescription: s.seo?.defaultDescription || '',
    },
    announcement: s.announcement?.enabled ? {
      enabled: true,
      text: s.announcement.text || '',
      link: s.announcement.link || '',
      startDate: s.announcement.startDate || '',
      endDate: s.announcement.endDate || '',
    } : { enabled: false, text: '', link: '', startDate: '', endDate: '' },
  };
}

function isPublished(item) { return item && item.status === 'published'; }
function sortByOrderThenDate(a, b) { return (a.order ?? 0) - (b.order ?? 0) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')); }

router.get('/settings', (req, res) => {
  const data = db.read();
  res.json({ settings: pickPublicSettings(data.siteSettings) });
});

router.get('/services', (req, res) => {
  const data = db.read();
  const items = (data.services || []).filter(isPublished).sort(sortByOrderThenDate).map(s => ({
    id: s.id, title: s.title, slug: s.slug, summary: s.summary, description: s.description,
    features: Array.isArray(s.features) ? s.features : [], priceLabel: s.priceLabel || '',
    imageUrl: s.imageUrl || '', imageAlt: s.imageAlt || '', order: s.order || 0,
  }));
  res.json({ services: items });
});

router.get('/services/:slug', (req, res) => {
  const data = db.read();
  const s = (data.services || []).find(x => x.slug === req.params.slug && isPublished(x));
  if (!s) return res.status(404).json({ error: 'Service not found' });
  res.json({ service: {
    id: s.id, title: s.title, slug: s.slug, summary: s.summary, description: s.description,
    features: Array.isArray(s.features) ? s.features : [], priceLabel: s.priceLabel || '',
    imageUrl: s.imageUrl || '', imageAlt: s.imageAlt || '', order: s.order || 0,
    seoTitle: s.seoTitle || '', seoDescription: s.seoDescription || '',
  }});
});

router.get('/partners', (req, res) => {
  const data = db.read();
  const items = (data.partners || []).filter(isPublished).sort(sortByOrderThenDate).map(p => ({
    id: p.id, name: p.name, type: p.type || 'partner', logoUrl: p.logoUrl || '', logoAlt: p.logoAlt || '',
    website: p.website || '', description: p.description || '', order: p.order || 0,
  }));
  res.json({ partners: items });
});

router.get('/testimonials', (req, res) => {
  const data = db.read();
  const items = (data.testimonials || [])
    .filter(t => isPublished(t) && t.permissionConfirmed)
    .sort(sortByOrderThenDate)
    .map(t => ({
      id: t.id, name: t.name, role: t.role || '', company: t.company || '', photoUrl: t.photoUrl || '', photoAlt: t.photoAlt || '',
      quote: t.quote, story: t.story || '', rating: Number.isFinite(t.rating) ? t.rating : null, source: t.source || '', order: t.order || 0,
    }));
  res.json({ testimonials: items });
});

router.get('/faqs', (req, res) => {
  const data = db.read();
  const items = (data.faqs || []).filter(isPublished).sort(sortByOrderThenDate).map(f => ({
    id: f.id, question: f.question, answer: f.answer, category: f.category || 'General', order: f.order || 0,
  }));
  res.json({ faqs: items });
});

router.get('/team', (req, res) => {
  const data = db.read();
  const items = (data.teamMembers || []).filter(isPublished).sort(sortByOrderThenDate).map(m => ({
    id: m.id, name: m.name, role: m.role || '', bio: m.bio || '', photoUrl: m.photoUrl || '', photoAlt: m.photoAlt || '',
    linkedin: m.linkedin || '', email: m.email || '', order: m.order || 0,
  }));
  res.json({ team: items });
});

router.get('/milestones', (req, res) => {
  const data = db.read();
  const items = (data.milestones || []).filter(isPublished).sort(sortByOrderThenDate).map(m => ({
    id: m.id, year: m.year || '', title: m.title, description: m.description || '', order: m.order || 0,
  }));
  res.json({ milestones: items });
});

router.get('/achievements', (req, res) => {
  const data = db.read();
  const items = (data.achievements || []).filter(isPublished).sort(sortByOrderThenDate).map(a => ({
    id: a.id, title: a.title, description: a.description || '', year: a.year || '', order: a.order || 0,
  }));
  res.json({ achievements: items });
});

router.get('/jobs', (req, res) => {
  const data = db.read();
  const items = (data.jobs || []).filter(isPublished).sort((a,b) => String(b.createdAt||'').localeCompare(String(a.createdAt||''))).map(j => ({
    id: j.id, title: j.title, slug: j.slug, type: j.type || '', location: j.location || '', department: j.department || '',
    summary: j.summary || '', description: j.description || '', requirements: j.requirements || '',
    closingDate: j.closingDate || null, status: j.status,
  }));
  res.json({ jobs: items });
});

router.get('/jobs/:slug', (req, res) => {
  const data = db.read();
  const j = (data.jobs || []).find(x => x.slug === req.params.slug && isPublished(x));
  if (!j) return res.status(404).json({ error: 'Job not found' });
  res.json({ job: {
    id: j.id, title: j.title, slug: j.slug, type: j.type || '', location: j.location || '', department: j.department || '',
    summary: j.summary || '', description: j.description || '', requirements: j.requirements || '',
    howToApply: j.howToApply || '', closingDate: j.closingDate || null, status: j.status,
    seoTitle: j.seoTitle || '', seoDescription: j.seoDescription || '',
  }});
});

router.get('/pages/:slug', (req, res) => {
  const data = db.read();
  const p = (data.pages || []).find(x => x.slug === req.params.slug && isPublished(x));
  if (!p) return res.status(404).json({ error: 'Page not found' });
  res.json({ page: { slug: p.slug, title: p.title, body: p.body || '', effectiveDate: p.effectiveDate || '', updatedAt: p.updatedAt || null } });
});

module.exports = router;
