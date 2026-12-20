'use client';
import { openCookieSettings } from './consent-banner';

export function CookieSettingsButton() {
  return (
    <button type="button" onClick={openCookieSettings} className="text-[10px] uppercase tracking-[0.2em] text-white/30 hover:text-white/70">
      Cookie settings
    </button>
  );
}
