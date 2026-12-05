import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { GetTheApp } from "@/components/sections/get-the-app";
import { APP_LOGIN_LINK } from "@/lib/app";
import { JsonLd, breadcrumbSchema } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Mobile app",
  description:
    "Get the EV Academy app for iOS and Android. Sign in with a one-time code sent to your email, using the same account as the website.",
  path: "/app",
});

const steps = [
  { title: "Install the app", copy: "Download EV Academy from Google Play or the App Store." },
  { title: "Enter your email", copy: "Tap Start, then Sign up or Login, and enter your email address." },
  { title: "Type the 4-digit code", copy: "We email you a code that works for 5 minutes. Enter it to sign in." },
];

export default function AppPage() {
  return (
    <div className="bg-ink">
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Mobile app", path: "/app" },
        ])}
      />

      <section className="relative overflow-hidden border-b border-white/10 pb-16 pt-32 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 grid-lines opacity-30" />
        <div className="relative mx-auto max-w-[1400px] px-5 sm:px-8">
          <Breadcrumbs trail={[{ name: "Home", href: "/" }, { name: "Mobile app" }]} />
          <h1 className="mt-8 display max-w-3xl text-[clamp(2.4rem,5.5vw,4.2rem)] text-white">
            The EV Academy mobile app.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/60">
            Sign in to EV Academy on your phone with a one-time code sent to your email. It is the same
            account you use on the website, so there is no new password to remember.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 sm:py-24">
        <h2 className="display text-3xl text-white sm:text-4xl">How do I sign in to the app?</h2>
        <ol className="mt-10 grid gap-px bg-white/10 md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className="bg-ink p-6">
              <p className="font-mono text-[10px] tracking-widest text-white/30">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="mt-4 text-base font-medium text-white/90">{step.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-white/50">{step.copy}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-sm text-white/50">
          Already installed?{" "}
          <a href={APP_LOGIN_LINK} className="text-accent-soft underline-offset-4 hover:underline">
            Open the app
          </a>
          .
        </p>
      </section>

      <GetTheApp />
    </div>
  );
}
