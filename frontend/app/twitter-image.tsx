import { OG_SIZE, renderOgImage } from "@/lib/og";

export const alt = "EV Academy · Precision training for electric mobility";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderOgImage();
}
