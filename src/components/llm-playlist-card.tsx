"use client";

import { ChevronUp, ListMusic, Play } from "lucide-react";
import { useState } from "react";
import { Artwork } from "@/components/artwork";
import { PlatformLink } from "@/components/platform-link";
import type { Playlist } from "@/types/music";

interface LlmPlaylistCardProps {
  playlist: Playlist;
  index: number;
}

export function LlmPlaylistCard({ playlist, index }: LlmPlaylistCardProps) {
  const [showEmbed, setShowEmbed] = useState(false);

  return (
    <article className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-zinc-900/45 p-4 transition-colors hover:border-white/[0.16] hover:bg-zinc-900/70 sm:p-5">
      <div>
        <div className="flex items-start gap-3.5 sm:gap-4">
          <Artwork
            src={playlist.artworkUrl}
            alt={playlist.name}
            size={160}
            fallbackIcon={ListMusic}
            className="h-16 w-16 rounded-lg border sm:h-20 sm:w-20"
          />
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center justify-between gap-2 font-mono text-[11px]">
              <span className="uppercase tracking-widest text-primary-soft">
                Playlist {String(index + 1).padStart(2, "0")}
              </span>
              {playlist.spotifyPlaylistId && (
                <button
                  type="button"
                  aria-expanded={showEmbed}
                  onClick={() => setShowEmbed((current) => !current)}
                  className="inline-flex items-center gap-1 text-zinc-400 transition-colors hover:text-zinc-100"
                >
                  {showEmbed ? "Hide Player" : "Preview Here"}
                  {showEmbed ? (
                    <ChevronUp size={12} aria-hidden="true" />
                  ) : (
                    <Play
                      size={11}
                      className="fill-current text-primary-soft"
                      aria-hidden="true"
                    />
                  )}
                </button>
              )}
            </div>
            <h3
              className="truncate text-sm font-semibold leading-snug text-zinc-100 sm:text-base"
              title={playlist.name}
            >
              {playlist.name}
            </h3>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-400 sm:text-sm">
              {playlist.description}
            </p>
          </div>
        </div>

        {showEmbed && (
          <iframe
            title={`Spotify playlist: ${playlist.name}`}
            src={`https://open.spotify.com/embed/playlist/${playlist.spotifyPlaylistId}?utm_source=generator&theme=0`}
            width="100%"
            height="152"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            className="mt-4 rounded-lg border border-white/10 bg-zinc-950"
          />
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3.5 sm:mt-5">
        <PlatformLink
          href={playlist.spotifyUrl}
          variant="solid"
          size="md"
          showIcon
        >
          Spotify Playlist
        </PlatformLink>
        <PlatformLink href={playlist.youtubeMusicUrl} size="md" showIcon>
          YT Music Playlist
        </PlatformLink>
        <PlatformLink href={playlist.jioSaavnUrl} size="md" showIcon>
          JioSaavn Playlist
        </PlatformLink>
      </div>
    </article>
  );
}
