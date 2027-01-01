import { X } from "lucide-react";

export interface DockedTrack {
  trackId: string;
  label: string;
}

interface SpotifyDockProps {
  track: DockedTrack;
  onClose: () => void;
}

export function SpotifyDock({ track, onClose }: SpotifyDockProps) {
  return (
    <section
      aria-label="Spotify player"
      className="fixed inset-x-3 bottom-3 z-40 rounded-xl border border-white/15 bg-zinc-950/95 p-3 shadow-2xl backdrop-blur-lg sm:left-1/2 sm:right-auto sm:w-[calc(100%-2rem)] sm:max-w-xl sm:-translate-x-1/2"
    >
      <div className="mb-2 flex items-center justify-between px-1">
        <p className="truncate pr-2 font-mono text-[11px] text-zinc-400">
          Now Playing · {track.label}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close player"
          className="shrink-0 rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
      <iframe
        title={`Spotify player: ${track.label}`}
        src={`https://open.spotify.com/embed/track/${track.trackId}?utm_source=generator&theme=0`}
        width="100%"
        height="80"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading="lazy"
        className="rounded-lg border-0"
      />
    </section>
  );
}
