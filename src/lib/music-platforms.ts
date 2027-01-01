import "server-only";
import { resolveItunesSong } from "@/lib/platforms/itunes";
import {
  resolveJioSaavnPlaylist,
  resolveJioSaavnSong,
} from "@/lib/platforms/jiosaavn";
import {
  resolveSpotifyPlaylist,
  resolveSpotifySong,
} from "@/lib/platforms/spotify";
import {
  resolveYouTubePlaylist,
  resolveYouTubeSong,
} from "@/lib/platforms/youtube-music";
import type {
  EnrichedPlaylistMetadata,
  EnrichedSongMetadata,
} from "@/types/music";

export async function enrichSongAcrossPlatforms(
  name: string,
  artist: string,
): Promise<EnrichedSongMetadata> {
  const [spotify, youtube, jiosaavn, itunes] = await Promise.all([
    resolveSpotifySong(name, artist),
    resolveYouTubeSong(name, artist),
    resolveJioSaavnSong(name, artist),
    resolveItunesSong(name, artist),
  ]);

  return {
    artworkUrl:
      spotify?.artworkUrl ??
      itunes?.artworkUrl ??
      jiosaavn?.artworkUrl ??
      youtube?.artworkUrl,
    fullAudioUrl: jiosaavn?.fullAudioUrl,
    previewUrl:
      jiosaavn?.fullAudioUrl ??
      itunes?.previewUrl ??
      spotify?.previewUrl ??
      jiosaavn?.previewUrl,
    album: spotify?.album ?? itunes?.album ?? jiosaavn?.album,
    releaseYear:
      spotify?.releaseYear ?? itunes?.releaseYear ?? jiosaavn?.releaseYear,
    youtubeVideoId: youtube?.youtubeVideoId,
    youtubeMusicUrl: youtube?.youtubeMusicUrl,
    youtubeUrl: youtube?.youtubeUrl,
    jioSaavnUrl: jiosaavn?.jioSaavnUrl,
    spotifyTrackId: spotify?.spotifyTrackId,
    spotifyUrl: spotify?.spotifyUrl,
    appleMusicUrl: itunes?.appleMusicUrl,
  };
}

export async function enrichPlaylistAcrossPlatforms(
  name: string,
  genres: string[],
  language: string,
): Promise<EnrichedPlaylistMetadata> {
  const [spotify, youtube, jiosaavn] = await Promise.all([
    resolveSpotifyPlaylist(`${name} ${genres[0] ?? ""}`.trim()),
    resolveYouTubePlaylist(name, genres),
    resolveJioSaavnPlaylist(name, genres, language),
  ]);

  return {
    artworkUrl: spotify?.artworkUrl ?? jiosaavn?.artworkUrl,
    youtubePlaylistId: youtube?.youtubePlaylistId,
    youtubeMusicUrl: youtube?.youtubeMusicUrl,
    jioSaavnUrl: jiosaavn?.jioSaavnUrl,
    spotifyPlaylistId: spotify?.spotifyPlaylistId,
    spotifyUrl: spotify?.spotifyUrl,
  };
}
