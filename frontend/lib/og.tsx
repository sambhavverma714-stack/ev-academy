import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_TAGLINE } from "./site";

// Text-only social preview image (no logo file exists yet). Colours match the site theme.
export const OG_SIZE = { width: 1200, height: 630 };

export function renderOgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#05070a",
          padding: 72,
          color: "#f2f4f7",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 20, height: 20, background: "#2f6bff" }} />
          <div style={{ fontSize: 34, letterSpacing: 6, textTransform: "uppercase", color: "#8fb4ff" }}>
            {SITE_NAME}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, maxWidth: 980 }}>{SITE_TAGLINE}</div>
          <div style={{ marginTop: 28, fontSize: 32, color: "#9aa3b2", maxWidth: 980 }}>
            High-voltage safety, battery diagnostics, charging, drive systems and HV wiring. Verifiable certificates.
          </div>
        </div>
        <div style={{ height: 6, width: 220, background: "#2f6bff" }} />
      </div>
    ),
    { ...OG_SIZE }
  );
}
