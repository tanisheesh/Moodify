import "server-only";
import { UserFacingError } from "@/lib/errors";
import { readText, walkJson } from "@/lib/json";
import { parsePlaylistUrl } from "@/lib/playlist-url";
import { BROWSER_USER_AGENT, decodeHtmlEntities } from "@/lib/utils";
import type { ImportedPlaylistInfo, RawPlaylistTrack } from "@/types/music";

const APPLE_MUSIC_ORIGIN = "https://music.apple.com";
const MAX_REDIRECTS = 3;
const SERVER_DATA_PATTERN =
  /<script type="application\/json" id="serialized-server-data">([\s\S]*?)<\/script>/;

/**
 * The host is always music.apple.com. Redirects are followed by hand so that a
 * redirect can never point the server at another host.
 */
async function fetchPlaylistPage(url: URL): Promise<string> {
  const signal = AbortSignal.timeout(6500);
  let path = url.pathname;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const requestUrl = `${APPLE_MUSIC_ORIGIN}${path}`;
    const res = await fetch(requestUrl, {
      headers: { "User-Agent": BROWSER_USER_AGENT },
      redirect: "manual",
      signal,
      cache: "no-store",
    });
    if (res.ok) return res.text();

    const location = res.headers.get("location");
    if (!location || !URL.canParse(location, requestUrl)) break;
    const next = parsePlaylistUrl(new URL(location, requestUrl).href);
    if (next?.platform !== "apple-music") break;
    path = next.url.pathname;
  }
  throw new UserFacingError("Could not load Apple Music playlist.");
}

export async function importAppleMusicPlaylist(
  url: URL,
): Promise<ImportedPlaylistInfo> {
  const html = await fetchPlaylistPage(url);
  const serverData = html.match(SERVER_DATA_PATTERN)?.[1];
  if (!serverData) {
    throw new UserFacingError("Could not parse Apple Music playlist tracks.");
  }

  const tracks: RawPlaylistTrack[] = [];
  walkJson(JSON.parse(serverData), (node) => {
    const name = readText(node, "title")?.trim();
    if (readText(node, "contentDescriptor", "kind") !== "song" || !name) {
      return false;
    }
    const artist =
      readText(node, "subtitleLinks", 0, "title") ??
      readText(node, "artistName") ??
      "";
    tracks.push({ name, artist: artist.trim() });
    return true;
  });

  const title = html
    .match(/<meta property="og:title" content="([^"]+)"/)?.[1]
    ?.replace(/ on Apple Music$/i, "");

  return {
    platform: "apple-music",
    title: decodeHtmlEntities(title) || "Apple Music Playlist",
    coverUrl: html.match(/<meta property="og:image" content="([^"]+)"/)?.[1],
    sourceUrl: `${APPLE_MUSIC_ORIGIN}${url.pathname}`,
    totalFound: tracks.length,
    tracks,
  };
}
