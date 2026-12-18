// Run with: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ev-blog-test-'));
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.CERT_SECRET = 'test-cert-secret';
process.env.ADMIN_PASSWORD = 'AdminPass123';
process.env.REGISTER_LIMIT = '100';
delete process.env.RAZORPAY_KEY_ID;
delete process.env.RAZORPAY_KEY_SECRET;

require('../config');
for (const key of ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'BREVO_API_KEY', 'RESEND_API_KEY', 'CONTACT_EMAIL', 'MAIL_FROM_EMAIL']) {
  delete process.env[key];
}
const db = require('../db');
const { createApp } = require('../app');

let server;
let base;
const tokens = {};

async function call(method, url, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch(base + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const type = response.headers.get('content-type') || '';
  const data = type.includes('json') ? await response.json() : await response.text();
  return { status: response.status, data, type };
}

async function register(name, email) {
  const r = await call('POST', '/api/auth/register', { name, email, password: 'Password123' });
  if (r.status === 201) {
    const d = db.read(); d.users.find(u => u.email === email).emailVerified = true; db.write(d);
    tokens[name] = r.data.token;
    return r.data.user;
  }
  const login = await call('POST', '/api/auth/login', { email, password: 'Password123' });
  if (login.status === 200) { tokens[name] = login.data.token; return login.data.user; }
  throw new Error('Registration failed with status ' + r.status);
}

function postById(id) {
  return db.read().posts.find(p => p.id === id);
}

function setPost(id, patch) {
  const d = db.read();
  Object.assign(d.posts.find(p => p.id === id), patch);
  db.write(d);
}

const validPost = (over = {}) => ({
  title: 'Battery Safety Basics',
  slug: 'battery-safety-basics',
  excerpt: 'A short guide to safe battery handling for EV technicians.',
  content: '## Safety first\n\nAlways isolate the pack before service.\n\nUse insulated tools.',
  coverImageUrl: 'https://example.com/cover.jpg',
  coverImageAlt: 'Technician wearing insulated gloves',
  tags: ['Safety', 'Battery'],
  seoTitle: 'Battery Safety Basics',
  seoDescription: 'Safe battery handling guide for EV technicians.',
  ...over,
});

test.before(async () => {
  await db.init();
  server = createApp().listen(0);
  base = 'http://127.0.0.1:' + server.address().port;
  const login = await call('POST', '/api/auth/login', { email: 'admin@evschool.com', password: 'AdminPass123' });
  assert.equal(login.status, 200);
  tokens.admin = login.data.token;
  await register('alice', 'alice@test.com');
});

test.after(() => server.close());

test('admin blog routes require admin auth', async () => {
  assert.equal((await call('GET', '/api/admin/blog')).status, 401);
  assert.equal((await call('GET', '/api/admin/blog', null, tokens.alice)).status, 403);
  assert.equal((await call('POST', '/api/admin/blog', validPost(), tokens.alice)).status, 403);
});

test('admin can create a draft; draft is not public', async () => {
  const created = await call('POST', '/api/admin/blog', validPost(), tokens.admin);
  assert.equal(created.status, 201);
  assert.equal(created.data.post.status, 'draft');
  assert.equal(created.data.post.slug, 'battery-safety-basics');
  tokens.postId = created.data.post.id;

  const list = await call('GET', '/api/blog');
  assert.equal(list.status, 200);
  assert.equal(list.data.posts.some(p => p.slug === 'battery-safety-basics'), false);

  const single = await call('GET', '/api/blog/battery-safety-basics');
  assert.equal(single.status, 404);
});

test('duplicate slug gives 409 and invalid input is rejected', async () => {
  const dup = await call('POST', '/api/admin/blog', validPost({ title: 'Other' }), tokens.admin);
  assert.equal(dup.status, 409);

  const bad = await call('POST', '/api/admin/blog', validPost({ title: '', slug: 'ok', coverImageUrl: 'http://bad.com/x.jpg' }), tokens.admin);
  assert.equal(bad.status, 400);
  assert.equal(bad.data.error, 'Please fix the highlighted fields.');

  const badCover = await call('POST', '/api/admin/blog', validPost({ slug: 'ok-2', coverImageUrl: 'https://example.com/a.jpg', coverImageAlt: '' }), tokens.admin);
  assert.equal(badCover.status, 400);
  assert.ok(badCover.data.errors.coverImageAlt);
});

test('cover image allows https or internal relative path', async () => {
  const rel = await call('POST', '/api/admin/blog', validPost({ title: 'Relative Cover', slug: 'relative-cover', coverImageUrl: '/blog/relative-cover/opengraph-image', coverImageAlt: 'Cover illustration for Relative Cover' }), tokens.admin);
  assert.equal(rel.status, 201);
  assert.equal(rel.data.post.coverImageUrl, '/blog/relative-cover/opengraph-image');

  const bad = await call('POST', '/api/admin/blog', validPost({ title: 'Bad', slug: 'bad-cover', coverImageUrl: 'javascript:alert(1)', coverImageAlt: 'x' }), tokens.admin);
  assert.equal(bad.status, 400);
});

test('future scheduled post is hidden, past scheduled post is public; publishedAt is set once', async () => {
  const created = await call('POST', '/api/admin/blog', validPost({ title: 'Scheduled Post', slug: 'scheduled-post', tags: ['Safety'] }), tokens.admin);
  assert.equal(created.status, 201);
  const id = created.data.post.id;

  const future = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const sched = await call('POST', `/api/admin/blog/${id}/schedule`, { publishAt: future }, tokens.admin);
  assert.equal(sched.status, 200);
  assert.equal(sched.data.post.status, 'scheduled');
  assert.equal(sched.data.post.publishedAt, null);

  assert.equal((await call('GET', '/api/blog/scheduled-post')).status, 404);
  assert.equal((await call('GET', '/api/blog')).data.posts.some(p => p.slug === 'scheduled-post'), false);

  // simulate time passing by moving publishAt into the past (no restart)
  const past = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  setPost(id, { publishAt: past });

  const nowPublic = await call('GET', '/api/blog/scheduled-post');
  assert.equal(nowPublic.status, 200);
  assert.equal(nowPublic.data.post.slug, 'scheduled-post');
  assert.equal(nowPublic.data.post.publishedAt, past);

  // publishedAt must not change on later edits
  const edited = await call('PUT', `/api/admin/blog/${id}`, validPost({ title: 'Scheduled Post Edited', slug: 'scheduled-post', tags: ['Safety'] }), tokens.admin);
  assert.equal(edited.status, 200);
  assert.equal(edited.data.post.publishedAt, past);
  const afterEdit = await call('GET', '/api/blog/scheduled-post');
  assert.equal(afterEdit.data.post.publishedAt, past);
});

test('scheduling in the past is rejected', async () => {
  const created = await call('POST', '/api/admin/blog', validPost({ title: 'Past', slug: 'past-schedule' }), tokens.admin);
  const bad = await call('POST', `/api/admin/blog/${created.data.post.id}/schedule`, { publishAt: new Date(Date.now() - 60000).toISOString() }, tokens.admin);
  assert.equal(bad.status, 400);
});

test('publish now makes post public, sets publishedAt, and unpublish hides it', async () => {
  const created = await call('POST', '/api/admin/blog', validPost({ title: 'Live Post', slug: 'live-post', content: 'word '.repeat(400) }), tokens.admin);
  const id = created.data.post.id;
  const pub = await call('POST', `/api/admin/blog/${id}/publish`, {}, tokens.admin);
  assert.equal(pub.status, 200);
  assert.equal(pub.data.post.status, 'published');
  assert.ok(pub.data.post.publishedAt);

  const list = await call('GET', '/api/blog');
  const item = list.data.posts.find(p => p.slug === 'live-post');
  assert.ok(item);
  assert.equal(item.content, undefined, 'public list must not expose content body');
  assert.equal(item.readingMinutes, 2);

  const single = await call('GET', '/api/blog/live-post');
  assert.equal(single.status, 200);
  assert.match(single.data.post.content, /word/);

  const publishedAt = pub.data.post.publishedAt;
  const edit = await call('PUT', `/api/admin/blog/${id}`, validPost({ title: 'Live Post v2', slug: 'live-post', content: 'word '.repeat(400) }), tokens.admin);
  assert.equal(edit.data.post.publishedAt, publishedAt, 'publishedAt must not change on later edits');

  const unpub = await call('POST', `/api/admin/blog/${id}/unpublish`, {}, tokens.admin);
  assert.equal(unpub.status, 200);
  assert.equal(unpub.data.post.status, 'draft');
  assert.equal((await call('GET', '/api/blog/live-post')).status, 404);
});

test('public list supports pagination and tag filter; tags endpoint returns counts', async () => {
  // create and publish two tagged posts
  for (const [title, slug, tags] of [['Tagged A', 'tagged-a', ['charging']], ['Tagged B', 'tagged-b', ['charging', 'safety']]]) {
    const c = await call('POST', '/api/admin/blog', validPost({ title, slug, tags, excerpt: 'Excerpt', content: 'Content body here.' }), tokens.admin);
    assert.equal((await call('POST', `/api/admin/blog/${c.data.post.id}/publish`, {}, tokens.admin)).status, 200);
  }
  const filtered = await call('GET', '/api/blog?tag=charging&limit=1&page=1');
  assert.equal(filtered.status, 200);
  assert.equal(filtered.data.posts.length, 1);
  assert.ok(filtered.data.total >= 2);
  assert.ok(filtered.data.totalPages >= 2);
  assert.ok(filtered.data.posts.every(p => p.tags.includes('charging')));

  const tags = await call('GET', '/api/blog/tags');
  assert.equal(tags.status, 200);
  const charging = tags.data.tags.find(t => t.tag === 'charging');
  assert.ok(charging && charging.count >= 2);
});

test('admin list returns counts, status filter and search; delete works', async () => {
  const list = await call('GET', '/api/admin/blog?status=draft', null, tokens.admin);
  assert.equal(list.status, 200);
  assert.ok(list.data.counts.all >= 1);
  assert.ok(list.data.posts.every(p => p.status === 'draft'));

  const search = await call('GET', '/api/admin/blog?q=Live%20Post', null, tokens.admin);
  assert.ok(search.data.posts.some(p => p.slug === 'live-post'));

  const created = await call('POST', '/api/admin/blog', validPost({ title: 'Delete Me', slug: 'delete-me' }), tokens.admin);
  const del = await call('DELETE', `/api/admin/blog/${created.data.post.id}`, null, tokens.admin);
  assert.equal(del.status, 200);
  assert.equal((await call('GET', `/api/admin/blog/${created.data.post.id}`, null, tokens.admin)).status, 404);
});
