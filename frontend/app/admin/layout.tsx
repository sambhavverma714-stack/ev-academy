import type { Metadata } from "next";
import { NO_INDEX } from "@/lib/seo";

// Private area: keep it out of search results.
export const metadata: Metadata = NO_INDEX;

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
