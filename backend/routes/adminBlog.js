const express = require('express');
const db = require('../db');
const { authRequired } = require('../middleware/auth');
const { requirePermission } = require('../middleware/permissions');
const { rateLimit } = require('../middleware/rateLimit');
const {
  adminPostView,
  ensureUniqueSlug,
  isPostPublic,
  makeId,
  slugify,
  validatePostInput,
} = require('../blog');

const router = express.Router();
router.use(authRequired, requirePermission('blog.manage'));
router.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }));

function findPost(data, id) {
  return data.posts.find((p) => p.id === id);
}

function statusCounts(posts) {
  return {
    all: posts.length,
    draft: posts.filter((p) => p.status === 'draft').length,
    scheduled: posts.filter((p) => p.status === 'scheduled').length,
    published: posts.filter((p) => p.status === 'published').length,
  };
}

// GET /api/admin/blog?status=&q=&page=
router.get('/', (req, res) => {
  const data = db.read();
  const status = String(req.query.status || '').trim().toLowerCase();
  const q = String(req.query.q || '').trim().toLowerCase();
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

  let posts = [...data.posts].sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
  const counts = statusCounts(posts);
  if (status && ['draft', 'scheduled', 'published'].includes(status)) {
    posts = posts.filter((p) => p.status === status);
  }
  if (q) posts = posts.filter((p) => String(p.title || '').toLowerCase().includes(q));

  const total = posts.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  res.json({
    posts: posts.slice(start, start + limit).map(adminPostView),
    page: safePage,
    totalPages,
    total,
    limit,
    counts,
  });
});

// GET /api/admin/blog/:id
// Blog queue status (admin only). Used by admin dashboard and daily report.
router.get('/queue/status', (req, res) => {
  const data = db.read();
  const now = new Date();
  const scheduled = (data.posts || [])
    .filter(p => p.status === 'scheduled' && p.publishAt)
    .map(p => ({ slug: p.slug, title: p.title, publishAt: p.publishAt }))
    .sort((a,b) => new Date(a.publishAt) - new Date(b.publishAt));
  const last = scheduled[scheduled.length - 1] || null;
  const daysRemaining = last ? Math.max(0, Math.ceil((new Date(last.publishAt) - now) / 86400000)) : 0;
  res.json({
    scheduledCount: scheduled.length,
    nextScheduledAt: scheduled[0]?.publishAt || null,
    lastScheduledAt: last?.publishAt || null,
    daysRemaining,
    warning: daysRemaining < 7,
  });
});

router.get('/:id', (req, res) => {
  const data = db.read();
  const post = findPost(data, req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  res.json({ post: adminPostView(post) });
});

function uniqueSlugOr409(data, slug, excludeId, res) {
  const safe = slugify(slug);
  const exists = data.posts.some((p) => p.slug === safe && p.id !== excludeId);
  if (exists) {
    res.status(409).json({ error: 'This slug is already in use. Please choose a different slug.' });
    return null;
  }
  return safe;
}

// POST /api/admin/blog
router.post('/', (req, res) => {
  const { errors, data: input } = validatePostInput(req.body || {});
  if (Object.keys(errors).length) return res.status(400).json({ error: 'Please fix the highlighted fields.', errors });

  const data = db.read();
  const slug = uniqueSlugOr409(data, input.slug, null, res);
  if (!slug) return;

  const now = new Date().toISOString();
  const post = {
    id: makeId(),
    title: input.title,
    slug,
    excerpt: input.excerpt,
    content: input.content,
    coverImageUrl: input.coverImageUrl,
    coverImageAlt: input.coverImageAlt,
    tags: input.tags,
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
    status: 'draft',
    publishAt: null,
    publishedAt: null,
    authorId: req.user.id,
    authorName: req.user.name || 'EV Academy',
    createdAt: now,
    updatedAt: now,
  };

  // Optional: allow creating directly as scheduled/published via explicit endpoints only.
  data.posts.push(post);
  db.write(data);
  res.status(201).json({ post: adminPostView(post) });
});

// PUT /api/admin/blog/:id
router.put('/:id', (req, res) => {
  const data = db.read();
  const post = findPost(data, req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const { errors, data: input } = validatePostInput(req.body || {});
  if (Object.keys(errors).length) return res.status(400).json({ error: 'Please fix the highlighted fields.', errors });

  const slug = uniqueSlugOr409(data, input.slug, post.id, res);
  if (!slug) return;

  post.title = input.title;
  post.slug = slug;
  post.excerpt = input.excerpt;
  post.content = input.content;
  post.coverImageUrl = input.coverImageUrl;
  post.coverImageAlt = input.coverImageAlt;
  post.tags = input.tags;
  post.seoTitle = input.seoTitle;
  post.seoDescription = input.seoDescription;
  post.updatedAt = new Date().toISOString();
  // publishedAt must never change once set
  db.write(data);
  res.json({ post: adminPostView(post) });
});

// POST /api/admin/blog/:id/publish
router.post('/:id/publish', (req, res) => {
  const data = db.read();
  const post = findPost(data, req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const now = new Date().toISOString();
  post.status = 'published';
  if (!post.publishedAt) post.publishedAt = now;
  post.publishAt = post.publishAt || post.publishedAt;
  post.updatedAt = now;
  db.write(data);
  res.json({ post: adminPostView(post) });
});

// POST /api/admin/blog/:id/schedule
router.post('/:id/schedule', (req, res) => {
  const data = db.read();
  const post = findPost(data, req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const publishAt = new Date(String(req.body.publishAt || ''));
  if (Number.isNaN(publishAt.getTime())) {
    return res.status(400).json({ error: 'Please provide a valid publish date and time.', errors: { publishAt: 'A valid publish date and time is required' } });
  }
  if (publishAt <= new Date()) {
    return res.status(400).json({ error: 'Schedule time must be in the future.', errors: { publishAt: 'Choose a future date and time' } });
  }

  post.status = 'scheduled';
  post.publishAt = publishAt.toISOString();
  // publishedAt is set the first time the post becomes public (when time passes). Do not set now.
  post.updatedAt = new Date().toISOString();
  db.write(data);
  res.json({ post: adminPostView(post) });
});

// POST /api/admin/blog/:id/unpublish
router.post('/:id/unpublish', (req, res) => {
  const data = db.read();
  const post = findPost(data, req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  post.status = 'draft';
  post.publishAt = null;
  // keep publishedAt as historical first-public time? The spec says "first time..." must never change after.
  // Unpublishing hides it; publishedAt remains unchanged (and is not reused as "live now").
  post.updatedAt = new Date().toISOString();
  db.write(data);
  res.json({ post: adminPostView(post) });
});

// DELETE /api/admin/blog/:id
router.delete('/:id', (req, res) => {
  const data = db.read();
  const idx = data.posts.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Post not found' });
  data.posts.splice(idx, 1);
  db.write(data);
  res.json({ ok: true });
});

module.exports = router;
