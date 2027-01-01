import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { readText } from "@/lib/json";
import { getClientIp, isRateLimited } from "@/lib/rate-limit";
import { cookieOptions, USER_TOKEN_COOKIE } from "@/lib/spotify-auth";

const MAX_TRACKS = 100;
const RATE_LIMIT = { limit: 10, windowMs: 60_000 };
const DEFAULT_NAME = "Moodify Curated Playlist";
const DEFAULT_DESCRIPTION =
  "Converted and curated with Moodify (moodify.tanisheesh.in)";

const optionalText = (maxLength: number, fallback: string) =>
  z
    .string()
    .max(2000)
    .optional()
    .transform((text) => text?.trim().slice(0, maxLength) || fallback);

const CreatePlaylistSchema = z.object({
  name: optionalText(100, DEFAULT_NAME),
  // Spotify rejects descriptions that contain line breaks.
  description: optionalText(300, DEFAULT_DESCRIPTION).transform((text) =>
    text.replace(/\s+/g, " "),
  ),
  uris: z
    .array(z.string().regex(/^spotify:track:[A-Za-z0-9]{22}$/))
    .max(MAX_TRACKS),
});

function errorResponse(status: number, error: string, message: string) {
  return NextResponse.json({ error, message }, { status });
}

function postToSpotify(path: string, token: string, body: unknown) {
  return fetch(`https://api.spotify.com/v1/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
}

async function readBody(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    // Malformed JSON is reported as a validation error by the schema.
    return undefined;
  }
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get(USER_TOKEN_COOKIE)?.value;
  if (!token) {
    return errorResponse(
      401,
      "NOT_AUTHENTICATED",
      "Please connect your Spotify account first.",
    );
  }

  const parsed = CreatePlaylistSchema.safeParse(await readBody(request));
  if (!parsed.success) {
    return errorResponse(
      400,
      "INVALID_BODY",
      `Send a JSON body with up to ${MAX_TRACKS} spotify:track URIs.`,
    );
  }
  const { name, description, uris } = parsed.data;
  if (uris.length === 0) {
    return errorResponse(
      400,
      "NO_TRACKS",
      "No matching Spotify tracks to export.",
    );
  }

  if (isRateLimited(`create-playlist:${await getClientIp()}`, RATE_LIMIT)) {
    return errorResponse(
      429,
      "RATE_LIMITED",
      "Too many exports. Please wait a minute and try again.",
    );
  }

  try {
    const created = await postToSpotify("me/playlists", token, {
      name,
      description,
      public: false,
    });
    if (created.status === 401) {
      const response = errorResponse(
        401,
        "NOT_AUTHENTICATED",
        "Spotify session expired. Please reconnect.",
      );
      response.cookies.set(USER_TOKEN_COOKIE, "", cookieOptions(request, 0));
      return response;
    }
    if (created.status === 403) {
      return errorResponse(
        403,
        "SPOTIFY_FORBIDDEN",
        "Spotify does not allow this account to use Moodify exports yet.",
      );
    }

    const playlist: unknown = created.ok ? await created.json() : null;
    const playlistId = readText(playlist, "id");
    if (!playlistId) {
      console.error("[create-playlist] create returned HTTP", created.status);
      return errorResponse(
        502,
        "CREATE_FAILED",
        "Spotify could not create the playlist. Please try again.",
      );
    }

    const added = await postToSpotify(
      `playlists/${encodeURIComponent(playlistId)}/items`,
      token,
      { uris },
    );
    if (!added.ok) {
      console.error("[create-playlist] add items returned HTTP", added.status);
      return errorResponse(
        502,
        "ADD_TRACKS_FAILED",
        "The playlist was created, but Spotify did not accept the tracks.",
      );
    }

    return NextResponse.json({
      success: true,
      playlistId,
      playlistUrl:
        readText(playlist, "external_urls", "spotify") ??
        `https://open.spotify.com/playlist/${playlistId}`,
    });
  } catch (error) {
    console.error(
      "[create-playlist]",
      error instanceof Error ? error.message : "unknown error",
    );
    return errorResponse(
      502,
      "SPOTIFY_UNAVAILABLE",
      "Spotify did not respond. Please try again.",
    );
  }
}
