"use client";

import { type ReactNode, useEffect, useState } from "react";
import { MoodStudio } from "@/components/mood-studio";
import { PlaylistConverter } from "@/components/playlist-converter";
import { type DockedTrack, SpotifyDock } from "@/components/spotify-dock";
import { StudioNav, type StudioTab } from "@/components/studio-nav";
import {
  broadcastAudioPlay,
  onOtherAudioPlay,
  SPOTIFY_DOCK_ID,
} from "@/lib/audio";
import { cn } from "@/lib/utils";

const HEADERS: Record<
  StudioTab,
  { eyebrow: string; title: string; description: string }
> = {
  curate: {
    eyebrow: "01 / Mood-to-Track Engine",
    title: "Soundtracks built from how you feel.",
    description:
      "Describe your current state and pick your sonic palette. Get five tracks with exact links and live audio previews.",
  },
  converter: {
    eyebrow: "02 / 4-Platform Playlist Bridge",
    title: "Move playlists across any streaming platform.",
    description:
      "Paste any public playlist from Spotify, YouTube Music, JioSaavn, or Apple Music to match and export in one click.",
  },
};

interface StudioProps {
  /** The page footer, rendered below both tools. */
  children: ReactNode;
}

export function Studio({ children }: StudioProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>("curate");
  const [dockedTrack, setDockedTrack] = useState<DockedTrack | null>(null);
  const header = HEADERS[activeTab];

  useEffect(
    () => onOtherAudioPlay(SPOTIFY_DOCK_ID, () => setDockedTrack(null)),
    [],
  );

  const openDock = (track: DockedTrack) => {
    broadcastAudioPlay(SPOTIFY_DOCK_ID);
    setDockedTrack(track);
  };

  const changeTab = (tab: StudioTab) => {
    // Stops previews and the queue of the tab that gets hidden.
    broadcastAudioPlay(SPOTIFY_DOCK_ID);
    setActiveTab(tab);
  };

  return (
    <div
      className={cn(
        "relative flex min-h-screen flex-col items-center",
        dockedTrack && "pb-36",
      )}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[320px] bg-[radial-gradient(ellipse_60%_50%_at_50%_-15%,rgba(225,29,72,0.12),transparent)]"
        aria-hidden="true"
      />
      <StudioNav activeTab={activeTab} onTabChange={changeTab} />

      <main className="relative z-10 flex w-full max-w-6xl flex-1 flex-col px-4 pb-10 pt-6 sm:px-6 sm:pt-10 md:px-10">
        <header className="mb-8 flex flex-col justify-between gap-4 border-b border-white/[0.07] pb-6 sm:mb-10 sm:pb-8 md:flex-row md:items-end">
          <div>
            <p className="mb-2 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-zinc-400">
              <span
                className="h-1.5 w-1.5 rounded-full bg-primary"
                aria-hidden="true"
              />
              {header.eyebrow}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-4xl">
              {header.title}
            </h1>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-zinc-400 sm:text-sm md:text-right">
            {header.description}
          </p>
        </header>

        <div hidden={activeTab !== "curate"}>
          <MoodStudio onOpenSpotifyDock={openDock} />
        </div>
        <div hidden={activeTab !== "converter"}>
          <PlaylistConverter onOpenSpotifyDock={openDock} />
        </div>
      </main>

      {children}
      {dockedTrack && (
        <SpotifyDock track={dockedTrack} onClose={() => setDockedTrack(null)} />
      )}
    </div>
  );
}
