import { getBlogPost } from "@/lib/blog-server";
import { renderBlogCoverImage } from "@/lib/blog-cover";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const post = await getBlogPost(slug);
  const res = renderBlogCoverImage({
    title: post?.title || "EV Academy Blog",
    slug,
    tags: post?.tags || [],
  });
  // Cache aggressively; covers are deterministic per slug/title/tags and our content is versioned by redeploy.
  res.headers.set("Cache-Control", "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800");
  return res;
}
