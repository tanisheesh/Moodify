import type { SourcePlatform } from "@/types/music";

// Exact hostnames only: substring checks accept hosts like "music.apple.com.evil.tld".
const PLATFORM_BY_HOST = new Map<string, SourcePlatform>([
  ["open.spotify.com", "spotify"],
  ["youtube.com", "youtube"],
  ["www.youtube.com", "youtube"],
  ["m.youtube.com", "youtube"],
  ["music.youtube.com", "youtube"],
  ["youtu.be", "youtube"],
  ["jiosaavn.com", "jiosaavn"],
  ["www.jiosaavn.com", "jiosaavn"],
  ["saavn.com", "jiosaavn"],
  ["www.saavn.com", "jiosaavn"],
  ["music.apple.com", "apple-music"],
  ["geo.music.apple.com", "apple-music"],
  ["itunes.apple.com", "apple-music"],
]);

export interface ParsedPlaylistUrl {
  platform: SourcePlatform;
  url: URL;
}

export function parsePlaylistUrl(rawUrl: string): ParsedPlaylistUrl | null {
  const trimmed = rawUrl.trim();
  if (!URL.canParse(trimmed)) return null;

  const url = new URL(trimmed);
  const isPlainHttps =
    url.protocol === "https:" && !url.port && !url.username && !url.password;
  if (!isPlainHttps) return null;

  const platform = PLATFORM_BY_HOST.get(url.hostname);
  return platform ? { platform, url } : null;
}

export function detectPlaylistPlatform(rawUrl: string): SourcePlatform | null {
  return parsePlaylistUrl(rawUrl)?.platform ?? null;
}
