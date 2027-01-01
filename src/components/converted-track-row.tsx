import { Pause, Play } from "lucide-react";
import { Artwork } from "@/components/artwork";
import { PlatformLink } from "@/components/platform-link";
import { getStreamUrl } from "@/hooks/use-queue-player";
import { cn } from "@/lib/utils";
import type { ConvertedTrack } from "@/types/music";

interface ConvertedTrackRowProps {
  track: ConvertedTrack;
  isPlaying: boolean;
  onPlay: (track: ConvertedTrack) => void;
}

export function ConvertedTrackRow({
  track,
  isPlaying,
  onPlay,
}: ConvertedTrackRowProps) {
  const canPlay = Boolean(getStreamUrl(track) || track.spotifyTrackId);

  return (
    <li
      className={cn(
        "flex flex-col justify-between gap-2.5 px-3.5 py-3 transition-colors sm:flex-row sm:items-center sm:px-4",
        isPlaying ? "bg-emerald-500/[0.07]" : "hover:bg-zinc-900/70",
      )}
    >
      <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
        <span className="w-6 shrink-0 font-mono text-xs tabular-nums text-zinc-400">
          {String(track.position).padStart(2, "0")}
        </span>
        <div className="group relative h-11 w-11 shrink-0">
          <Artwork
            src={track.artworkUrl}
            alt=""
            size={88}
            className="h-full w-full rounded-md border"
          />
          {canPlay && (
            <button
              type="button"
              onClick={() => onPlay(track)}
              aria-label={`${isPlaying ? "Pause" : "Play"} ${track.name}`}
              className={cn(
                "absolute inset-0 flex items-center justify-center rounded-md bg-black/60 text-white transition-opacity",
                isPlaying
                  ? "text-emerald-400"
                  : "opacity-0 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100",
              )}
            >
              {isPlaying ? (
                <Pause size={14} className="fill-current" aria-hidden="true" />
              ) : (
                <Play size={14} className="fill-current" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-zinc-100">
            {track.name}
          </p>
          <p className="truncate text-xs text-zinc-400">
            {track.artist}
            {track.album && ` · ${track.album}`}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-1.5 pl-9 sm:pl-0">
        <PlatformLink href={track.spotifyUrl} label={track.name}>
          Spotify
        </PlatformLink>
        <PlatformLink href={track.youtubeMusicUrl} label={track.name}>
          YT Music
        </PlatformLink>
        <PlatformLink href={track.jioSaavnUrl} label={track.name}>
          JioSaavn
        </PlatformLink>
        <PlatformLink href={track.appleMusicUrl} label={track.name}>
          Apple
        </PlatformLink>
      </div>
    </li>
  );
}
