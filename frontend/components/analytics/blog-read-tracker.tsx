'use client';
import { useEffect } from 'react';
import { markBlogReadOnce } from '@/lib/analytics';

export function BlogReadTracker({ slug }: { slug: string }) {
  useEffect(() => {
    let fired = false;
    const onScroll = () => {
      if (fired) return;
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      if (max <= 0) return;
      const pct = el.scrollTop / max;
      if (pct >= 0.6) {
        fired = true;
        markBlogReadOnce(slug);
        window.removeEventListener('scroll', onScroll);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [slug]);
  return null;
}
