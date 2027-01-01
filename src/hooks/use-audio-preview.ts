"use client";

import { useEffect, useRef, useState } from "react";
import { broadcastAudioPlay, onOtherAudioPlay, startAudio } from "@/lib/audio";

const PREVIEW_VOLUME = 0.85;

/** Plays one preview clip and pauses when any other source starts. */
export function useAudioPreview(id: string, previewUrl?: string) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!previewUrl) return;
    const audio = new Audio();
    audio.preload = "none";
    audio.src = previewUrl;
    audio.volume = PREVIEW_VOLUME;
    audio.onplay = () => setIsPlaying(true);
    audio.onpause = () => setIsPlaying(false);
    audio.onended = () => setProgress(0);
    audio.ontimeupdate = () => {
      if (audio.duration) {
        setProgress((audio.currentTime / audio.duration) * 100);
      }
    };
    audioRef.current = audio;

    const unsubscribe = onOtherAudioPlay(id, () => audio.pause());
    return () => {
      unsubscribe();
      audio.onplay = null;
      audio.onpause = null;
      audio.onended = null;
      audio.ontimeupdate = null;
      audio.pause();
      audioRef.current = null;
    };
  }, [id, previewUrl]);

  /** Resolves to false when nothing could be played or paused. */
  const toggle = async (): Promise<boolean> => {
    const audio = audioRef.current;
    if (!audio) return false;
    if (!audio.paused) {
      audio.pause();
      return true;
    }
    broadcastAudioPlay(id);
    return startAudio(audio);
  };

  return { isPlaying, progress, toggle };
}
