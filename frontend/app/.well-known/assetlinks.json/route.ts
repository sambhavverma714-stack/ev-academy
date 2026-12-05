import { connection } from "next/server";

function env(name: string) {
  return process.env[name]?.trim() || "";
}

export async function GET() {
  await connection();
  const packageName = env("ANDROID_PACKAGE_NAME");
  const fingerprints = env("ANDROID_SHA256_FINGERPRINTS")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);

  if (!packageName || fingerprints.length === 0) {
    return new Response("Not found", { status: 404 });
  }

  return Response.json([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: packageName,
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ]);
}
