import { Volume2 } from "lucide-react";
import { LlmPlaylistCard } from "@/components/llm-playlist-card";
import { LlmRecommendationCard } from "@/components/llm-recommendation-card";
import { PlatformLink } from "@/components/platform-link";
import { SaveToSpotifyButton } from "@/components/save-to-spotify-button";
import { SectionHeading } from "@/components/section-heading";
import type { DockedTrack } from "@/components/spotify-dock";
import { TypedText } from "@/components/typed-text";
import type { RecommendationResult } from "@/types/music";

interface MoodResultsProps {
  result: RecommendationResult;
  onOpenSpotifyDock: (track: DockedTrack) => void;
}

export function MoodResults({ result, onOpenSpotifyDock }: MoodResultsProps) {
  const { songs, playlists, analysis, youtubeQueueUrl, queryContext } = result;
  const spotifyUris = songs.flatMap((song) =>
    song.spotifyTrackId ? `spotify:track:${song.spotifyTrackId}` : [],
  );
  const canPlay = songs.some((song) => song.previewUrl || song.spotifyTrackId);

  return (
    <div className="fade-in space-y-10 border-t border-white/[0.08] pt-8 sm:space-y-12 sm:pt-12">
      <section
        aria-label="Curator's note"
        className="rounded-xl border border-white/[0.08] bg-zinc-900/40 p-4 sm:p-6"
      >
        <div className="mb-2 flex items-center justify-between gap-2 font-mono text-[11px]">
          <span className="uppercase tracking-widest text-primary-soft">
            Curator&apos;s Note
          </span>
          <span className="text-zinc-400">
            {queryContext.language} · {queryContext.genres.length} genres
          </span>
        </div>
        <p className="max-w-4xl text-sm leading-relaxed text-zinc-200 md:text-base">
          <TypedText text={analysis} />
        </p>
      </section>

      <section>
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <SectionHeading
            eyebrow="Selected Tracks"
            title="Tracks for Right Now"
          />
          <div className="flex flex-wrap items-center gap-2">
            {canPlay && (
              <p className="mr-1 inline-flex items-center gap-1.5 font-mono text-xs text-zinc-400">
                <Volume2
                  size={14}
                  className="text-primary-soft"
                  aria-hidden="true"
                />
                Click cover to preview
              </p>
            )}
            {spotifyUris.length > 0 && (
              <SaveToSpotifyButton
                playlistName={`Moodify · ${queryContext.mood.slice(0, 32)}`}
                description={analysis}
                spotifyTrackUris={spotifyUris}
              />
            )}
            <PlatformLink
              href={youtubeQueueUrl}
              variant="accent"
              size="md"
              showIcon
            >
              Open YT Music Playlist
            </PlatformLink>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:grid-cols-5">
          {songs.map((song, index) => (
            <LlmRecommendationCard
              key={`${song.name}-${song.artist}`}
              song={song}
              index={index}
              onOpenSpotifyDock={onOpenSpotifyDock}
            />
          ))}
        </div>
      </section>

      <section>
        <div className="mb-5">
          <SectionHeading
            eyebrow="Extended Listening"
            title="Playlist Directions"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
          {playlists.map((playlist, index) => (
            <LlmPlaylistCard
              key={playlist.name}
              playlist={playlist}
              index={index}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
