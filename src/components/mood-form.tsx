"use client";

import { ArrowRight } from "lucide-react";
import { type FormEvent, startTransition, useState } from "react";
import { GenreSelector } from "@/components/genre-selector";
import { LanguagePicker } from "@/components/language-picker";
import { LoadingAnimation } from "@/components/loading-animation";
import { SectionHeading } from "@/components/section-heading";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { QUICK_SCENARIOS } from "@/config/studio";

const MAX_LISTED_GENRES = 3;

function describeGenres(genres: string[]): string {
  if (genres.length === 0) return "Select at least 1 genre";
  const listed = genres
    .slice(0, MAX_LISTED_GENRES)
    .map((genre) => genre.replace(/-/g, " "))
    .join(", ");
  const hiddenCount = genres.length - MAX_LISTED_GENRES;
  return `${genres.length} ${genres.length === 1 ? "genre" : "genres"}: ${listed}${
    hiddenCount > 0 ? ` +${hiddenCount}` : ""
  }`;
}

interface MoodFormProps {
  onSubmit: (formData: FormData) => void;
  isPending: boolean;
}

export function MoodForm({ onSubmit, isPending }: MoodFormProps) {
  const [mood, setMood] = useState("");
  const [language, setLanguage] = useState({ value: "English", custom: false });
  const [genres, setGenres] = useState<string[]>([]);

  const handleGenreChange = (genre: string, checked: boolean) => {
    setGenres((current) =>
      checked ? [...current, genre] : current.filter((item) => item !== genre),
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData();
    formData.set("mood", mood);
    formData.set("language", language.value);
    for (const genre of genres) formData.append("genres", genre);
    startTransition(() => onSubmit(formData));
  };

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-5 sm:space-y-6">
      <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-12">
        <div className="space-y-5 rounded-xl border border-white/[0.08] bg-zinc-900/50 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] sm:p-6 lg:col-span-7">
          <SectionHeading
            eyebrow="01 / Current State"
            title="How does right now feel?"
          />
          <div>
            <Textarea
              value={mood}
              onChange={(event) => setMood(event.target.value)}
              placeholder="Describe the atmosphere, time of day, or mood (e.g., Winding down after a long day, rain outside, want warm acoustic and slow synth textures)..."
              className="min-h-[128px] rounded-lg border-white/[0.08] bg-zinc-950/80 p-3.5 text-sm leading-relaxed text-zinc-100"
              maxLength={600}
              required
              aria-label="Describe your mood"
            />
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 font-mono text-[11px] text-zinc-400">
                Try:
              </span>
              {QUICK_SCENARIOS.map((scenario) => (
                <button
                  key={scenario.label}
                  type="button"
                  onClick={() => {
                    setMood(scenario.mood);
                    setGenres(scenario.genres);
                  }}
                  className="rounded-md border border-white/[0.06] bg-zinc-950/60 px-2.5 py-1 text-[11px] text-zinc-400 transition-colors hover:border-white/20 hover:bg-zinc-900 hover:text-zinc-200 sm:text-xs"
                >
                  {scenario.label}
                </button>
              ))}
            </div>
          </div>
          <LanguagePicker
            value={language.value}
            isCustom={language.custom}
            onChange={(value, custom) => setLanguage({ value, custom })}
          />
        </div>

        <div className="flex lg:col-span-5">
          <GenreSelector
            selectedGenres={genres}
            onGenreChange={handleGenreChange}
            onClearGenres={() => setGenres([])}
          />
        </div>
      </div>

      <div className="flex flex-col items-stretch justify-between gap-3 rounded-xl border border-white/[0.08] bg-zinc-900/35 p-4 sm:flex-row sm:items-center sm:px-5">
        <p className="font-mono text-xs text-zinc-400">
          <span className="uppercase text-zinc-300">
            {language.value || "Select Language"}
          </span>
          {" · "}
          {describeGenres(genres)}
        </p>
        <Button
          type="submit"
          disabled={isPending}
          className="h-11 w-full min-w-[190px] rounded-lg px-6 font-semibold sm:w-auto"
        >
          {isPending ? (
            <LoadingAnimation text="Curating tracks..." size="sm" />
          ) : (
            <>
              Curate Soundtrack
              <ArrowRight aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
