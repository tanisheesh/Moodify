import "server-only";
import { readPath, readText } from "@/lib/json";
import { fetchCatalogJson, resolveOrNull } from "@/lib/platforms/fetch-catalog";
import { extractPrimaryArtist } from "@/lib/utils";

export function resolveItunesSong(name: string, artist: string) {
  return resolveOrNull(async () => {
    const term = encodeURIComponent(`${name} ${extractPrimaryArtist(artist)}`);
    const data = await fetchCatalogJson(
      `https://itunes.apple.com/search?term=${term}&entity=song&limit=1`,
      { timeoutMs: 3500 },
    );
    const match = readPath(data, "results", 0);
    if (!match) return null;

    return {
      appleMusicUrl: readText(match, "trackViewUrl"),
      artworkUrl: readText(match, "artworkUrl100")?.replace(
        /100x100bb/g,
        "600x600bb",
      ),
      previewUrl: readText(match, "previewUrl"),
      album: readText(match, "collectionName"),
      releaseYear: readText(match, "releaseDate")?.match(/^\d{4}/)?.[0],
    };
  });
}
