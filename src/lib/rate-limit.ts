import "server-only";
import { headers } from "next/headers";

const MAX_TRACKED_KEYS = 5000;
const hits = new Map<string, number[]>();

interface RateLimitRule {
  limit: number;
  windowMs: number;
}

/**
 * Sliding-window limiter kept in the memory of one server instance. It slows
 * down bursts from a single client; it is not a global quota.
 */
export function isRateLimited(
  key: string,
  { limit, windowMs }: RateLimitRule,
  now = Date.now(),
): boolean {
  const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return true;
  }

  if (!hits.has(key) && hits.size >= MAX_TRACKED_KEYS) {
    const oldestKey = hits.keys().next().value;
    if (oldestKey !== undefined) hits.delete(oldestKey);
  }
  hits.set(key, [...recent, now]);
  return false;
}

/** Vercel overwrites x-forwarded-for, so its first entry is the real client. */
export async function getClientIp(): Promise<string> {
  const forwardedFor = (await headers()).get("x-forwarded-for");
  return forwardedFor?.split(",")[0]?.trim() || "unknown";
}
