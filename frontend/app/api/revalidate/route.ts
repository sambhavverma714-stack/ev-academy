import { revalidateTag } from 'next/cache';
import { NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  const header = request.headers.get('x-revalidate-secret') || '';
  if (!secret || header !== secret) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: any = {};
  try { body = await request.json(); } catch { body = {}; }
  const tags = Array.isArray(body?.tags) ? body.tags.filter((t: any) => typeof t === 'string' && t.trim()) : [];
  const toRevalidate = tags.length > 0 ? tags : ['cms', 'blog'];

  for (const tag of toRevalidate) {
    revalidateTag(tag, 'max');
  }

  return Response.json({ revalidated: true, tags: toRevalidate, now: Date.now() });
}
