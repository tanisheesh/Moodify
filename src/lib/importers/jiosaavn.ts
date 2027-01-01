import "server-only";
import { UserFacingError } from "@/lib/errors";
import { readList, readText } from "@/lib/json";
import { decodeHtmlEntities } from "@/lib/utils";
import type { ImportedPlaylistInfo } from "@/types/music";

function readArtists(item: unknown): string | undefined {
  const names = readList(item, "more_info", "artistMap", "primary_artists")
    .map((artist) => readText(artist, "name"))
    .filter(Boolean)
    .join(", ");
  return names || readText(item, "subtitle");
}

export async function importJioSaavnPlaylist(
  url: URL,
): Promise<ImportedPlaylistInfo> {
  const token = url.pathname.split("/").filter(Boolean).at(-1);
  if (!token) {
    throw new UserFacingError("Invalid JioSaavn playlist URL.");
  }

  const query = new URLSearchParams({
    __call: "webapi.get",
    token,
    type: "playlist",
    p: "1",
    n: "50",
    includeMetaTags: "0",
    ctx: "web6dot0",
    api_version: "4",
    _format: "json",
    _marker: "0",
  });
  const res = await fetch(`https://www.jiosaavn.com/api.php?${query}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(6000),
    cache: "no-store",
  });
  if (res.status === 403 || res.status === 429) {
    throw new UserFacingError(
      "JioSaavn is refusing requests right now. Please try again later.",
    );
  }
  if (!res.ok) {
    throw new UserFacingError("Could not fetch JioSaavn playlist.");
  }

  const data: unknown = await res.json();
  const tracks = readList(data, "list")
    .map((item) => ({
      name: decodeHtmlEntities(readText(item, "title")),
      artist: decodeHtmlEntities(readArtists(item)),
    }))
    .filter((track) => track.name.length > 0);

  return {
    platform: "jiosaavn",
    title: decodeHtmlEntities(readText(data, "title")) || "JioSaavn Playlist",
    coverUrl: readText(data, "image")?.replace("150x150", "500x500"),
    sourceUrl: url.href,
    totalFound: tracks.length,
    tracks,
  };
}
