"use client";

import { useEffect, useRef, useState } from "react";
import { broadcastAudioPlay, onOtherAudioPlay, startAudio } from "@/lib/audio";
import type { ConvertedTrack } from "@/types/music";

const QUEUE_PLAYER_ID = "jiosaavn-hd-queue";
const QUEUE_VOLUME = 0.9;

export function getStreamUrl(track?: ConvertedTrack): string | undefined {
  return track?.fullAudioUrl ?? track?.previewUrl;
}

/** Plays the given tracks back to back. The queue is closed until started. */
export function useQueuePlayer(tracks: ConvertedTrack[]) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const currentTrack = index === null ? undefined : tracks[index];
  const streamUrl = getStreamUrl(currentTrack);
  const lastIndex = tracks.length - 1;

  useEffect(() => {
    if (index === null || !streamUrl) return;
    const audio = new Audio(streamUrl);
    audio.volume = QUEUE_VOLUME;
    audio.onplay = () => setIsPlaying(true);
    audio.onpause = () => setIsPlaying(false);
    audio.ontimeupdate = () => setCurrentTime(audio.currentTime);
    audio.onloadedmetadata = () => setDuration(audio.duration || 0);
    audio.onended = () => {
      if (index < lastIndex) setIndex(index + 1);
    };
    audioRef.current = audio;
    setCurrentTime(0);
    setDuration(0);

    const unsubscribe = onOtherAudioPlay(QUEUE_PLAYER_ID, () => audio.pause());
    broadcastAudioPlay(QUEUE_PLAYER_ID);
    void startAudio(audio);

    return () => {
      unsubscribe();
      audio.onplay = null;
      audio.onpause = null;
      audio.ontimeupdate = null;
      audio.onloadedmetadata = null;
      audio.onended = null;
      audio.pause();
      audioRef.current = null;
      setIsPlaying(false);
    };
  }, [index, lastIndex, streamUrl]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) {
      setIndex(0);
    } else if (audio.paused) {
      broadcastAudioPlay(QUEUE_PLAYER_ID);
      void startAudio(audio);
    } else {
      audio.pause();
    }
  };

  const playTrack = (track: ConvertedTrack) => {
    if (track === currentTrack) {
      toggle();
      return;
    }
    const trackIndex = tracks.indexOf(track);
    if (trackIndex !== -1) setIndex(trackIndex);
  };

  const seek = (seconds: number) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = seconds;
    setCurrentTime(seconds);
  };

  return {
    currentTrack,
    position: (index ?? 0) + 1,
    total: tracks.length,
    isPlaying,
    currentTime,
    duration,
    hasPrevious: index !== null && index > 0,
    hasNext: index !== null && index < lastIndex,
    toggle,
    playTrack,
    seek,
    previous: () => setIndex((current) => Math.max(0, (current ?? 0) - 1)),
    next: () => setIndex((current) => Math.min(lastIndex, (current ?? 0) + 1)),
    close: () => setIndex(null),
  };
}

export type QueuePlayer = ReturnType<typeof useQueuePlayer>;
