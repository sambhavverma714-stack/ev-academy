const crypto = require('crypto');

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function slugify(input) {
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
  return typeof slug === 'string' && slug.length >= 1 && slug.length <= 120 && SLUG_RE.test(slug);
}

function readingMinutes(content) {
  const words = String(content || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

// Single source of truth for public visibility.
// Public when: status is "published", OR status is "scheduled" and publishAt <= now.
function isPostPublic(post, now = new Date()) {
  if (!post) return false;
  if (post.status === 'published') return true;
  if (post.status === 'scheduled' && post.publishAt) {
    const at = new Date(post.publishAt);
    return !Number.isNaN(at.getTime()) && at <= now;
  }
  return false;
}

// If a post is public for the first time, lock in publishedAt (never changes after).
function ensurePublishedAt(post, now = new Date()) {
  if (!post || post.publishedAt) return false;
  if (post.status === 'published') {
    post.publishedAt = now.toISOString();
    return true;
  }
  if (post.status === 'scheduled' && post.publishAt) {
    const at = new Date(post.publishAt);
    if (!Number.isNaN(at.getTime()) && at <= now) {
      post.publishedAt = at.toISOString();
      return true;
    }
  }
  return false;
}

function publicPostView(post) {
  return {
    id: post.id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    content: post.content,
    coverImageUrl: post.coverImageUrl || '',
    coverImageAlt: post.coverImageAlt || '',
    tags: Array.isArray(post.tags) ? post.tags : [],
    seoTitle: post.seoTitle || '',
    seoDescription: post.seoDescription || '',
    publishedAt: post.publishedAt || post.publishAt || null,
    updatedAt: post.updatedAt || null,
    authorName: post.authorName || 'EV Academy',
    readingMinutes: readingMinutes(post.content)
  };
}

function publicPostSummary(post) {
  const v = publicPostView(post);
  delete v.content;
  return v;
}

function adminPostView(post) {
  return {
    id: post.id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    content: post.content,
    coverImageUrl: post.coverImageUrl || '',
    coverImageAlt: post.coverImageAlt || '',
    tags: Array.isArray(post.tags) ? post.tags : [],
    seoTitle: post.seoTitle || '',
    seoDescription: post.seoDescription || '',
    status: post.status,
    publishAt: post.publishAt || null,
    publishedAt: post.publishedAt || null,
    authorId: post.authorId || '',
    authorName: post.authorName || '',
    createdAt: post.createdAt || null,
    updatedAt: post.updatedAt || null,
    isPublic: isPostPublic(post)
  };
}

function normalizeTags(input) {
  if (!Array.isArray(input)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of input) {
    const tag = String(raw || '').trim().toLowerCase().slice(0, 30);
    if (!tag) continue;
    const clean = tag.replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= 8) break;
  }
  return out;
}

function isHttpsUrl(value) {
  try {
    const u = new URL(String(value));
    return u.protocol === 'https:';
  } catch {
    return false;
  }
}

function isInternalImagePath(value) {
  const v = String(value || '');
  return v.startsWith('/') && !v.startsWith('//') && !/[\\\s]/.test(v);
}

function isAllowedCoverImageUrl(value) {
  return isHttpsUrl(value) || isInternalImagePath(value);
}

function validatePostInput(body, { partial = false } = {}) {
  const errors = {};
  const data = {};

  const has = (k) => Object.prototype.hasOwnProperty.call(body, k);

  if (!partial || has('title')) {
    const title = String(body.title ?? '').trim();
    if (!title) errors.title = 'Title is required';
    else if (title.length > 120) errors.title = 'Title must be 120 characters or fewer';
    else data.title = title;
  }

  if (!partial || has('slug')) {
    const rawSlug = String(body.slug ?? body.title ?? '').trim();
    const slug = slugify(rawSlug);
    if (!slug) errors.slug = 'Slug is required';
    else if (!isValidSlug(slug)) errors.slug = 'Slug can only contain lowercase letters, numbers, and hyphens';
    else data.slug = slug;
  }

  if (!partial || has('excerpt')) {
    const excerpt = String(body.excerpt ?? '').trim();
    if (!excerpt) errors.excerpt = 'Excerpt is required';
    else if (excerpt.length > 300) errors.excerpt = 'Excerpt must be 300 characters or fewer';
    else data.excerpt = excerpt;
  }

  if (!partial || has('content')) {
    const content = String(body.content ?? '').trim();
    if (!content) errors.content = 'Content is required';
    else if (content.length > 50000) errors.content = 'Content must be 50,000 characters or fewer';
    else data.content = content;
  }

  if (!partial || has('coverImageUrl') || has('coverImageAlt')) {
    const coverImageUrl = String(body.coverImageUrl ?? '').trim();
    const coverImageAlt = String(body.coverImageAlt ?? '').trim();
    if (coverImageUrl) {
      if (!isAllowedCoverImageUrl(coverImageUrl)) errors.coverImageUrl = 'Cover image must be a valid https URL or an internal path starting with /';
      else data.coverImageUrl = coverImageUrl;
      if (!coverImageAlt) errors.coverImageAlt = 'Alt text is required when a cover image is set';
      else if (coverImageAlt.length > 160) errors.coverImageAlt = 'Alt text must be 160 characters or fewer';
      else data.coverImageAlt = coverImageAlt;
    } else {
      data.coverImageUrl = '';
      data.coverImageAlt = '';
    }
  }

  if (!partial || has('tags')) {
    const tags = normalizeTags(body.tags);
    if (Array.isArray(body.tags) && body.tags.length > 8) errors.tags = 'You can add up to 8 tags';
    data.tags = tags;
  }

  if (!partial || has('seoTitle')) {
    const seoTitle = String(body.seoTitle ?? '').trim();
    if (seoTitle.length > 70) errors.seoTitle = 'SEO title must be 70 characters or fewer';
    else data.seoTitle = seoTitle;
  }

  if (!partial || has('seoDescription')) {
    const seoDescription = String(body.seoDescription ?? '').trim();
    if (seoDescription.length > 160) errors.seoDescription = 'SEO description must be 160 characters or fewer';
    else data.seoDescription = seoDescription;
  }

  return { errors, data };
}

function makeId() {
  return 'p-' + crypto.randomBytes(4).toString('hex');
}

function ensureUniqueSlug(data, slug, excludeId = null) {
  let base = slug;
  let candidate = base;
  let n = 2;
  while (data.posts.some((p) => p.slug === candidate && p.id !== excludeId)) {
    candidate = `${base}-${n}`;
    n += 1;
  }
  return candidate;
}

module.exports = {
  slugify,
  isValidSlug,
  readingMinutes,
  isPostPublic,
  ensurePublishedAt,
  publicPostView,
  publicPostSummary,
  adminPostView,
  normalizeTags,
  validatePostInput,
  makeId,
  ensureUniqueSlug,
};
