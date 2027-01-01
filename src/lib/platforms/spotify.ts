import "server-only";
import { readList, readText } from "@/lib/json";
import { fetchCatalogJson, resolveOrNull } from "@/lib/platforms/fetch-catalog";
import { extractPrimaryArtist } from "@/lib/utils";

const TOKEN_EXPIRY_BUFFER_MS = 30_000;

let cachedToken: { token: string; expiresAt: number } | null = null;

async function getAppAccessToken(): Promise<string | null> {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;

  if (
    cachedToken &&
    Date.now() < cachedToken.expiresAt - TOKEN_EXPIRY_BUFFER_MS
  ) {
    return cachedToken.token;
  }

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString(
    "base64",
  );
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    signal: AbortSignal.timeout(3500),
    cache: "no-store",
  });
  if (!response.ok) return null;

  const data: unknown = await response.json();
  const token = readText(data, "access_token");
  if (!token) return null;

  const expiresIn = Number(readText(data, "expires_in") ?? 3600);
  cachedToken = { token, expiresAt: Date.now() + expiresIn * 1000 };
  return token;
}

async function searchSpotify(
  token: string,
  query: string,
  type: "track" | "playlist",
  timeoutMs: number,
): Promise<unknown> {
  const url = `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=${type}&limit=1`;
  const data = await fetchCatalogJson(url, {
    timeoutMs,
    headers: { Authorization: `Bearer ${token}` },
  });
  return readList(data, `${type}s`, "items").find(Boolean);
}

export function resolveSpotifySong(name: string, artist: string) {
  return resolveOrNull(async () => {
    const token = await getAppAccessToken();
    if (!token) return null;

    const primaryArtist = extractPrimaryArtist(artist);
    const strictQuery = `track:${name} artist:${primaryArtist}`;
    const track =
      (await searchSpotify(token, strictQuery, "track", 3500)) ??
      (await searchSpotify(token, `${name} ${primaryArtist}`, "track", 3000));

    const id = readText(track, "id");
    if (!id) return null;

    return {
      spotifyTrackId: id,
      spotifyUrl:
        readText(track, "external_urls", "spotify") ??
        `https://open.spotify.com/track/${id}`,
      artworkUrl: readText(track, "album", "images", 0, "url"),
      previewUrl: readText(track, "preview_url"),
      album: readText(track, "album", "name"),
      releaseYear: readText(track, "album", "release_date")?.slice(0, 4),
    };
  });
}

export function resolveSpotifyPlaylist(query: string) {
  return resolveOrNull(async () => {
    const token = await getAppAccessToken();
    if (!token) return null;

    const playlist = await searchSpotify(token, query, "playlist", 3500);
    const id = readText(playlist, "id");
    if (!id) return null;

    return {
      spotifyPlaylistId: id,
      spotifyUrl:
        readText(playlist, "external_urls", "spotify") ??
        `https://open.spotify.com/playlist/${id}`,
      artworkUrl: readText(playlist, "images", 0, "url"),
    };
  });
}
