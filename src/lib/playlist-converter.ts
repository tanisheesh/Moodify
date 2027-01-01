import "server-only";
import { cleanTrackTitles } from "@/lib/clean-track-titles";
import { UserFacingError } from "@/lib/errors";
import { importAppleMusicPlaylist } from "@/lib/importers/apple-music";
import { importJioSaavnPlaylist } from "@/lib/importers/jiosaavn";
import { importSpotifyPlaylist } from "@/lib/importers/spotify";
import { importYouTubePlaylist } from "@/lib/importers/youtube";
import { enrichSongAcrossPlatforms } from "@/lib/music-platforms";
import { generateYouTubePlaylistLinks } from "@/lib/platforms/youtube-music";
import { parsePlaylistUrl } from "@/lib/playlist-url";
import type {
  ConvertedTrack,
  ImportedPlaylistInfo,
  PlaylistConversionResult,
  RawPlaylistTrack,
  SourcePlatform,
} from "@/types/music";

const MAX_TRACKS_TO_CONVERT = 50;
const BATCH_SIZE = 10;

const IMPORTERS: Record<
  SourcePlatform,
  (url: URL) => Promise<ImportedPlaylistInfo>
> = {
  spotify: importSpotifyPlaylist,
  youtube: importYouTubePlaylist,
  jiosaavn: importJioSaavnPlaylist,
  "apple-music": importAppleMusicPlaylist,
};

async function enrichInBatches(
  tracks: RawPlaylistTrack[],
): Promise<ConvertedTrack[]> {
  const converted: ConvertedTrack[] = [];
  for (let start = 0; start < tracks.length; start += BATCH_SIZE) {
    const batch = tracks.slice(start, start + BATCH_SIZE);
    converted.push(
      ...(await Promise.all(
        batch.map(async ({ name, artist }, offset) => ({
          position: start + offset + 1,
          name,
          artist,
          ...(await enrichSongAcrossPlatforms(name, artist)),
        })),
      )),
    );
  }
  return converted;
}

export async function convertPlaylistFromUrl(
  playlistUrl: string,
): Promise<PlaylistConversionResult> {
  const parsed = parsePlaylistUrl(playlistUrl);
  if (!parsed) {
    throw new UserFacingError(
      "Unsupported URL. Paste a public playlist link from Spotify, YouTube / YouTube Music, JioSaavn, or Apple Music.",
    );
  }

  const imported = await IMPORTERS[parsed.platform](parsed.url);
  if (imported.tracks.length === 0) {
    throw new UserFacingError(
      "No tracks found in this playlist. Make sure it is public and not empty.",
    );
  }

  const sourceTracks = imported.tracks.slice(0, MAX_TRACKS_TO_CONVERT);
  const tracks = await enrichInBatches(
    imported.platform === "youtube"
      ? await cleanTrackTitles(sourceTracks)
      : sourceTracks,
  );

  const links = await generateYouTubePlaylistLinks(
    tracks.flatMap((track) => track.youtubeVideoId ?? []),
  );

  return {
    source: {
      platform: imported.platform,
      title: imported.title,
      coverUrl: imported.coverUrl,
      sourceUrl: imported.sourceUrl,
      totalFound: imported.totalFound,
      convertedCount: tracks.length,
    },
    tracks,
    youtubePlaylistUrl: links.youtubePlaylistUrl,
    youtubeMusicPlaylistUrl: links.youtubeMusicPlaylistUrl,
    youtubeQueueUrl: links.youtubeQueueUrl,
    spotifyTrackUris: tracks.flatMap((track) =>
      track.spotifyTrackId ? `spotify:track:${track.spotifyTrackId}` : [],
    ),
  };
}
