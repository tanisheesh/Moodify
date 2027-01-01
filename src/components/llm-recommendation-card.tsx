"use client";

import { Pause, Play } from "lucide-react";
import { Artwork } from "@/components/artwork";
import { PlatformLink } from "@/components/platform-link";
import type { DockedTrack } from "@/components/spotify-dock";
import { useAudioPreview } from "@/hooks/use-audio-preview";
import { cn } from "@/lib/utils";
import type { Song } from "@/types/music";

interface LlmRecommendationCardProps {
  song: Song;
  index: number;
  onOpenSpotifyDock: (track: DockedTrack) => void;
}

export function LlmRecommendationCard({
  song,
  index,
  onOpenSpotifyDock,
}: LlmRecommendationCardProps) {
  const { isPlaying, progress, toggle } = useAudioPreview(
    `${song.name}-${song.artist}-${index}`,
    song.previewUrl,
  );

  const handlePlay = async () => {
    const handled = await toggle();
    if (!handled && song.spotifyTrackId) {
      onOpenSpotifyDock({
        trackId: song.spotifyTrackId,
        label: `${song.name} — ${song.artist}`,
      });
    }
  };

  return (
    <article
      className={cn(
        "flex flex-row justify-between overflow-hidden rounded-xl border bg-zinc-900/50 transition-colors duration-200 sm:flex-col",
        isPlaying
          ? "border-primary/60 bg-zinc-900/90"
          : "border-white/[0.08] hover:border-white/[0.16] hover:bg-zinc-900/75",
      )}
    >
      <div className="relative aspect-square w-28 shrink-0 self-start overflow-hidden sm:w-full">
        <Artwork
          src={song.artworkUrl}
          alt={`${song.name} by ${song.artist}`}
          size={400}
          className="h-full w-full"
        />
        <span className="absolute left-2 top-2 rounded border border-white/10 bg-black/75 px-1.5 py-0.5 font-mono text-[11px] font-medium text-zinc-200">
          {String(index + 1).padStart(2, "0")}
        </span>

        {(song.previewUrl || song.spotifyTrackId) && (
          <button
            type="button"
            onClick={handlePlay}
            aria-label={`${isPlaying ? "Pause" : "Play"} ${song.name}`}
            className={cn(
              "absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-full border transition-colors duration-200",
              isPlaying
                ? "border-primary bg-primary text-primary-foreground"
                : "border-white/15 bg-black/75 text-white hover:border-primary hover:bg-primary",
            )}
          >
            {isPlaying ? (
              <Pause size={16} className="fill-current" aria-hidden="true" />
            ) : (
              <Play
                size={16}
                className="ml-0.5 fill-current"
                aria-hidden="true"
              />
            )}
          </button>
        )}

        {progress > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-black/60">
            <div
              className="h-full bg-primary transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between p-3.5 sm:p-4">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <h3
              className="truncate text-sm font-semibold text-zinc-100"
              title={song.name}
            >
              {song.name}
            </h3>
            {song.releaseYear && (
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-zinc-400">
                {song.releaseYear}
              </span>
            )}
          </div>
          <p
            className="mt-0.5 truncate text-xs font-medium text-zinc-400"
            title={song.artist}
          >
            {song.artist}
          </p>
          {song.album && (
            <p
              className="mt-0.5 truncate text-[11px] text-zinc-400"
              title={song.album}
            >
              {song.album}
            </p>
          )}
          {song.note && (
            <p
              className="mt-2 line-clamp-2 border-t border-white/[0.06] pt-2 text-xs leading-relaxed text-zinc-400"
              title={song.note}
            >
              {song.note}
            </p>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 pt-1 sm:mt-4">
          <PlatformLink
            href={song.spotifyUrl}
            variant="solid"
            label={song.name}
            className="flex-1"
          >
            Spotify
          </PlatformLink>
          <PlatformLink
            href={song.youtubeMusicUrl}
            variant={song.spotifyUrl ? "outline" : "solid"}
            label={song.name}
          >
            YT Music
          </PlatformLink>
          <PlatformLink href={song.jioSaavnUrl} label={song.name}>
            JioSaavn
          </PlatformLink>
          <PlatformLink href={song.appleMusicUrl} label={song.name}>
            Apple
          </PlatformLink>
        </div>
      </div>
    </article>
  );
}
