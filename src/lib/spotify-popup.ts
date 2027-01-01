import { readText } from "@/lib/json";

const POPUP_WIDTH = 520;
const POPUP_HEIGHT = 680;
const CLOSED_POLL_MS = 500;

export type SpotifyConnectResult =
  "connected" | "failed" | "closed" | "blocked";

const RESULT_BY_MESSAGE = new Map<string | undefined, SpotifyConnectResult>([
  ["SPOTIFY_AUTH_SUCCESS", "connected"],
  ["SPOTIFY_AUTH_ERROR", "failed"],
]);

/** Opens the sign-in popup. The access token stays in an httpOnly cookie. */
export function connectSpotify(
  signal: AbortSignal,
): Promise<SpotifyConnectResult> {
  const left = window.screenX + (window.outerWidth - POPUP_WIDTH) / 2;
  const top = window.screenY + (window.outerHeight - POPUP_HEIGHT) / 2;
  const popup = window.open(
    "/api/spotify/login",
    "MoodifySpotifyAuth",
    `width=${POPUP_WIDTH},height=${POPUP_HEIGHT},left=${left},top=${top}`,
  );
  if (!popup) return Promise.resolve("blocked");

  return new Promise((resolve) => {
    const finish = (result: SpotifyConnectResult) => {
      window.removeEventListener("message", handleMessage);
      window.clearInterval(closedPoll);
      resolve(result);
    };
    const handleMessage = (event: MessageEvent<unknown>) => {
      // Any window can post messages here: accept only our own popup.
      if (event.origin !== window.location.origin) return;
      if (event.source !== popup) return;
      const result = RESULT_BY_MESSAGE.get(readText(event.data, "type"));
      if (result) finish(result);
    };
    const closedPoll = window.setInterval(() => {
      if (popup.closed) finish("closed");
    }, CLOSED_POLL_MS);

    window.addEventListener("message", handleMessage);
    signal.addEventListener("abort", () => finish("closed"), { once: true });
  });
}
