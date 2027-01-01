"use client";

import { Check, Copy, Pause, Play } from "lucide-react";
import { useMemo, useState } from "react";
import { Artwork } from "@/components/artwork";
import { ConvertedTrackRow } from "@/components/converted-track-row";
import { PlatformLink } from "@/components/platform-link";
import { QueuePlayerBar } from "@/components/queue-player-bar";
import { SaveToSpotifyButton } from "@/components/save-to-spotify-button";
import type { DockedTrack } from "@/components/spotify-dock";
import { getStreamUrl, useQueuePlayer } from "@/hooks/use-queue-player";
import { toast } from "@/hooks/use-toast";
import type {
  ConvertedTrack,
  PlaylistConversionResult,
  SourcePlatform,
} from "@/types/music";

const COPIED_RESET_MS = 2000;

const PLATFORM_NAMES: Record<SourcePlatform, string> = {
  spotify: "Spotify",
  youtube: "YouTube Music",
  jiosaavn: "JioSaavn",
  "apple-music": "Apple Music",
};

interface ConversionResultProps {
  conversion: PlaylistConversionResult;
  onOpenSpotifyDock: (track: DockedTrack) => void;
}

/** Give this a new `key` for each conversion, so that the player resets. */
export function ConversionResult({
  conversion,
  onOpenSpotifyDock,
}: ConversionResultProps) {
  const { source, tracks, spotifyTrackUris } = conversion;
  const [copied, setCopied] = useState(false);
  const playableTracks = useMemo(
    () => tracks.filter((track) => getStreamUrl(track)),
    [tracks],
  );
  const player = useQueuePlayer(playableTracks);
  const sourceName = PLATFORM_NAMES[source.platform];
  const youtubeMatches = tracks.filter((track) => track.youtubeVideoId).length;

  const playTrack = (track: ConvertedTrack) => {
    if (getStreamUrl(track)) {
      player.playTrack(track);
    } else if (track.spotifyTrackId) {
      onOpenSpotifyDock({
        trackId: track.spotifyTrackId,
        label: `${track.name} — ${track.artist}`,
      });
    }
  };

  const copyTracklist = async () => {
    const text = tracks
      .map(
        ({ position, name, artist }) =>
          `${String(position).padStart(2, "0")}. ${name} — ${artist}`,
      )
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), COPIED_RESET_MS);
    } catch {
      toast({
        title: "Could not copy",
        description: "The browser blocked clipboard access.",
        variant: "destructive",
      });
    }
  };

  return (
    <section
      aria-label="Converted playlist"
      className="fade-in space-y-5 sm:space-y-6"
    >
      <div className="space-y-5 rounded-xl border border-white/[0.08] bg-zinc-900/45 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
            <Artwork
              src={source.coverUrl}
              alt={source.title}
              size={160}
              className="h-16 w-16 rounded-lg border sm:h-20 sm:w-20"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span className="rounded border border-primary/30 bg-primary/15 px-2 py-0.5 uppercase tracking-wider text-primary-soft">
                  Source: {sourceName}
                </span>
                <span className="tabular-nums text-zinc-400">
                  {source.convertedCount} tracks
                  {source.totalFound > source.convertedCount &&
                    ` (of ${source.totalFound})`}
                </span>
              </div>
              <h3 className="mb-1.5 mt-1.5 truncate text-lg font-bold text-zinc-100 sm:text-xl">
                {source.title}
              </h3>
              <PlatformLink href={source.sourceUrl} showIcon>
                View original {sourceName} playlist
              </PlatformLink>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {source.platform !== "spotify" && (
              <SaveToSpotifyButton
                playlistName={source.title}
                description={`Converted from ${sourceName} via Moodify`}
                spotifyTrackUris={spotifyTrackUris}
              />
            )}
            {source.platform !== "youtube" && (
              <PlatformLink
                href={
                  conversion.youtubeMusicPlaylistUrl ??
                  conversion.youtubePlaylistUrl
                }
                variant="solid"
                size="md"
                showIcon
              >
                Open YT Music Playlist ({youtubeMatches})
              </PlatformLink>
            )}
            {playableTracks.length > 0 && (
              <button
                type="button"
                onClick={player.toggle}
                className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20"
              >
                {player.isPlaying ? (
                  <Pause
                    size={13}
                    className="fill-current"
                    aria-hidden="true"
                  />
                ) : (
                  <Play size={13} className="fill-current" aria-hidden="true" />
                )}
                {player.isPlaying
                  ? "Pause Queue"
                  : `Play in Browser (${playableTracks.length})`}
              </button>
            )}
            <button
              type="button"
              onClick={copyTracklist}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.1] bg-zinc-950/80 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
            >
              {copied ? (
                <Check size={13} aria-hidden="true" />
              ) : (
                <Copy size={13} aria-hidden="true" />
              )}
              <span aria-live="polite">{copied ? "Copied" : "Copy List"}</span>
            </button>
          </div>
        </div>
        <QueuePlayerBar player={player} />
      </div>

      <ol className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08] bg-zinc-900/35">
        {tracks.map((track) => (
          <ConvertedTrackRow
            key={track.position}
            track={track}
            isPlaying={player.isPlaying && player.currentTrack === track}
            onPlay={playTrack}
          />
        ))}
      </ol>
    </section>
  );
}
