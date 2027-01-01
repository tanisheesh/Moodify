import "server-only";
import { readPath, readText } from "@/lib/json";
import { fetchCatalogJson, resolveOrNull } from "@/lib/platforms/fetch-catalog";
import { decodeHtmlEntities, extractPrimaryArtist } from "@/lib/utils";

const STREAM_REVALIDATE_SECONDS = 3600;

function buildApiUrl(call: string, params: Record<string, string>): string {
  const query = new URLSearchParams({
    __call: call,
    _format: "json",
    _marker: "0",
    api_version: "4",
    ctx: "web6dot0",
    ...params,
  });
  return `https://www.jiosaavn.com/api.php?${query}`;
}

async function searchFirst(
  call: "search.getResults" | "search.getPlaylistResults",
  query: string,
  timeoutMs: number,
): Promise<unknown> {
  const url = buildApiUrl(call, { n: "1", p: "1", q: query });
  return readPath(await fetchCatalogJson(url, { timeoutMs }), "results", 0);
}

function upgradeArtwork(item: unknown): string | undefined {
  return readText(item, "image")
    ?.replace("150x150", "500x500")
    .replace("50x50", "500x500");
}

/** Without a stream token the track still has its links and short preview. */
async function resolveStreamUrl(item: unknown): Promise<string | undefined> {
  const encryptedUrl = readText(item, "more_info", "encrypted_media_url");
  if (!encryptedUrl) return undefined;

  const auth = await resolveOrNull(() =>
    fetchCatalogJson(
      buildApiUrl("song.generateAuthToken", {
        url: encryptedUrl,
        bitrate: "320",
      }),
      { timeoutMs: 2500, revalidate: STREAM_REVALIDATE_SECONDS },
    ),
  );
  return readText(auth, "auth_url");
}

export function resolveJioSaavnSong(name: string, artist: string) {
  return resolveOrNull(async () => {
    const item = await searchFirst(
      "search.getResults",
      `${name} ${extractPrimaryArtist(artist)}`,
      3500,
    );
    const jioSaavnUrl = readText(item, "perma_url");
    if (!jioSaavnUrl) return null;

    const fullAudioUrl = await resolveStreamUrl(item);
    return {
      jioSaavnUrl,
      artworkUrl: upgradeArtwork(item),
      fullAudioUrl,
      previewUrl: fullAudioUrl ?? readText(item, "more_info", "vlink"),
      album:
        decodeHtmlEntities(readText(item, "more_info", "album")) || undefined,
      releaseYear: readText(item, "year"),
    };
  });
}

export function resolveJioSaavnPlaylist(
  name: string,
  genres: string[],
  language: string,
) {
  return resolveOrNull(async () => {
    const call = "search.getPlaylistResults";
    const query = `${name} ${language} ${genres[0] ?? ""}`.trim();
    let item = await searchFirst(call, query, 3500);

    if (!readText(item, "perma_url") && genres[0]) {
      item = await searchFirst(call, `${language} ${genres[0]} hits`, 3000);
    }

    const jioSaavnUrl = readText(item, "perma_url");
    return jioSaavnUrl
      ? { jioSaavnUrl, artworkUrl: upgradeArtwork(item) }
      : null;
  });
}
