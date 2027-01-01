import "server-only";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";

// Only these fixed results can appear in the page. Query parameters and
// upstream error texts never reach the HTML.
const RESULTS = {
  connected: {
    type: "SPOTIFY_AUTH_SUCCESS",
    status: 200,
    text: "Connected to Spotify. You can close this window.",
  },
  cancelled: {
    type: "SPOTIFY_AUTH_ERROR",
    status: 200,
    text: "Spotify authorization was cancelled. You can close this window.",
  },
  "invalid-state": {
    type: "SPOTIFY_AUTH_ERROR",
    status: 400,
    text: "This Spotify sign-in link has expired. Close this window and try again.",
  },
  "not-configured": {
    type: "SPOTIFY_AUTH_ERROR",
    status: 500,
    text: "Spotify sign-in is not configured on this server.",
  },
  failed: {
    type: "SPOTIFY_AUTH_ERROR",
    status: 502,
    text: "Spotify did not complete the sign-in. Close this window and try again.",
  },
} as const;

export type SpotifyAuthResult = keyof typeof RESULTS;

const SCRIPT = `if (window.opener) {
  window.opener.postMessage({ type: document.body.dataset.type }, window.location.origin);
  window.close();
}`;
const SCRIPT_HASH = createHash("sha256").update(SCRIPT).digest("base64");
const PAGE_CSP = [
  "default-src 'none'",
  `script-src 'sha256-${SCRIPT_HASH}'`,
  "style-src 'unsafe-inline'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join("; ");

/** The popup page: tells its opener the result and closes itself. */
export function renderSpotifyAuthPage(result: SpotifyAuthResult) {
  const { type, status, text } = RESULTS[result];
  return new NextResponse(
    `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Spotify sign-in | Moodify</title></head>
<body data-type="${type}" style="background:#09090b;color:#f4f4f5;font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center">
<p>${text}</p>
<script>${SCRIPT}</script>
</body>
</html>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": PAGE_CSP,
        "Cache-Control": "no-store",
      },
    },
  );
}
