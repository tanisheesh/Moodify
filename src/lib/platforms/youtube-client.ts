import "server-only";
import { BROWSER_USER_AGENT } from "@/lib/utils";

const CLIENT_CONTEXT = {
  client: {
    clientName: "WEB_REMIX",
    clientVersion: "1.20250101.01.00",
    hl: "en",
    gl: "IN",
  },
};

interface YouTubeMusicRequestOptions {
  timeoutMs: number;
  /** Seconds to keep the response in the Next.js data cache. Omit for none. */
  revalidate?: number;
}

export function requestYouTubeMusic(
  endpoint: "search" | "browse" | "next",
  body: Record<string, unknown>,
  { timeoutMs, revalidate }: YouTubeMusicRequestOptions,
): Promise<Response> {
  return fetch(
    `https://music.youtube.com/youtubei/v1/${endpoint}?prettyPrint=false`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://music.youtube.com",
        "User-Agent": BROWSER_USER_AGENT,
      },
      body: JSON.stringify({ context: CLIENT_CONTEXT, ...body }),
      signal: AbortSignal.timeout(timeoutMs),
      ...(revalidate ? { next: { revalidate } } : { cache: "no-store" }),
    },
  );
}
