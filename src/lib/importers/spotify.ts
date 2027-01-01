import "server-only";
import { UserFacingError } from "@/lib/errors";
import { readList, readPath, readText } from "@/lib/json";
import { BROWSER_USER_AGENT, decodeHtmlEntities } from "@/lib/utils";
import type { ImportedPlaylistInfo } from "@/types/music";

const NEXT_DATA_PATTERN =
  /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/;

export async function importSpotifyPlaylist(
  url: URL,
): Promise<ImportedPlaylistInfo> {
  const playlistId = url.pathname.match(/\/playlist\/([a-zA-Z0-9]+)/)?.[1];
  if (!playlistId) {
    throw new UserFacingError(
      "Invalid Spotify playlist URL. Expected format: https://open.spotify.com/playlist/...",
    );
  }

  const res = await fetch(
    `https://open.spotify.com/embed/playlist/${playlistId}`,
    {
      headers: { "User-Agent": BROWSER_USER_AGENT },
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    },
  );
  if (!res.ok) {
    throw new UserFacingError(
      "Could not fetch Spotify playlist. Make sure the playlist is public.",
    );
  }

  const nextData = (await res.text()).match(NEXT_DATA_PATTERN)?.[1];
  if (!nextData) {
    throw new UserFacingError("Could not parse Spotify playlist metadata.");
  }

  const entity = readPath(
    JSON.parse(nextData),
    "props",
    "pageProps",
    "state",
    "data",
    "entity",
  );
  if (!entity) {
    throw new UserFacingError("Spotify playlist data not found.");
  }

  const tracks = readList(entity, "trackList")
    .map((item) => ({
      name: decodeHtmlEntities(readText(item, "title")),
      artist: decodeHtmlEntities(readText(item, "subtitle")),
    }))
    .filter((track) => track.name.length > 0);

  return {
    platform: "spotify",
    title:
      decodeHtmlEntities(
        readText(entity, "name") ?? readText(entity, "title"),
      ) || "Spotify Playlist",
    coverUrl:
      readText(entity, "coverArt", "sources", 0, "url") ??
      readText(entity, "images", 0, "url"),
    sourceUrl: `https://open.spotify.com/playlist/${playlistId}`,
    totalFound: tracks.length,
    tracks,
  };
}
