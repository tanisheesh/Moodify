"use server";

import { z } from "zod";
import { generateMusicRecommendations } from "@/ai/flows/interpret-mood";
import { genres as supportedGenres } from "@/config/genres";
import { toUserMessage } from "@/lib/errors";
import { generateYouTubePlaylistLinks } from "@/lib/platforms/youtube-music";
import { getClientIp, isRateLimited } from "@/lib/rate-limit";
import type { ActionResponse } from "@/types/music";

const RATE_LIMIT = { limit: 10, windowMs: 60_000 };

const RecommendationInputSchema = z.object({
  mood: z
    .string("Please describe how you're feeling.")
    .trim()
    .min(1, "Please describe how you're feeling.")
    .max(600, "Please describe your mood in 600 characters or fewer."),
  language: z
    .string()
    .trim()
    .max(40, "Please use a shorter language name.")
    .nullish()
    .transform((language) => language || "English"),
  genres: z
    .array(
      z
        .string()
        .refine((genre) => supportedGenres.includes(genre), "Unknown genre."),
    )
    .min(1, "Select at least one genre.")
    .max(supportedGenres.length, "Too many genres selected."),
});

export async function fetchRecommendations(
  _prevState: ActionResponse,
  formData: FormData,
): Promise<ActionResponse> {
  const input = RecommendationInputSchema.safeParse({
    mood: formData.get("mood"),
    language: formData.get("language"),
    genres: formData.getAll("genres"),
  });
  if (!input.success) {
    return {
      success: false,
      errors: input.error.issues.map(({ message }) => ({ message })),
      timestamp: Date.now(),
    };
  }

  if (isRateLimited(`recommend:${await getClientIp()}`, RATE_LIMIT)) {
    return {
      success: false,
      message: "Too many requests. Please wait a minute and try again.",
      timestamp: Date.now(),
    };
  }

  try {
    const { songs, playlists, analysis } = await generateMusicRecommendations(
      input.data,
    );
    const links = await generateYouTubePlaylistLinks(
      songs.flatMap((song) => song.youtubeVideoId ?? []),
    );
    return {
      success: true,
      data: {
        songs,
        playlists,
        analysis,
        youtubeQueueUrl:
          links.youtubeMusicPlaylistUrl ?? links.youtubePlaylistUrl,
        queryContext: input.data,
      },
      timestamp: Date.now(),
    };
  } catch (error) {
    return {
      success: false,
      message: toUserMessage(
        error,
        "Could not curate tracks right now. Please try again.",
        "fetch-recommendations",
      ),
      timestamp: Date.now(),
    };
  }
}
