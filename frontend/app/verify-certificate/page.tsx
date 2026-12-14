import { Suspense } from "react";
import { JsonLd, breadcrumbSchema } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/seo";
import VerifyContent from "./verify-content";

export const metadata = pageMetadata({
  title: "Verify a certificate",
  description:
    "Check an EV Academy certificate ID to confirm it is genuine. The result shows the holder, the programme, the issue date and whether the certificate is valid or revoked.",
  path: "/verify-certificate",
});

export default function VerifyCertificatePage() {
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Verify a certificate", path: "/verify-certificate" },
        ])}
      />
      <Suspense fallback={<div className="min-h-screen bg-white" />}>
        <VerifyContent />
      </Suspense>
    </>
  );
}
