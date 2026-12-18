import { cacheLife, cacheTag } from "next/cache";
import { API_URL } from "./site";

export interface BlogPostSummary {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  coverImageUrl: string;
  coverImageAlt: string;
  tags: string[];
  publishedAt: string | null;
  updatedAt: string | null;
  authorName: string;
  readingMinutes: number;
}

export interface BlogPost extends BlogPostSummary {
  content: string;
  seoTitle: string;
  seoDescription: string;
}

export function blogCoverUrl(post: Pick<BlogPostSummary, "slug" | "coverImageUrl">): string {
  return post.coverImageUrl || `/blog/${encodeURIComponent(post.slug)}/opengraph-image`;
}

export function blogCoverAlt(post: Pick<BlogPostSummary, "title" | "coverImageAlt" | "coverImageUrl">): string {
  const alt = (post.coverImageAlt || "").trim();
  if (alt) return alt;
  return `Cover illustration for ${post.title}`;
}


export interface BlogListResult {
  posts: BlogPostSummary[];
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  tag: string | null;
}

async function getJson(path: string) {
  const res = await fetch(`${API_URL}${path}`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`API ${res.status}`);
  return res.json();
}

function normalizeSummary(p: any): BlogPostSummary {
  return {
    id: String(p.id),
    title: String(p.title),
    slug: String(p.slug),
    excerpt: String(p.excerpt || ""),
    coverImageUrl: String(p.coverImageUrl || ""),
    coverImageAlt: String(p.coverImageAlt || ""),
    tags: Array.isArray(p.tags) ? p.tags.map(String) : [],
    publishedAt: p.publishedAt ? String(p.publishedAt) : null,
    updatedAt: p.updatedAt ? String(p.updatedAt) : null,
    authorName: String(p.authorName || "EV Academy"),
    readingMinutes: Number(p.readingMinutes || 1),
  };
}

export async function getBlogPosts(opts?: { page?: number; limit?: number; tag?: string }): Promise<BlogListResult> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag("blog");
  const page = Math.max(1, opts?.page || 1);
  const limit = Math.min(50, Math.max(1, opts?.limit || 10));
  const tag = (opts?.tag || "").trim().toLowerCase();
  const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (tag) qs.set("tag", tag);
  try {
    const data = await getJson(`/api/blog?${qs.toString()}`);
    return {
      posts: Array.isArray(data.posts) ? data.posts.map(normalizeSummary) : [],
      page: Number(data.page || 1),
      totalPages: Number(data.totalPages || 1),
      total: Number(data.total || 0),
      limit: Number(data.limit || limit),
      tag: data.tag ? String(data.tag) : null,
    };
  } catch {
    return { posts: [], page: 1, totalPages: 1, total: 0, limit, tag: tag || null };
  }
}

export async function getBlogPost(slug: string): Promise<BlogPost | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag("blog");
  try {
    const data = await getJson(`/api/blog/${encodeURIComponent(slug)}`);
    const p = data.post;
    return {
      ...normalizeSummary(p),
      content: String(p.content || ""),
      seoTitle: String(p.seoTitle || ""),
      seoDescription: String(p.seoDescription || ""),
    };
  } catch {
    return null;
  }
}

export async function getBlogTags(): Promise<{ tag: string; count: number }[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag("blog");
  try {
    const data = await getJson("/api/blog/tags");
    return Array.isArray(data.tags)
      ? data.tags.map((t: any) => ({ tag: String(t.tag), count: Number(t.count || 0) }))
      : [];
  } catch {
    return [];
  }
}

export async function getAllPublicBlogPostsForSitemap(): Promise<BlogPostSummary[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag("blog");
  try {
    // Fetch enough for sitemap (paginated API). Loop pages.
    const all: BlogPostSummary[] = [];
    let page = 1;
    let totalPages = 1;
    while (page <= totalPages && page <= 50) {
      const data = await getJson(`/api/blog?page=${page}&limit=50`);
      const posts = Array.isArray(data.posts) ? data.posts.map(normalizeSummary) : [];
      all.push(...posts);
      totalPages = Number(data.totalPages || 1);
      page += 1;
      if (posts.length === 0) break;
    }
    return all;
  } catch {
    return [];
  }
}
