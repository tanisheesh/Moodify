import { Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import { Artwork } from "@/components/artwork";
import { PlatformLink } from "@/components/platform-link";
import type { QueuePlayer } from "@/hooks/use-queue-player";
import { formatDuration } from "@/lib/utils";

const SKIP_BUTTON_CLASS =
  "rounded p-1 text-zinc-400 hover:text-white disabled:opacity-30";

export function QueuePlayerBar({ player }: { player: QueuePlayer }) {
  const { currentTrack: track, isPlaying, currentTime, duration } = player;
  if (!track) return null;

  return (
    <section
      aria-label="Queue player"
      className="flex flex-col gap-3 rounded-lg border border-emerald-500/30 bg-zinc-950/90 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4"
    >
      <div className="flex min-w-0 items-center gap-3">
        <Artwork
          src={track.artworkUrl}
          alt=""
          size={48}
          className="h-12 w-12 rounded-md border"
        />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[11px] uppercase tabular-nums tracking-wider text-emerald-400">
            {track.fullAudioUrl ? "JioSaavn HD Queue" : "Preview"} ·{" "}
            {player.position}/{player.total}
          </p>
          <p className="truncate text-sm font-semibold text-zinc-100">
            {track.name}
          </p>
          <p className="truncate text-xs text-zinc-400">{track.artist}</p>
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center gap-1.5 sm:max-w-md">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={player.previous}
            disabled={!player.hasPrevious}
            className={SKIP_BUTTON_CLASS}
            aria-label="Previous track"
          >
            <SkipBack size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={player.toggle}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
            aria-label={isPlaying ? "Pause queue" : "Resume queue"}
          >
            {isPlaying ? (
              <Pause size={15} className="fill-current" aria-hidden="true" />
            ) : (
              <Play
                size={15}
                className="ml-0.5 fill-current"
                aria-hidden="true"
              />
            )}
          </button>
          <button
            type="button"
            onClick={player.next}
            disabled={!player.hasNext}
            className={SKIP_BUTTON_CLASS}
            aria-label="Next track"
          >
            <SkipForward size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="flex w-full items-center gap-2 font-mono text-[11px] tabular-nums text-zinc-400">
          <span>{formatDuration(currentTime)}</span>
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={(event) => player.seek(Number(event.target.value))}
            aria-label="Seek"
            aria-valuetext={`${formatDuration(currentTime)} of ${formatDuration(duration)}`}
            className="h-1 flex-1 cursor-pointer accent-emerald-400"
          />
          <span>{formatDuration(duration)}</span>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2">
        <PlatformLink href={track.jioSaavnUrl}>Open in JioSaavn</PlatformLink>
        <button
          type="button"
          onClick={player.close}
          className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          aria-label="Close queue player"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
