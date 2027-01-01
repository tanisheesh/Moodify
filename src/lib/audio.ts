const AUDIO_SYNC_EVENT = "moodify:audio-play";
export const SPOTIFY_DOCK_ID = "spotify-dock";

/** Announces the one source that may play, so that every other one stops. */
export function broadcastAudioPlay(id: string): void {
  window.dispatchEvent(new CustomEvent(AUDIO_SYNC_EVENT, { detail: { id } }));
}

/** Calls back when another source starts. Returns the unsubscribe function. */
export function onOtherAudioPlay(id: string, callback: () => void) {
  const handleEvent = (event: Event) => {
    if (event instanceof CustomEvent && event.detail?.id !== id) callback();
  };
  window.addEventListener(AUDIO_SYNC_EVENT, handleEvent);
  return () => window.removeEventListener(AUDIO_SYNC_EVENT, handleEvent);
}

/** Resolves to false when the browser blocks playback or the stream fails. */
export async function startAudio(audio: HTMLAudioElement): Promise<boolean> {
  try {
    await audio.play();
    return true;
  } catch {
    return false;
  }
}
