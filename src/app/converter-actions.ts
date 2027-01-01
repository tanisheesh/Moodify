"use server";

import { z } from "zod";
import { toUserMessage } from "@/lib/errors";
import { convertPlaylistFromUrl } from "@/lib/playlist-converter";
import { getClientIp, isRateLimited } from "@/lib/rate-limit";
import type { ConverterActionResponse } from "@/types/music";

const RATE_LIMIT = { limit: 6, windowMs: 60_000 };
const MISSING_URL_MESSAGE =
  "Please paste a playlist URL from Spotify, YouTube, JioSaavn, or Apple Music.";

const PlaylistUrlSchema = z
  .string(MISSING_URL_MESSAGE)
  .trim()
  .min(1, MISSING_URL_MESSAGE)
  .max(2000, "That playlist URL is too long.");

export async function convertPlaylistAction(
  _prevState: ConverterActionResponse,
  formData: FormData,
): Promise<ConverterActionResponse> {
  const input = PlaylistUrlSchema.safeParse(formData.get("playlistUrl"));
  if (!input.success) {
    return {
      success: false,
      message: input.error.issues[0]?.message ?? MISSING_URL_MESSAGE,
      timestamp: Date.now(),
    };
  }

  if (isRateLimited(`convert:${await getClientIp()}`, RATE_LIMIT)) {
    return {
      success: false,
      message: "Too many conversions. Please wait a minute and try again.",
      timestamp: Date.now(),
    };
  }

  try {
    return {
      success: true,
      data: await convertPlaylistFromUrl(input.data),
      timestamp: Date.now(),
    };
  } catch (error) {
    return {
      success: false,
      message: toUserMessage(
        error,
        "Failed to convert playlist. Please check the URL and try again.",
        "convert-playlist",
      ),
      timestamp: Date.now(),
    };
  }
}
