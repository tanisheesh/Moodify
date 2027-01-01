"use client";

import { ArrowRight, Link2 } from "lucide-react";
import {
  type FormEvent,
  startTransition,
  useActionState,
  useState,
} from "react";
import { convertPlaylistAction } from "@/app/converter-actions";
import { ConversionResult } from "@/components/conversion-result";
import { ErrorBanner } from "@/components/error-banner";
import { LoadingAnimation } from "@/components/loading-animation";
import { SectionHeading } from "@/components/section-heading";
import type { DockedTrack } from "@/components/spotify-dock";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SAMPLE_PLAYLISTS } from "@/config/studio";
import type { ConverterActionResponse } from "@/types/music";

const INITIAL_STATE: ConverterActionResponse = { success: false };

interface PlaylistConverterProps {
  onOpenSpotifyDock: (track: DockedTrack) => void;
}

export function PlaylistConverter({
  onOpenSpotifyDock,
}: PlaylistConverterProps) {
  const [playlistUrl, setPlaylistUrl] = useState("");
  const [state, formAction, isPending] = useActionState(
    convertPlaylistAction,
    INITIAL_STATE,
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData();
    formData.set("playlistUrl", playlistUrl);
    startTransition(() => formAction(formData));
  };

  return (
    <div className="w-full space-y-6 sm:space-y-8">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-white/[0.08] bg-zinc-900/50 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] sm:p-6"
      >
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <SectionHeading
            eyebrow="Cross-Platform Bridge"
            title="Import & Convert Playlist"
          />
          <p className="font-mono text-[11px] text-zinc-400 sm:text-xs">
            Up to 50 tracks per playlist
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Link2
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <Input
              type="url"
              value={playlistUrl}
              onChange={(event) => setPlaylistUrl(event.target.value)}
              aria-label="Public playlist link"
              placeholder="Paste public playlist link (Spotify, YouTube Music, JioSaavn, or Apple Music)..."
              maxLength={2000}
              required
              className="border-white/[0.1] bg-zinc-950/90 pl-10 text-sm text-zinc-100"
            />
          </div>
          <Button
            type="submit"
            disabled={isPending}
            className="h-11 w-full min-w-[180px] rounded-lg px-6 font-semibold sm:w-auto"
          >
            {isPending ? (
              <LoadingAnimation text="Matching tracks..." size="sm" />
            ) : (
              <>
                Convert Playlist
                <ArrowRight aria-hidden="true" />
              </>
            )}
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 font-mono text-[11px] text-zinc-400">
            Test with sample:
          </span>
          {SAMPLE_PLAYLISTS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => setPlaylistUrl(sample.url)}
              className="rounded-md border border-white/[0.06] bg-zinc-950/60 px-2.5 py-1 text-[11px] text-zinc-400 transition-colors hover:border-white/20 hover:bg-zinc-900 hover:text-zinc-200 sm:text-xs"
            >
              {sample.label}
            </button>
          ))}
        </div>
      </form>

      {state.message && !isPending && (
        <ErrorBanner
          title="Could not convert playlist"
          message={state.message}
        />
      )}
      {state.data && (
        <ConversionResult
          key={state.timestamp}
          conversion={state.data}
          onOpenSpotifyDock={onOpenSpotifyDock}
        />
      )}
    </div>
  );
}
