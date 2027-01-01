import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  cookieOptions,
  getRedirectUri,
  getSpotifyCredentials,
  isMatchingState,
  OAUTH_STATE_COOKIE,
  USER_TOKEN_COOKIE,
} from "@/lib/spotify-auth";
import { renderSpotifyAuthPage } from "@/lib/spotify-auth-page";

const TokenResponseSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().int().positive().default(3600),
});

type SpotifyCredentials = NonNullable<ReturnType<typeof getSpotifyCredentials>>;

async function exchangeCode(
  code: string,
  redirectUri: string,
  { clientId, clientSecret }: SpotifyCredentials,
) {
  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString(
    "base64",
  );
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    }),
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Token exchange returned HTTP ${res.status}`);
  return TokenResponseSchema.parse(await res.json());
}

async function handleCallback(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const expectedState = request.cookies.get(OAUTH_STATE_COOKIE)?.value;
  if (!isMatchingState(searchParams.get("state"), expectedState)) {
    return renderSpotifyAuthPage("invalid-state");
  }

  const code = searchParams.get("code");
  if (searchParams.has("error") || !code) {
    return renderSpotifyAuthPage("cancelled");
  }

  const credentials = getSpotifyCredentials();
  if (!credentials) return renderSpotifyAuthPage("not-configured");

  try {
    const token = await exchangeCode(
      code,
      getRedirectUri(request),
      credentials,
    );
    const response = renderSpotifyAuthPage("connected");
    response.cookies.set(
      USER_TOKEN_COOKIE,
      token.access_token,
      cookieOptions(request, token.expires_in),
    );
    return response;
  } catch (error) {
    console.error(
      "[spotify-callback]",
      error instanceof Error ? error.message : "unknown error",
    );
    return renderSpotifyAuthPage("failed");
  }
}

export async function GET(request: NextRequest) {
  const response = await handleCallback(request);
  // The state is single-use, whatever the outcome.
  response.cookies.set(OAUTH_STATE_COOKIE, "", cookieOptions(request, 0));
  return response;
}
