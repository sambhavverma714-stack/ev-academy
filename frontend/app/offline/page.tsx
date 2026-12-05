import type { Metadata } from "next";
import Link from "next/link";
import { NO_INDEX } from "@/lib/seo";

// Shown by the service worker when a page cannot be loaded without an internet connection.
export const metadata: Metadata = { title: "You are offline", ...NO_INDEX };

export default function OfflinePage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-5 pt-20 text-center">
      <p className="eyebrow text-white/35">No connection</p>
      <h1 className="mt-5 display text-4xl text-white">You are offline.</h1>
      <p className="mt-5 max-w-md text-sm leading-relaxed text-white/55">
        EV Academy needs an internet connection to load this page. Check your connection and try again.
      </p>
      <Link
        href="/"
        className="mt-8 bg-white px-6 py-3.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-ink transition-colors hover:bg-accent-soft"
      >
        Try again
      </Link>
    </div>
  );
}
