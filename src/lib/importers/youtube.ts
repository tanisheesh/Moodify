import "server-only";
import { UserFacingError } from "@/lib/errors";
import { readList, readText, walkJson } from "@/lib/json";
import { requestYouTubeMusic } from "@/lib/platforms/youtube-client";
import type { ImportedPlaylistInfo, RawPlaylistTrack } from "@/types/music";

interface ParsedPlaylist {
  title?: string;
  coverUrl?: string;
  tracks: RawPlaylistTrack[];
}

const FLEX_TEXT = ["musicResponsiveListItemFlexColumnRenderer", "text", "runs"];

/** Returns null when the node is not one of YouTube's three track layouts. */
function readTrack(node: Record<string, unknown>): RawPlaylistTrack | null {
  const listItem = node.musicResponsiveListItemRenderer;
  if (listItem) {
    return {
      name: readText(listItem, "flexColumns", 0, ...FLEX_TEXT, 0, "text") ?? "",
      artist: readList(listItem, "flexColumns", 1, ...FLEX_TEXT)
        .map((run) => readText(run, "text") ?? "")
        .join(""),
    };
  }

  const panelVideo = node.playlistPanelVideoRenderer;
  if (panelVideo) {
    return {
      name: readText(panelVideo, "title", "runs", 0, "text") ?? "",
      artist: readText(panelVideo, "longBylineText", "runs", 0, "text") ?? "",
    };
  }

  const legacyVideo = node.playlistVideoRenderer;
  if (legacyVideo) {
    return {
      name: readText(legacyVideo, "title", "runs", 0, "text") ?? "",
      artist: readText(legacyVideo, "shortBylineText", "runs", 0, "text") ?? "",
    };
  }
  return null;
}

async function parseResponse(res: Response): Promise<ParsedPlaylist> {
  const playlist: ParsedPlaylist = { tracks: [] };
  if (!res.ok) return playlist;

  walkJson(await res.json(), (node) => {
    playlist.title ??=
      readText(node, "musicDetailHeaderRenderer", "title", "runs", 0, "text") ??
      readText(
        node,
        "musicResponsiveHeaderRenderer",
        "title",
        "runs",
        0,
        "text",
      );
    playlist.coverUrl ??= readText(
      readList(node, "musicThumbnailRenderer", "thumbnail", "thumbnails").at(
        -1,
      ),
      "url",
    );

    const track = readTrack(node);
    if (!track) return false;
    const name = track.name.trim();
    if (name) playlist.tracks.push({ name, artist: track.artist.trim() });
    return true;
  });
  return playlist;
}

export async function importYouTubePlaylist(
  url: URL,
): Promise<ImportedPlaylistInfo> {
  const listId = url.searchParams.get("list")?.replace(/^VL/, "");
  if (!listId) {
    throw new UserFacingError(
      "No 'list=' parameter found in YouTube URL. Please paste a YouTube or YouTube Music playlist URL.",
    );
  }

  let playlist = await parseResponse(
    await requestYouTubeMusic(
      "browse",
      { browseId: `VL${listId}` },
      { timeoutMs: 6500 },
    ),
  );

  // Generated queues (TLGG...) and radio mixes (RD...) only exist behind "next".
  if (playlist.tracks.length === 0) {
    const videoId = url.searchParams.get("v");
    const queue = await parseResponse(
      await requestYouTubeMusic(
        "next",
        { playlistId: listId, ...(videoId ? { videoId } : {}) },
        { timeoutMs: 6000 },
      ),
    );
    playlist = {
      title: playlist.title ?? queue.title,
      coverUrl: playlist.coverUrl ?? queue.coverUrl,
      tracks: queue.tracks,
    };
  }

  return {
    platform: "youtube",
    title: playlist.title ?? "YouTube Music Playlist",
    coverUrl: playlist.coverUrl,
    sourceUrl: `https://music.youtube.com/playlist?list=${encodeURIComponent(listId)}`,
    totalFound: playlist.tracks.length,
    tracks: playlist.tracks,
  };
}
