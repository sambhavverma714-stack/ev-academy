#!/usr/bin/env node
/**
 * Seed the CMS with verified EV Academy / Ricoz content.
 * Reads CMS_API_URL (or BLOG_API_URL), ADMIN_EMAIL, ADMIN_PASSWORD from environment only.
 *
 * Usage:
 *   CMS_API_URL=https://... ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/seed-cms.mjs --dry-run
 *   CMS_API_URL=https://... ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/seed-cms.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const API_URL = (process.env.CMS_API_URL || process.env.BLOG_API_URL || '').replace(/\/$/, '');
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || '';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';

function fail(msg) { console.error('Error: ' + msg); process.exit(1); }
if (!API_URL) fail('CMS_API_URL (or BLOG_API_URL) is required (e.g. https://your-api.onrender.com)');
if (!ADMIN_EMAIL) fail('ADMIN_EMAIL is required');
if (!ADMIN_PASSWORD) fail('ADMIN_PASSWORD is required');

async function apiFetch(token, method, urlPath, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_URL}${urlPath}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = { raw: text }; }
  if (!res.ok) {
    const msg = data?.error || `HTTP ${res.status}`;
    const err = new Error(msg); err.status = res.status; err.data = data; throw err;
  }
  return data;
}

const VERIFIED_SETTINGS = {
  companyName: 'EV Academy',
  legalName: 'FIRSTRICOZ PRIVATE LIMITED',
  cin: 'U72900DL2021PTC384199',
  tagline: 'Connecting Audience',
  shortDescription: 'Ricoz Innovation is an innovative on-demand tech resource platform that connects businesses with top-tier technology professionals and related experts instantly, flexibly and affordably. Businesses can find a developer, designer, tester or digital strategist on an hourly or project basis in one place. The goal is to remove long hiring cycles by giving a smart, scalable and transparent way to access verified tech talent for an exact need, from startups to enterprises.',
  productFactoryDescription: 'Ricoz builds digital products and technology solutions that help businesses operate, grow, and scale with confidence. Through its Product Factory approach (Understand, Build, Connect, Extend), Ricoz turns real business needs into useful technology products and solutions.',
  mission: '',
  vision: '',
  usps: [],
  journey: '',
  address: { line1: 'Lodha Signet 1, Unit 815', line2: 'Premier Colony Ground, Manpada, Kalyan, Thane - 421204', city: '', state: '', postalCode: '', country: '' },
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

const FAQS = [
  { question: 'What is EV technician training?', answer: 'EV technician training teaches people to inspect, diagnose and repair electric and hybrid vehicles safely. It covers high-voltage safety and protective equipment, battery packs and their management systems, charging equipment, drive motors and inverters, and high-voltage wiring. EV Academy teaches these topics in five programmes, each with online modules, a final assessment and hands-on lab sessions.', category: 'General', order: 1 },
  { question: 'Is the certificate verifiable?', answer: "Yes. Every certificate carries a unique signed ID. Anyone, including an employer, can enter that ID on the public Verify Certificate page to see the holder's name, the programme, the issue date and whether the certificate is genuine. If the academy has revoked a certificate, the page shows that as well.", category: 'Certificates', order: 2 },
  { question: 'How does EV Academy certification work?', answer: 'Study every module in a programme, then take its final assessment. You need 80% or more to pass. You can retake the assessment as often as you need, and your best score is recorded. Once you pass, a certificate with a signed ID is issued and can be checked online by anyone.', category: 'Certificates', order: 3 },
  { question: 'Do I need previous EV experience?', answer: 'No prerequisite is required to enrol in a programme. High-Voltage Safety & PPE is the Foundation-level programme and the recommended starting point, because isolation and protective equipment are taught first. The Intermediate and Advanced programmes build on it, so beginners should start there before moving on to battery, charging, drive-system and wiring work.', category: 'Programmes', order: 4 },
  { question: 'Is the training online or in a lab?', answer: 'Both. Modules are studied online at your own pace, with no fixed timetable. Each programme also has hands-on lab sessions held in small groups, which you book from your student dashboard after enrolling. The final assessment is taken online, so you can finish most of the programme from home and visit the lab for the practical work.', category: 'Programmes', order: 5 },
  { question: 'How many programmes are there and how long do they take?', answer: 'EV Academy offers five programmes with 15 modules and 22 hours of study in total. Individual programmes run from 4 to 5 hours. Levels range from Foundation, Intermediate to Advanced. Each programme is paid for once, in Indian rupees, and the price is shown on its page.', category: 'Programmes', order: 6 },
  { question: 'Is it free to create an account?', answer: 'Yes. Creating an EV Academy account is free and there is no subscription. You only pay when you choose to enrol in a specific programme. After signing up you can browse the catalogue, see each programme\'s syllabus and price, and decide when you are ready to pay for enrolment at checkout.', category: 'Account', order: 7 },
  { question: 'What do I need to sign up?', answer: 'You need your name, an email address and a password of at least 8 characters. After you register, EV Academy sends a verification link to your email so we can confirm the address belongs to you. You can sign in right away and start using your account while you complete that step.', category: 'Account', order: 8 },
  { question: 'Can I use the mobile app with the same account?', answer: 'Yes. The EV Academy mobile app uses the same account as the website. Sign in on the app with your email address and the code sent to that email. Your enrolled programmes, progress, lab bookings and certificates stay on the same account whether you use the website or the app.', category: 'Account', order: 9 },
  { question: 'What happens after I pay?', answer: 'After a successful one-time payment, the programme is unlocked in your student dashboard. You can study the modules online at your own pace, book a hands-on lab session, take the final assessment and, when you pass, receive a verifiable certificate. Your access to the programme does not expire.', category: 'Enrolment', order: 10 },
  { question: 'Who can I contact for help?', answer: 'Use the Contact page to send a message to the EV Academy team. We can help you choose the right starting programme, answer questions about enrolment or payments, and help with account access. The contact page also lists the academy email address and phone number when they are available.', category: 'Support', order: 11 },
];

const PRIVACY_BODY = `Last updated: November 2026

## Information We Collect

We collect information you provide directly to us, such as when you create an account, enrol in a course, or contact us. This includes:

- Name and email address
- Payment information (processed securely through Razorpay)
- Course progress and assessment results
- Messages and support requests

## How We Use Your Information

We use the information we collect to:

- Provide, maintain, and improve our services
- Process transactions and send related information
- Send technical notices and support messages
- Respond to comments and questions
- Monitor and analyze trends, usage, and activities

## Information Sharing

We do not sell, trade, or rent your personal information to others. We may share information with:

- Service providers who perform services on our behalf (e.g., payment processing)
- When required by law or to protect our rights
- With your consent for specific purposes

## Data Security

We implement appropriate security measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction. This includes encryption, secure servers, and regular security reviews.

## Your Rights

You have the right to:

- Access and update your personal information
- Delete your account and associated data
- Opt-out of marketing communications
- Request a copy of your data

## Analytics, cookies and local storage

If you accept analytics in the cookie banner, we use Google Analytics 4 to understand website traffic (for example page views and which pages are used). We do not use advertising cookies and we do not send your name, email, phone number, or certificate IDs to Google Analytics. You can reject analytics or change your choice later using “Cookie settings” in the footer.

We also store some information in your browser (local storage), such as your sign-in session, cookie choice, and (only if you accept analytics) first-visit attribution information like UTM campaign tags, referrer website name (host only), and the first page you visited. If you register after accepting analytics, we may store that attribution with your account to understand how people find EV Academy.

## Error monitoring and feedback

When something goes wrong, the website/app may record a basic error report (such as the page, error message, and time) so we can fix issues. If you send feedback, we store the rating and message you submit. If you choose to provide an email address for feedback, we store it only to follow up.

## Contact Us

If you have questions about this Privacy Policy, please contact us through the Contact page.

*Admin note: this policy text should be reviewed by a legal professional.*
`;

const TERMS_BODY = `Last updated: November 2026

## Acceptance of Terms

By accessing or using EV Academy, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our service.

## Account Registration

To access certain features of our service, you must register for an account. You agree to:

- Provide accurate, current, and complete information
- Maintain the security of your password
- Notify us immediately of any unauthorized use
- Be responsible for all activities under your account

## Course Enrolment and Access

Upon successful payment, you will receive access to the enrolled course. Access is granted for the lifetime of the course, subject to our continued operation of the platform.

Course content is protected by copyright and intellectual property laws. You may not:

- Copy, reproduce, or distribute course materials
- Use course content for commercial purposes
- Share your account credentials with others

## Payments and Refunds

All payments are processed through Razorpay. By making a payment, you agree to Razorpay's terms of service. Refunds are handled on a case-by-case basis and are not guaranteed.

## Certificates

Certificates are issued upon successful completion of course assessments. Certificates are the property of EV Academy and may be revoked for:

- Violation of these terms
- Fraudulent assessment completion
- Misrepresentation of credentials

## Lab Sessions

Hands-on lab sessions are subject to availability. Bookings can be cancelled before the session start time. No-shows may affect your ability to book future sessions.

## User Conduct

You agree not to:

- Use the service for any illegal purpose
- Harass, abuse, or harm other users
- Interfere with or disrupt the service
- Attempt to gain unauthorized access

## Limitation of Liability

EV Academy is provided "as is" without warranties of any kind. To the maximum extent permitted by law, EV Academy shall not be liable for any indirect, incidental, special, or consequential damages.

## Contact Us

If you have questions about these Terms, please contact us through the Contact page.
`;

const DRAFT_TEAM = [
  { name: 'Mr. Rajesh Kumar', role: 'Chief Executive Officer', bio: '', photoUrl: '', photoAlt: '', linkedin: '', email: '', order: 1, status: 'draft' },
  { name: 'Ms. Alka Singh', role: 'Chief Human Resources Officer', bio: '', photoUrl: '', photoAlt: '', linkedin: '', email: '', order: 2, status: 'draft' },
];

async function main() {
  console.log(`API: ${API_URL}`);
  console.log(`Dry run: ${DRY_RUN}`);
  console.log('');

  const login = await apiFetch(null, 'POST', '/api/auth/login', { email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  const token = login.token;
  if (!token) fail('Login succeeded but no token returned');
  console.log('Logged in as admin.');

  const summary = { settings: 'skipped', faqs: [], pages: [], team: [], skipped: [] };

  // Settings: only fill empty fields, do not overwrite existing non-empty values.
  const existingSettings = await apiFetch(token, 'GET', '/api/admin/cms/settings');
  const current = existingSettings.settings || {};
  const merged = { ...VERIFIED_SETTINGS, ...current };
  // deep merge address/social/seo/announcement
  merged.address = { ...VERIFIED_SETTINGS.address, ...(current.address || {}) };
  merged.socialLinks = { ...VERIFIED_SETTINGS.socialLinks, ...(current.socialLinks || {}) };
  merged.seo = { ...VERIFIED_SETTINGS.seo, ...(current.seo || {}) };
  merged.announcement = { ...VERIFIED_SETTINGS.announcement, ...(current.announcement || {}) };
  // keep verified identity fields if missing
  for (const k of ['companyName','legalName','cin','tagline']) {
    if (!String(current[k] || '').trim()) merged[k] = VERIFIED_SETTINGS[k];
  }
  if (!String(current.shortDescription || '').trim()) merged.shortDescription = VERIFIED_SETTINGS.shortDescription;
  if (!String(current.productFactoryDescription || '').trim()) merged.productFactoryDescription = VERIFIED_SETTINGS.productFactoryDescription;
  if (!current.address || !String(current.address.line1 || '').trim()) merged.address.line1 = VERIFIED_SETTINGS.address.line1;
  if (!current.address || !String(current.address.line2 || '').trim()) merged.address.line2 = VERIFIED_SETTINGS.address.line2;
  if (!String(current.socialLinks?.website || '').trim()) merged.socialLinks.website = VERIFIED_SETTINGS.socialLinks.website;
  merged.builtByCreditEnabled = current.builtByCreditEnabled === true; // keep admin choice; default false

  if (DRY_RUN) {
    console.log('[dry-run] Would update site settings (verified fields only; existing non-empty values preserved).');
    summary.settings = 'dry-run';
  } else {
    await apiFetch(token, 'PUT', '/api/admin/cms/settings', merged);
    console.log('Updated site settings (verified fields filled; existing values preserved).');
    summary.settings = 'updated';
  }

  // FAQs: idempotent by question
  const existingFaqs = await apiFetch(token, 'GET', '/api/admin/cms/faqs');
  const existingQuestions = new Set((existingFaqs.items || []).map(f => String(f.question || '').trim().toLowerCase()));
  for (const faq of FAQS) {
    if (existingQuestions.has(faq.question.trim().toLowerCase())) {
      summary.skipped.push(`faq: ${faq.question}`);
      continue;
    }
    if (DRY_RUN) { console.log(`[dry-run] Would create FAQ: ${faq.question}`); summary.faqs.push(faq.question); continue; }
    await apiFetch(token, 'POST', '/api/admin/cms/faqs', { ...faq, status: 'published' });
    console.log(`Created FAQ: ${faq.question}`);
    summary.faqs.push(faq.question);
  }

  // Pages (privacy/terms)
  const existingPages = await apiFetch(token, 'GET', '/api/admin/cms/pages');
  const existingSlugs = new Set((existingPages.items || []).map(p => p.slug));
  const pages = [
    { title: 'Privacy Policy', slug: 'privacy-policy', body: PRIVACY_BODY, effectiveDate: 'November 2026', status: 'published', seoTitle: 'Privacy policy', seoDescription: 'How EV Academy collects, uses and protects the personal information of students and visitors.' },
    { title: 'Terms of Service', slug: 'terms-of-service', body: TERMS_BODY, effectiveDate: 'November 2026', status: 'published', seoTitle: 'Terms of service', seoDescription: 'The terms that apply when you use the EV Academy website, enrol in a programme or book a lab session.' },
  ];
  for (const page of pages) {
    if (existingSlugs.has(page.slug)) { summary.skipped.push(`page: ${page.slug}`); continue; }
    if (DRY_RUN) { console.log(`[dry-run] Would create page: ${page.slug}`); summary.pages.push(page.slug); continue; }
    await apiFetch(token, 'POST', '/api/admin/cms/pages', page);
    console.log(`Created page: ${page.slug}`);
    summary.pages.push(page.slug);
  }

  // Draft team members (never published)
  const existingTeam = await apiFetch(token, 'GET', '/api/admin/cms/team');
  const existingNames = new Set((existingTeam.items || []).map(t => String(t.name || '').trim().toLowerCase()));
  for (const member of DRAFT_TEAM) {
    if (existingNames.has(member.name.toLowerCase())) { summary.skipped.push(`team: ${member.name}`); continue; }
    if (DRY_RUN) { console.log(`[dry-run] Would create DRAFT team member: ${member.name}`); summary.team.push(member.name); continue; }
    await apiFetch(token, 'POST', '/api/admin/cms/team', member);
    console.log(`Created DRAFT team member: ${member.name} (not published)`);
    summary.team.push(member.name);
  }

  console.log('');
  console.log('Summary:');
  console.log(JSON.stringify(summary, null, 2));
  console.log('');
  console.log('Left empty (needs real data / confirmation): phone, email, support hours, map link, social links (except website), clients, partners, testimonials, achievements, milestones, services/pricing, job openings.');
  console.log('Not published automatically: leadership team members (draft only), company descriptions on About.');
}

main().catch(err => { console.error(err.message || err); process.exit(1); });
