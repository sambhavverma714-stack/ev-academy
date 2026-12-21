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

export interface BlogListResult {
  posts: BlogPostSummary[];
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  tag: string | null;
}

export function blogCoverUrl(post: Pick<BlogPostSummary, "slug" | "coverImageUrl">): string {
  if (post.coverImageUrl) return post.coverImageUrl;
  return `/blog/${encodeURIComponent(post.slug)}/cover.png`;
}

export function blogCoverAlt(post: Pick<BlogPostSummary, "title" | "coverImageAlt" | "coverImageUrl">): string {
  const alt = (post.coverImageAlt || "").trim();
  if (alt) return alt;
  return `Cover illustration for ${post.title}`;
}
