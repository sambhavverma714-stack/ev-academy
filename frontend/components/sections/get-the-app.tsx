import Link from "next/link";
import { Smartphone } from "lucide-react";
import { InstallWebApp } from "@/components/pwa/install-button";
import { APP_STORE_URL, PLAY_STORE_URL } from "@/lib/app";

const storeButton =
  "inline-flex items-center justify-center border border-white/20 px-6 py-3.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/80 transition-colors hover:border-white/60 hover:text-white";

// "Get the app" block. Plain markup (no hooks), so it works in server and client pages.
export function GetTheApp() {
  return (
    <section className="border-t border-white/10 bg-[#070a0e]" aria-labelledby="get-the-app">
      <div className="mx-auto grid max-w-[1400px] gap-10 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div>
          <p className="eyebrow flex items-center gap-2 text-white/35">
            <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            Mobile app
          </p>
          <h2 id="get-the-app" className="mt-5 display text-4xl text-white sm:text-5xl">
            Get the EV Academy app.
          </h2>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-white/55">
            Sign in on your phone with a 4-digit code sent to your email. It is the same EV Academy
            account you use on the website.
          </p>
          <Link
            href="/app"
            className="mt-6 inline-block text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-soft transition-colors hover:text-white"
          >
            How the app works →
          </Link>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
          <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className={storeButton}>
            Get it on Google Play
          </a>
          <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" className={storeButton}>
            Download on the App Store
          </a>
          <InstallWebApp />
        </div>
      </div>
    </section>
  );
}
