import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { getBlogPosts, getBlogTags } from "@/lib/blog-server";

function formatDate(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });
}

export default async function BlogListContent({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string; tag?: string }>;
}) {
  const sp = (await searchParams) || {};
  const page = Math.max(1, parseInt(sp.page || "1", 10) || 1);
  const tag = (sp.tag || "").trim().toLowerCase();
  const [result, tags] = await Promise.all([getBlogPosts({ page, limit: 9, tag: tag || undefined }), getBlogTags()]);
  const { posts, totalPages } = result;

  const hrefFor = (p: number, t?: string) => {
    const qs = new URLSearchParams();
    if (t) qs.set("tag", t);
    if (p > 1) qs.set("page", String(p));
    const s = qs.toString();
    return s ? `/blog?${s}` : "/blog";
  };

  return (
    <div className="min-h-screen bg-white">
      <section className="pt-32 pb-16 bg-soft-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="eyebrow text-blue-700 mb-4">EV Academy Blog</p>
          <h1 className="text-4xl font-bold text-charcoal mb-4">Practical EV knowledge.</h1>
          <p className="text-xl text-gray-600 max-w-3xl">Articles on EV safety, diagnostics, charging, drive systems, and technician training.</p>
        </div>
      </section>

      <section className="py-12 border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap gap-2" aria-label="Filter by tag">
            <Link href="/blog" className={`px-4 py-2 rounded-full text-sm border ${!tag ? "bg-charcoal text-white border-charcoal" : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"}`}>All posts</Link>
            {tags.map((t) => (
              <Link key={t.tag} href={hrefFor(1, t.tag)} className={`px-4 py-2 rounded-full text-sm border ${tag === t.tag ? "bg-charcoal text-white border-charcoal" : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"}`}>
                {t.tag} ({t.count})
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {posts.length === 0 ? (
            <div className="max-w-2xl py-10">
              <h2 className="text-2xl font-semibold text-charcoal">No posts yet</h2>
              <p className="mt-3 text-gray-600">When EV Academy publishes articles, they will appear here. In the meantime, you can explore the training programmes.</p>
              <Link href="/courses" className="mt-6 inline-flex items-center gap-2 text-blue-600 hover:underline font-medium">Browse programmes <ArrowRight className="h-4 w-4" /></Link>
            </div>
          ) : (
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <article key={post.id} className="border border-gray-200 rounded-lg overflow-hidden bg-white hover:shadow-sm transition-shadow">
                  {post.coverImageUrl ? (
                    <Link href={`/blog/${post.slug}`} className="block aspect-[16/9] bg-gray-100 relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={post.coverImageUrl} alt={post.coverImageAlt || post.title} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                    </Link>
                  ) : (
                    <Link href={`/blog/${post.slug}`} className="block aspect-[16/9] bg-soft-white border-b border-gray-200 flex items-center justify-center text-gray-400 text-sm">EV Academy Blog</Link>
                  )}
                  <div className="p-6">
                    <div className="flex flex-wrap gap-2 mb-3">
                      {post.tags.slice(0, 3).map((t) => (
                        <Link key={t} href={hrefFor(1, t)} className="text-xs uppercase tracking-wide text-blue-700 hover:underline">{t}</Link>
                      ))}
                    </div>
                    <h2 className="text-xl font-semibold text-charcoal leading-snug">
                      <Link href={`/blog/${post.slug}`} className="hover:text-blue-700">{post.title}</Link>
                    </h2>
                    <p className="mt-3 text-gray-600 text-sm leading-relaxed">{post.excerpt}</p>
                    <div className="mt-5 flex items-center justify-between gap-4 text-xs text-gray-500">
                      <span>{formatDate(post.publishedAt)}</span>
                      <span>{post.readingMinutes} min read</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav className="mt-12 flex items-center justify-center gap-3" aria-label="Pagination">
              <Link href={hrefFor(Math.max(1, page - 1), tag || undefined)} aria-disabled={page <= 1} className={`px-4 py-2 border rounded-lg text-sm ${page <= 1 ? 'pointer-events-none text-gray-400 border-gray-200' : 'border-gray-300 hover:bg-gray-50'}`}>Previous</Link>
              <span className="text-sm text-gray-600">Page {page} of {totalPages}</span>
              <Link href={hrefFor(Math.min(totalPages, page + 1), tag || undefined)} aria-disabled={page >= totalPages} className={`px-4 py-2 border rounded-lg text-sm ${page >= totalPages ? 'pointer-events-none text-gray-400 border-gray-200' : 'border-gray-300 hover:bg-gray-50'}`}>Next</Link>
            </nav>
          )}
        </div>
      </section>
    </div>
  );
}
