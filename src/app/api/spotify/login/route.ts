import { type NextRequest, NextResponse } from "next/server";
import {
  cookieOptions,
  createOAuthState,
  getRedirectUri,
  getSpotifyCredentials,
  OAUTH_STATE_COOKIE,
  OAUTH_STATE_MAX_AGE_SECONDS,
} from "@/lib/spotify-auth";
import { renderSpotifyAuthPage } from "@/lib/spotify-auth-page";

const SCOPES = "playlist-modify-public playlist-modify-private";

export async function GET(request: NextRequest) {
  const credentials = getSpotifyCredentials();
  if (!credentials) return renderSpotifyAuthPage("not-configured");

  const state = createOAuthState();
  const params = new URLSearchParams({
    client_id: credentials.clientId,
    response_type: "code",
    redirect_uri: getRedirectUri(request),
    scope: SCOPES,
    state,
    show_dialog: "false",
  });

  const response = NextResponse.redirect(
    `https://accounts.spotify.com/authorize?${params}`,
  );
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(
    OAUTH_STATE_COOKIE,
    state,
    cookieOptions(request, OAUTH_STATE_MAX_AGE_SECONDS),
  );
  return response;
}
