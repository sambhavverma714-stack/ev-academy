"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const buttonClass =
  "inline-flex items-center justify-center border border-accent-soft/60 px-6 py-3.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-accent-soft transition-colors hover:border-white hover:text-white";

// Browser facts that do not change while the page is open (false on the server).
const noSubscribe = () => () => {};
const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
const isIosSafari = () => {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
};

// Shows nothing unless the phone/browser can install the site:
//  - Android / desktop Chrome: an "Install web app" button.
//  - iPhone Safari: a short "Add to Home Screen" hint (Apple has no install button for websites).
export function InstallWebApp() {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [justInstalled, setJustInstalled] = useState(false);
  const standalone = useSyncExternalStore(noSubscribe, isStandalone, () => false);
  const iosSafari = useSyncExternalStore(noSubscribe, isIosSafari, () => false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    const onInstalled = () => setJustInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (standalone || justInstalled) return null;

  if (event) {
    return (
      <button
        type="button"
        className={buttonClass}
        onClick={async () => {
          await event.prompt();
          await event.userChoice;
          setEvent(null);
        }}
      >
        Install web app
      </button>
    );
  }

  if (iosSafari) {
    return (
      <p className="max-w-xs text-xs leading-relaxed text-white/50">
        On iPhone: tap the Share button, then &ldquo;Add to Home Screen&rdquo; to install the web app.
      </p>
    );
  }

  return null;
}
