import { connection } from "next/server";

function env(name: string) {
  return process.env[name]?.trim() || "";
}

export async function GET() {
  await connection();
  const teamId = env("APPLE_TEAM_ID");
  const bundleId = env("APPLE_BUNDLE_ID");

  if (!teamId || !bundleId) {
    return new Response("Not found", { status: 404 });
  }

  const appID = `${teamId}.${bundleId}`;
  return Response.json({
    applinks: {
      details: [
        {
          appIDs: [appID],
          components: [{ "/": "/app/*" }],
        },
      ],
    },
  });
}
