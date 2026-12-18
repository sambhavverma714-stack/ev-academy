import { getBlogPost } from "@/lib/blog-server";
import { BLOG_COVER_CONTENT_TYPE, BLOG_COVER_SIZE, renderBlogCoverImage } from "@/lib/blog-cover";

export const alt = "EV Academy blog cover illustration";
export const size = BLOG_COVER_SIZE;
export const contentType = BLOG_COVER_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  return renderBlogCoverImage({
    title: post?.title || "EV Academy Blog",
    slug,
    tags: post?.tags || [],
  });
}
