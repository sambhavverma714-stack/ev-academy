#!/usr/bin/env node
/**
 * Checks that every public blog post has working cover images on the live site.
 *
 * Usage:
 *   node scripts/check-blog-images.mjs
 *   SITE_URL=https://ev-academy-1fed.vercel.app node scripts/check-blog-images.mjs
 *
 * Exits non-zero if any check fails.
 */

const SITE_URL = (process.env.SITE_URL || 'https://ev-academy-1fed.vercel.app').replace(/\/$/, '');
const API_URL = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'https://ev-academy-backend.onrender.com').replace(/\/$/, '');

async function fetchText(url) {
  const res = await fetch(url, { headers: { 'user-agent': 'ev-blog-image-check/1.0' } });
  const text = await res.text();
  return { res, text };
}

async function fetchHead(url) {
  const res = await fetch(url, { headers: { 'user-agent': 'ev-blog-image-check/1.0' } });
  // consume small body for size if needed
  const buf = await res.arrayBuffer();
  return { res, buf };
}

function ok(v) { return v ? 'OK' : 'FAIL'; }

async function getAllPosts() {
  const posts = [];
  let page = 1;
  let totalPages = 1;
  while (page <= totalPages && page <= 50) {
    const { res, text } = await fetchText(`${API_URL}/api/blog?page=${page}&limit=50`);
    if (!res.ok) throw new Error(`Blog API failed: ${res.status} ${text.slice(0, 200)}`);
    const data = JSON.parse(text);
    const batch = Array.isArray(data.posts) ? data.posts : [];
    posts.push(...batch);
    totalPages = Number(data.totalPages || 1);
    if (batch.length === 0) break;
    page += 1;
  }
  return posts;
}

async function main() {
  console.log(`Checking blog images on ${SITE_URL}`);
  console.log(`Using API ${API_URL}`);
  const posts = await getAllPosts();
  console.log(`Found ${posts.length} public posts\n`);

  // fetch list pages HTML
  const listPages = new Map();
  const listPageCount = Math.max(1, Math.ceil(posts.length / 9));
  for (let p = 1; p <= listPageCount; p++) {
    const url = p === 1 ? `${SITE_URL}/blog` : `${SITE_URL}/blog?page=${p}`;
    const { res, text } = await fetchText(url);
    listPages.set(p, { status: res.status, text });
  }

  const rows = [];
  let failures = 0;

  for (let i = 0; i < posts.length; i++) {
    const post = posts[i];
    const slug = post.slug;
    const listPage = Math.floor(i / 9) + 1;
    const listHtml = listPages.get(listPage)?.text || '';
    const listStatus = listPages.get(listPage)?.status;

    // 1. /blog list HTML contains an <img> for it
    // look for the slug's cover url or the slug appearing in an img near the post
    const coverPath = `/blog/${encodeURIComponent(slug)}/cover.png`;
    const hasImg = listHtml.includes(coverPath) || (listHtml.includes(`/blog/${encodeURIComponent(slug)}`) && listHtml.match(new RegExp(`<img[^>]+src="[^"]*${slug.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}[^"]*"`, 'i')));

    // 2. cover URL returns 200 with image content type and sensible size
    const coverUrl = post.coverImageUrl || `${SITE_URL}${coverPath}`;
    let coverStatus = 0; let coverType = ''; let coverSize = 0;
    try {
      const { res, buf } = await fetchHead(coverUrl);
      coverStatus = res.status;
      coverType = res.headers.get('content-type') || '';
      coverSize = buf.byteLength;
    } catch (e) {
      coverType = String(e.message || e);
    }
    const coverOk = coverStatus === 200 && /^image\//i.test(coverType) && coverSize > 1000;

    // 3. article page contains header image with alt text
    let articleStatus = 0; let articleHasImg = false; let articleHasAlt = false; let ogOk = false;
    try {
      const { res, text } = await fetchText(`${SITE_URL}/blog/${encodeURIComponent(slug)}`);
      articleStatus = res.status;
      const imgMatch = text.match(new RegExp(`<img[^>]+src="[^"]*(?:${slug.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}/cover\\.png|${(post.coverImageUrl||'__none__').replace(/[.*+?^${}()|[\]\\]/g,'\\$&')})[^"]*"[^>]*>`, 'i'))
        || text.match(new RegExp(`<img[^>]+[^>]*src="[^"]*${slug.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}[^"]*cover[^"]*"[^>]*>`, 'i'));
      articleHasImg = !!imgMatch;
      if (imgMatch) {
        articleHasAlt = /alt="[^"]+/.test(imgMatch[0]);
      } else {
        // broader check
        articleHasImg = text.includes(coverPath);
        const altNeedle = `alt="Cover illustration for`;
        articleHasAlt = articleHasImg && (text.includes(altNeedle) || /alt="[^"]{5,}"/.test(text));
      }

      // 4. OG image URL returns 200
      // look for og:image meta
      const ogMatch = text.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i) || text.match(/<meta[^>]+content="([^"]+)"[^>]+property="og:image"/i);
      const ogUrl = ogMatch ? ogMatch[1] : null;
      if (ogUrl) {
        try {
          const { res: ogRes, buf: ogBuf } = await fetchHead(ogUrl);
          const ogType = ogRes.headers.get('content-type') || '';
          ogOk = ogRes.status === 200 && /^image\//i.test(ogType) && ogBuf.byteLength > 1000;
        } catch { ogOk = false; }
      }
    } catch (e) {
      articleStatus = 0;
    }

    // for uploaded covers, list check should look for that URL
    const listHasCover = post.coverImageUrl ? listHtml.includes(post.coverImageUrl) : listHtml.includes(coverPath);
    const row = {
      slug,
      listPage,
      list: listHasCover,
      cover: coverOk,
      coverStatus,
      coverType: coverType.split(';')[0],
      coverKB: Math.round(coverSize / 1024),
      article: articleHasImg,
      alt: articleHasAlt,
      og: ogOk,
    };
    const pass = row.list && row.cover && row.article && row.alt && row.og;
    if (!pass) failures++;
    rows.push({ ...row, pass });
  }

  // Print table
  const header = ['PASS', 'SLUG', 'LIST', 'COVER', 'C.ST', 'C.KB', 'ARTICLE', 'ALT', 'OG'];
  const widths = [4, 52, 4, 5, 4, 5, 7, 4, 4];
  const pad = (v, w) => String(v).slice(0, w).padEnd(w);
  console.log(header.map((h, i) => pad(h, widths[i])).join('  '));
  console.log(widths.map(w => '-'.repeat(w)).join('  '));
  for (const r of rows) {
    console.log([
      r.pass ? 'PASS' : 'FAIL',
      r.slug,
      ok(r.list),
      ok(r.cover),
      r.coverStatus,
      r.coverKB,
      ok(r.article),
      ok(r.alt),
      ok(r.og),
    ].map((v, i) => pad(v, widths[i])).join('  '));
  }
  console.log(`\n${rows.length - failures}/${rows.length} posts passed. ${failures} failed.`);
  if (failures > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
