import "server-only";
import {
  CATALOG_REVALIDATE_SECONDS,
  resolveOrNull,
} from "@/lib/platforms/fetch-catalog";
import { requestYouTubeMusic } from "@/lib/platforms/youtube-client";
import { BROWSER_USER_AGENT, extractPrimaryArtist } from "@/lib/utils";
import type { GeneratedYouTubePlaylistLinks } from "@/types/music";

const SONGS_FILTER = "EgWKAQIIAWoKEAkQBRAKEAMQBA%3D%3D";
const PLAYLISTS_FILTER = "EgWKAQIoAWoKEAkQBRAKEAMQBA%3D%3D";
const VIDEO_ID_PATTERN = /"videoId":"([a-zA-Z0-9_-]{11})"/;
const BROWSE_ID_PATTERN = /"browseId":"VL([a-zA-Z0-9_-]+)"/;
const PLAYLIST_ID_PATTERN = /"playlistId":"((?:PL|OL|RD)[a-zA-Z0-9_-]+)"/;
const MAX_QUEUE_VIDEOS = 50;

async function search(query: string, params?: string): Promise<string> {
  const res = await requestYouTubeMusic(
    "search",
    { query, ...(params ? { params } : {}) },
    { timeoutMs: 4000, revalidate: CATALOG_REVALIDATE_SECONDS },
  );
  return res.ok ? res.text() : "";
}

/** A failed filtered search still falls back to the unfiltered one. */
async function searchText(query: string, params?: string): Promise<string> {
  return (await resolveOrNull(() => search(query, params))) ?? "";
}

export async function resolveYouTubeSong(name: string, artist: string) {
  const query = `${name} ${extractPrimaryArtist(artist)}`.trim();

  // The unfiltered search also covers videos, live takes, and regional uploads.
  const videoId =
    (await searchText(query, SONGS_FILTER)).match(VIDEO_ID_PATTERN)?.[1] ??
    (await searchText(query)).match(VIDEO_ID_PATTERN)?.[1];
  if (!videoId) return null;

  return {
    youtubeVideoId: videoId,
    youtubeMusicUrl: `https://music.youtube.com/watch?v=${videoId}`,
    youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
    artworkUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
  };
}

export async function resolveYouTubePlaylist(name: string, genres: string[]) {
  const query = `${name} ${genres.slice(0, 2).join(" ")}`.trim();
  const filtered = await searchText(query, PLAYLISTS_FILTER);
  let listId = filtered.match(BROWSE_ID_PATTERN)?.[1];

  if (!listId) {
    const general = await searchText(`${query} playlist`);
    listId =
      general.match(BROWSE_ID_PATTERN)?.[1] ??
      general.match(PLAYLIST_ID_PATTERN)?.[1];
  }
  if (!listId) return null;

  return {
    youtubePlaylistId: listId,
    youtubeMusicUrl: `https://music.youtube.com/playlist?list=${listId}`,
  };
}

/** Asks YouTube for an anonymous queue and reads its ID from the redirect. */
export async function generateYouTubePlaylistLinks(
  videoIds: string[],
): Promise<GeneratedYouTubePlaylistLinks> {
  const validIds = videoIds.filter(Boolean).slice(0, MAX_QUEUE_VIDEOS);
  if (validIds.length === 0) return {};

  const watchVideosUrl = `https://www.youtube.com/watch_videos?video_ids=${validIds.join(",")}`;
  const location = await resolveOrNull(async () => {
    const res = await fetch(watchVideosUrl, {
      redirect: "manual",
      headers: { "User-Agent": BROWSER_USER_AGENT },
      signal: AbortSignal.timeout(3500),
      cache: "no-store",
    });
    return res.headers.get("location");
  });

  const listId = location?.match(/[?&]list=([^&]+)/)?.[1];
  if (!listId) {
    return {
      youtubePlaylistUrl: watchVideosUrl,
      youtubeMusicPlaylistUrl: `https://music.youtube.com/watch?v=${validIds[0]}`,
      youtubeQueueUrl: watchVideosUrl,
    };
  }

  return {
    playlistId: listId,
    youtubePlaylistUrl: `https://www.youtube.com/playlist?list=${listId}`,
    youtubeMusicPlaylistUrl: `https://music.youtube.com/watch?v=${validIds[0]}&list=${listId}`,
    youtubeQueueUrl: `https://www.youtube.com/watch?v=${validIds[0]}&list=${listId}`,
  };
}
