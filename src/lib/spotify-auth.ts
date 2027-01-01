import "server-only";
import { randomBytes, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export const USER_TOKEN_COOKIE = "moodify_sp_user_token";
export const OAUTH_STATE_COOKIE = "moodify_sp_oauth_state";
export const OAUTH_STATE_MAX_AGE_SECONDS = 600;

export function getSpotifyCredentials() {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

/** Spotify rejects "localhost" redirect URIs, so loopback uses 127.0.0.1. */
export function getRedirectUri(request: NextRequest): string {
  const override = process.env.SPOTIFY_REDIRECT_URI?.trim();
  if (override) return override;

  const url = new URL("/api/spotify/callback", request.nextUrl.origin);
  if (url.hostname === "localhost") url.hostname = "127.0.0.1";
  return url.href;
}

export function cookieOptions(request: NextRequest, maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: getRedirectUri(request).startsWith("https:"),
    path: "/",
    maxAge,
  } as const;
}

export function createOAuthState(): string {
  return randomBytes(32).toString("hex");
}

export function isMatchingState(
  received: string | null,
  expected: string | undefined,
): boolean {
  if (!received || !expected) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
