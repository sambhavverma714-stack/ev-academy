import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-5 pt-20 text-center">
      <p className="eyebrow text-white/35">404</p>
      <h1 className="mt-5 display text-4xl text-white">This page does not exist.</h1>
      <Link
        href="/courses"
        className="mt-8 border border-white/20 px-6 py-3.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/70 transition-colors hover:border-white/50 hover:text-white"
      >
        Browse the programmes
      </Link>
    </div>
  );
}
