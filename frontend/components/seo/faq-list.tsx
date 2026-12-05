import Link from "next/link";
import type { FaqItem } from "@/lib/faq";

// Question-style headings (h3) with a short direct answer first. Answers are always in the
// HTML, even while a question is collapsed, so search engines and AI assistants can read them.
export function FaqList({ faqs }: { faqs: FaqItem[] }) {
  return (
    <div className="border-t border-white/10">
      {faqs.map((item) => (
        <details key={item.q} className="group border-b border-white/10">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-left [&::-webkit-details-marker]:hidden">
            <h3 className="text-base font-medium text-white/80 transition-colors group-hover:text-white">
              {item.q}
            </h3>
            <span className="relative flex h-5 w-5 shrink-0 items-center justify-center" aria-hidden="true">
              <span className="absolute h-px w-3 bg-white/50" />
              <span className="absolute h-3 w-px bg-white/50 transition-transform duration-300 group-open:rotate-90 group-open:opacity-0" />
            </span>
          </summary>
          <div className="pb-6 pr-10">
            <p className="max-w-xl text-sm leading-relaxed text-white/60">{item.a}</p>
            {item.link && (
              <Link
                href={item.link.href}
                className="mt-4 inline-block text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-soft transition-colors hover:text-white"
              >
                {item.link.label} →
              </Link>
            )}
          </div>
        </details>
      ))}
    </div>
  );
}
