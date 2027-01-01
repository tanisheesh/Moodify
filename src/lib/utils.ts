import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const BROWSER_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const HTML_ENTITIES: Record<string, string> = {
  "&quot;": '"',
  "&#039;": "'",
  "&#39;": "'",
  "&apos;": "'",
  "&amp;": "&",
  "&#38;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&nbsp;": " ",
};

/** Decodes in one pass, so "&amp;lt;" becomes "&lt;" and never "<". */
export function decodeHtmlEntities(str?: string): string {
  if (!str) return "";
  return str
    .replace(
      /&(?:quot|#0?39|apos|amp|#38|lt|gt|nbsp);/g,
      (entity) => HTML_ENTITIES[entity] ?? entity,
    )
    .replace(/\u00a0/g, " ")
    .trim();
}

export function extractPrimaryArtist(artist: string): string {
  const cleaned = artist.replace(/ - Topic$/i, "").trim();
  return cleaned.split(/,|&|\bfeat\.?\b|\bft\.?\b/i)[0]?.trim() || cleaned;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}
