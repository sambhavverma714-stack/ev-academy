import { Suspense } from 'react';
import BlogEditor from '@/components/admin/blog-editor';

async function EditBlogPostContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BlogEditor postId={id} />;
}

export default function EditBlogPostPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white flex items-center justify-center text-gray-500">Loading…</div>}>
      <EditBlogPostContent params={params} />
    </Suspense>
  );
}
