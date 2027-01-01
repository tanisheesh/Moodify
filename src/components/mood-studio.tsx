"use client";

import { useActionState, useEffect, useRef } from "react";
import { fetchRecommendations } from "@/app/actions";
import { ErrorBanner } from "@/components/error-banner";
import { MoodForm } from "@/components/mood-form";
import { MoodResults } from "@/components/mood-results";
import type { DockedTrack } from "@/components/spotify-dock";
import type { ActionResponse } from "@/types/music";

const INITIAL_STATE: ActionResponse = { success: false };

interface MoodStudioProps {
  onOpenSpotifyDock: (track: DockedTrack) => void;
}

export function MoodStudio({ onOpenSpotifyDock }: MoodStudioProps) {
  const [state, formAction, isPending] = useActionState(
    fetchRecommendations,
    INITIAL_STATE,
  );
  const resultsRef = useRef<HTMLDivElement>(null);
  const errorMessage =
    state.message ?? state.errors?.map(({ message }) => message).join(" ");

  useEffect(() => {
    if (state.data) resultsRef.current?.scrollIntoView({ block: "start" });
  }, [state.data]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <MoodForm onSubmit={formAction} isPending={isPending} />
      {errorMessage && !isPending && (
        <ErrorBanner title="Could not curate tracks" message={errorMessage} />
      )}
      {state.data && (
        <div ref={resultsRef} className="scroll-mt-20">
          <MoodResults
            key={state.timestamp}
            result={state.data}
            onOpenSpotifyDock={onOpenSpotifyDock}
          />
        </div>
      )}
    </div>
  );
}
