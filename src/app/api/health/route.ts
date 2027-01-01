import { NextResponse } from "next/server";
import { getSpotifyCredentials } from "@/lib/spotify-auth";

export const dynamic = "force-dynamic";

const startedAt = Date.now();

/** Reports configuration only, so a health check never spends API quota. */
export function GET() {
  const checks = {
    app: "ok",
    groq: process.env.GROQ_API_KEY?.trim() ? "ok" : "error",
    spotify: getSpotifyCredentials() ? "ok" : "error",
  };
  const isHealthy = Object.values(checks).every((check) => check === "ok");

  return NextResponse.json(
    {
      status: isHealthy ? "ok" : "degraded",
      service: "moodify",
      uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
      timestamp: new Date().toISOString(),
      checks,
    },
    {
      status: isHealthy ? 200 : 503,
      headers: { "Cache-Control": "no-store, max-age=0" },
    },
  );
}
