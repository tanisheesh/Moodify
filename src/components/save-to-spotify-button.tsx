"use client";

import { Check, ExternalLink, ListPlus, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "@/hooks/use-toast";
import { readText } from "@/lib/json";
import { connectSpotify } from "@/lib/spotify-popup";

interface SaveToSpotifyButtonProps {
  playlistName: string;
  description?: string;
  spotifyTrackUris: string[];
}

function showError(title: string, description: string) {
  toast({ title, description, variant: "destructive" });
}

/** Give this a new `key` for a new tracklist, so that it starts unsaved. */
export function SaveToSpotifyButton({
  playlistName,
  description,
  spotifyTrackUris,
}: SaveToSpotifyButtonProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [createdUrl, setCreatedUrl] = useState<string>();
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const requestExport = async () => {
    const res = await fetch("/api/spotify/create-playlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: playlistName,
        description,
        uris: spotifyTrackUris,
      }),
    });
    const body: unknown = await res.json();
    return {
      needsSignIn: res.status === 401,
      playlistUrl: res.ok ? readText(body, "playlistUrl") : undefined,
      message: readText(body, "message"),
    };
  };

  const signIn = async (): Promise<boolean> => {
    // Spotify only redirects to 127.0.0.1, which has other cookies than localhost.
    if (window.location.hostname === "localhost") {
      const url = new URL(window.location.href);
      url.hostname = "127.0.0.1";
      showError("Open the loopback address", `Use ${url.origin} for Spotify.`);
      return false;
    }

    abortRef.current = new AbortController();
    const result = await connectSpotify(abortRef.current.signal);
    if (result === "blocked") {
      showError("Popup blocked", "Allow popups for this site and try again.");
    } else if (result === "failed") {
      showError("Spotify sign-in failed", "Could not connect to Spotify.");
    }
    return result === "connected";
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      let result = await requestExport();
      if (result.needsSignIn) {
        if (!(await signIn())) return;
        result = await requestExport();
      }
      if (!result.playlistUrl) {
        showError(
          "Could not save playlist",
          result.message ?? "Unexpected error while saving to Spotify.",
        );
        return;
      }
      setCreatedUrl(result.playlistUrl);
      toast({
        title: "Saved to your Spotify",
        description: `Created "${playlistName}" with ${spotifyTrackUris.length} tracks.`,
      });
    } catch {
      showError("Network error", "Could not reach the server. Try again.");
    } finally {
      setIsSaving(false);
    }
  };

  if (createdUrl) {
    return (
      <a
        href={createdUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/25"
      >
        <Check size={13} aria-hidden="true" />
        Open Created Spotify Playlist
        <ExternalLink size={12} aria-hidden="true" />
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={handleSave}
      disabled={isSaving || spotifyTrackUris.length === 0}
      className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-white disabled:opacity-50"
    >
      {isSaving ? (
        <Loader2 size={13} className="animate-spin" aria-hidden="true" />
      ) : (
        <ListPlus size={14} aria-hidden="true" />
      )}
      {isSaving
        ? "Saving to Spotify..."
        : `Save to My Spotify (${spotifyTrackUris.length})`}
    </button>
  );
}
