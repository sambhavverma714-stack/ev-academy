const express = require('express');
const db = require('../db');
const { rateLimit } = require('../middleware/rateLimit');
const { makeId, nowIso, cleanString, cleanText, isHttpsUrl } = require('../cms');

const router = express.Router();

function isHoneypotTripped(body) {
  return !!String(body?.website || '').trim(); // honeypot field
}

router.post('/enquiries', rateLimit({ windowMs: 15 * 60 * 1000, max: 10 }), async (req, res) => {
  if (isHoneypotTripped(req.body)) return res.json({ ok: true });
  const b = req.body || {};
  const name = cleanString(b.name, 120);
  const email = cleanString(b.email, 120).toLowerCase();
  const phone = cleanString(b.phone, 40);
  const subject = cleanString(b.subject, 160);
  const message = cleanText(b.message, 5000);
  const consent = b.consent === true || b.consent === 'true';
  const errors = {};
  if (!name) errors.name = 'Name is required.';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'A valid email is required.';
  if (!subject) errors.subject = 'Subject is required.';
  if (!message) errors.message = 'Message is required.';
  if (!consent) errors.consent = 'Consent is required.';
  if (Object.keys(errors).length) return res.status(400).json({ error: 'Please fix the highlighted fields.', errors });

  const data = db.read();
  data.enquiries = data.enquiries || [];
  const enquiry = { id: makeId('enq'), createdAt: nowIso(), updatedAt: nowIso(), status: 'new', name, email, phone, subject, message, consent: true, notes: '' };
  data.enquiries.push(enquiry);
  db.write(data);

  // optional email notification
  try {
    const notify = process.env.NOTIFY_EMAIL;
    if (notify) {
      const { sendMail } = require('../mailer');
      await sendMail({
        to: notify,
        subject: `[EV Academy] New enquiry: ${subject}`,
        text: `New enquiry from ${name} <${email}> ${phone ? '(' + phone + ')' : ''}\n\nSubject: ${subject}\n\n${message}`,
      });
    }
  } catch (err) {
    console.warn('[cms] enquiry notification failed:', err.message);
  }

  res.status(201).json({ ok: true });
});

router.post('/jobs/:slug/apply', rateLimit({ windowMs: 15 * 60 * 1000, max: 10 }), async (req, res) => {
  if (isHoneypotTripped(req.body)) return res.json({ ok: true });
  const data = db.read();
  const job = (data.jobs || []).find(j => j.slug === req.params.slug && j.status === 'published');
  if (!job) return res.status(404).json({ error: 'Job not found' });

  const b = req.body || {};
  const name = cleanString(b.name, 120);
  const email = cleanString(b.email, 120).toLowerCase();
  const phone = cleanString(b.phone, 40);
  const coverNote = cleanText(b.coverNote, 5000);
  const resumeUrl = String(b.resumeUrl || '').trim();
  const consent = b.consent === true || b.consent === 'true';
  const errors = {};
  if (!name) errors.name = 'Name is required.';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'A valid email is required.';
  if (!phone) errors.phone = 'Phone number is required.';
  if (!consent) errors.consent = 'Consent is required.';
  if (resumeUrl && !isHttpsUrl(resumeUrl)) errors.resumeUrl = 'Resume link must be a valid https URL.';
  if (Object.keys(errors).length) return res.status(400).json({ error: 'Please fix the highlighted fields.', errors });

  data.applications = data.applications || [];
  const appEntry = {
    id: makeId('app'),
    createdAt: nowIso(),
    updatedAt: nowIso(),
    status: 'new',
    jobId: job.id,
    jobTitle: job.title,
    jobSlug: job.slug,
    name, email, phone, coverNote,
    resumeUrl: resumeUrl || '',
    resumeAssetId: cleanString(b.resumeAssetId, 100),
    consent: true,
    notes: '',
  };
  data.applications.push(appEntry);
  db.write(data);

  try {
    const notify = process.env.NOTIFY_EMAIL;
    if (notify) {
      const { sendMail } = require('../mailer');
      await sendMail({
        to: notify,
        subject: `[EV Academy] New application: ${job.title}`,
        text: `New application for ${job.title}\n\nName: ${name}\nEmail: ${email}\nPhone: ${phone}\n\n${coverNote || '(no cover note)'}\n\nResume: ${resumeUrl || '(none)'}`,
      });
    }
  } catch (err) {
    console.warn('[cms] application notification failed:', err.message);
  }

  res.status(201).json({ ok: true });
});

router.post('/careers/talent-pool', rateLimit({ windowMs: 15 * 60 * 1000, max: 10 }), async (req, res) => {
  if (isHoneypotTripped(req.body)) return res.json({ ok: true });
  const b = req.body || {};
  const name = cleanString(b.name, 120);
  const email = cleanString(b.email, 120).toLowerCase();
  const phone = cleanString(b.phone, 40);
  const coverNote = cleanText(b.coverNote, 5000);
  const resumeUrl = String(b.resumeUrl || '').trim();
  const consent = b.consent === true || b.consent === 'true';
  const errors = {};
  if (!name) errors.name = 'Name is required.';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'A valid email is required.';
  if (!phone) errors.phone = 'Phone number is required.';
  if (!consent) errors.consent = 'Consent is required.';
  if (resumeUrl && !isHttpsUrl(resumeUrl)) errors.resumeUrl = 'Resume link must be a valid https URL.';
  if (Object.keys(errors).length) return res.status(400).json({ error: 'Please fix the highlighted fields.', errors });

  const data = db.read();
  data.applications = data.applications || [];
  data.applications.push({
    id: makeId('app'), createdAt: nowIso(), updatedAt: nowIso(), status: 'new',
    jobId: '', jobTitle: 'Talent Pool', jobSlug: 'talent-pool',
    name, email, phone, coverNote, resumeUrl: resumeUrl || '', resumeAssetId: cleanString(b.resumeAssetId, 100), consent: true, notes: '',
  });
  db.write(data);

  try {
    const notify = process.env.NOTIFY_EMAIL;
    if (notify) {
      const { sendMail } = require('../mailer');
      await sendMail({ to: notify, subject: `[EV Academy] New talent pool application`, text: `Talent pool application\n\nName: ${name}\nEmail: ${email}\nPhone: ${phone}\n\n${coverNote || ''}` });
    }
  } catch (err) { console.warn('[cms] talent pool notification failed:', err.message); }

  res.status(201).json({ ok: true });
});

module.exports = router;
