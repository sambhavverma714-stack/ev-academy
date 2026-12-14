const express = require('express');
const db = require('../db');
const { isPostPublic, ensurePublishedAt, publicPostSummary, publicPostView } = require('../blog');

const router = express.Router();

function getPublicPosts(data, now = new Date()) {
  let changed = false;
  const posts = data.posts.filter((p) => isPostPublic(p, now));
  for (const p of posts) {
    if (ensurePublishedAt(p, now)) changed = true;
  }
  if (changed) db.write(data);
  return posts.sort((a, b) => new Date(b.publishedAt || b.publishAt || b.createdAt) - new Date(a.publishedAt || a.publishAt || a.createdAt));
}

// GET /api/blog?page=&limit=&tag=
router.get('/', (req, res) => {
  const data = db.read();
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const tag = String(req.query.tag || '').trim().toLowerCase();

  let posts = getPublicPosts(data);
  if (tag) posts = posts.filter((p) => Array.isArray(p.tags) && p.tags.includes(tag));

  const total = posts.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const items = posts.slice(start, start + limit).map(publicPostSummary);

  res.json({ posts: items, page: safePage, totalPages, total, limit, tag: tag || null });
});

// GET /api/blog/tags
router.get('/tags', (req, res) => {
  const data = db.read();
  const counts = new Map();
  for (const post of getPublicPosts(data)) {
    for (const tag of post.tags || []) {
      counts.set(tag, (counts.get(tag) || 0) + 1);
    }
  }
  const tags = Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  res.json({ tags });
});

// GET /api/blog/:slug
router.get('/:slug', (req, res) => {
  const data = db.read();
  const post = data.posts.find((p) => p.slug === String(req.params.slug || ''));
  if (!post || !isPostPublic(post)) return res.status(404).json({ error: 'Post not found' });
  if (ensurePublishedAt(post)) db.write(data);
  res.json({ post: publicPostView(post) });
});

module.exports = router;
