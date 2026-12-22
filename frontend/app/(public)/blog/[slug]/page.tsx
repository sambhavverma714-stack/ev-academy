import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Calendar, Clock, User } from "lucide-react";
import { JsonLd, breadcrumbSchema } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl, SITE_NAME } from "@/lib/site";
import { blogCoverAlt, blogCoverUrl, getBlogPost, getBlogPosts } from "@/lib/blog-server";
import { MarkdownPreview } from "@/components/blog/markdown";
import { BlogReadTracker } from "@/components/analytics/blog-read-tracker";
import { ArticleFigure } from "@/components/blog/article-figure";
import { figureForPost } from "@/lib/blog-figure";


export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  if (!post) return {};
  const base = pageMetadata({
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt,
    path: `/blog/${post.slug}`,
  });
  const coverUrl = absoluteUrl(blogCoverUrl(post));
  const coverAlt = blogCoverAlt(post);
  return {
    ...base,
    openGraph: {
      ...(base.openGraph || {}),
      type: "article",
      publishedTime: post.publishedAt || undefined,
      modifiedTime: post.updatedAt || undefined,
      authors: [post.authorName || SITE_NAME],
      tags: post.tags,
      images: [{ url: coverUrl, width: 1200, height: 630, alt: coverAlt }],
    },
    twitter: {
      ...(base.twitter || {}),
      card: "summary_large_image",
      images: [coverUrl],
    },
  };
}

function formatDate(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });
}

async function BlogPostContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  if (!post) notFound();

  const relatedSource = post.tags[0] ? (await getBlogPosts({ page: 1, limit: 10, tag: post.tags[0] })).posts : (await getBlogPosts({ page: 1, limit: 4 })).posts;
  const related = relatedSource.filter((p) => p.slug !== post.slug).slice(0, 3);

  const coverImage = absoluteUrl(blogCoverUrl(post));
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.seoDescription || post.excerpt,
    datePublished: post.publishedAt || undefined,
    dateModified: post.updatedAt || post.publishedAt || undefined,
    author: { "@type": "Person", name: post.authorName || SITE_NAME },
    publisher: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
    image: [coverImage],
    mainEntityOfPage: absoluteUrl(`/blog/${post.slug}`),
    url: absoluteUrl(`/blog/${post.slug}`),
  };

  return (
    <div className="min-h-screen bg-white">
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Blog", path: "/blog" },
            { name: post.title, path: `/blog/${post.slug}` },
          ]),
          articleJsonLd,
        ]}
      />

      <article>
        <BlogReadTracker slug={post.slug} />
        <header className="pt-32 pb-10 bg-soft-white border-b border-gray-200">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <Link href="/blog" className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600 mb-6">
              <ArrowLeft className="h-4 w-4" /> Back to blog
            </Link>
            <div className="flex flex-wrap gap-2 mb-4">
              {post.tags.map((tag) => (
                <Link key={tag} href={`/blog?tag=${encodeURIComponent(tag)}`} className="text-xs uppercase tracking-wide text-blue-700 hover:underline">{tag}</Link>
              ))}
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold text-charcoal leading-tight">{post.title}</h1>
            <p className="mt-5 text-xl text-gray-600 leading-relaxed">{post.excerpt}</p>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-500">
              <span className="inline-flex items-center gap-2"><User className="h-4 w-4" />{post.authorName || SITE_NAME}</span>
              {post.publishedAt && <span className="inline-flex items-center gap-2"><Calendar className="h-4 w-4" />{formatDate(post.publishedAt)}</span>}
              <span className="inline-flex items-center gap-2"><Clock className="h-4 w-4" />{post.readingMinutes} min read</span>
            </div>
          </div>
        </header>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-2 pt-8">
          <div className="relative aspect-[1200/630] w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
            <Image
              src={blogCoverUrl(post)}
              alt={blogCoverAlt(post)}
              fill
              unoptimized
              preload
              sizes="(max-width: 1280px) 100vw, 1200px"
              className="object-cover"
            />
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <ArticleFigure figure={(post as any).figure || figureForPost(post)} />
          <MarkdownPreview content={post.content} />
        </div>
      </article>

      {related.length > 0 && (
        <section className="border-t border-gray-200 bg-soft-white py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-charcoal mb-8">Related posts</h2>
            <div className="grid gap-6 md:grid-cols-3">
              {related.map((r) => (
                <Link key={r.id} href={`/blog/${r.slug}`} className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-sm transition-shadow">
                  <div className="relative aspect-[16/9] bg-gray-100">
                    <Image src={blogCoverUrl(r)} alt={blogCoverAlt(r)} fill unoptimized loading="lazy" sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" />
                  </div>
                  <div className="p-6">
                    <p className="text-xs text-gray-500">{formatDate(r.publishedAt)} · {r.readingMinutes} min read</p>
                    <h3 className="mt-3 text-lg font-semibold text-charcoal">{r.title}</h3>
                    <p className="mt-2 text-sm text-gray-600 line-clamp-3">{r.excerpt}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="border-t border-gray-200 py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-charcoal">Ready to build real EV skills?</h2>
          <p className="mt-4 text-gray-600 max-w-2xl mx-auto">Explore EV Academy programmes or create a free account to start learning.</p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/courses" className="inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-medium">Browse programmes <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/auth/register" className="inline-flex items-center justify-center gap-2 border border-gray-300 px-6 py-3 rounded-lg hover:bg-gray-50 font-medium text-charcoal">Create free account</Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white pt-32"><div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-gray-500">Loading post…</div></div>}>
      <BlogPostContent params={params} />
    </Suspense>
  );
}
