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
      <div className="min-h-screen bg-white">
        <section className="pt-32 pb-16 bg-soft-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-4xl font-bold text-charcoal mb-4">Verify a Certificate</h1>
            <p className="text-xl text-gray-600">Enter the certificate ID to verify its authenticity</p>
          </div>
        </section>
        <Suspense fallback={<div className="py-16"><div className="max-w-2xl mx-auto px-4 text-gray-600">Loading verification form...</div></div>}>
          <VerifyContent />
        </Suspense>
      </div>
    </>
  );
}
