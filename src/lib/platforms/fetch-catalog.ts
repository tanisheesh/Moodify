import "server-only";

export const CATALOG_REVALIDATE_SECONDS = 86_400;

interface CatalogRequestOptions {
  timeoutMs: number;
  headers?: Record<string, string>;
  revalidate?: number;
}

/** Cached GET for a public catalog API. Returns null on a non-2xx status. */
export async function fetchCatalogJson(
  url: string,
  {
    timeoutMs,
    headers = { Accept: "application/json" },
    revalidate = CATALOG_REVALIDATE_SECONDS,
  }: CatalogRequestOptions,
): Promise<unknown> {
  const res = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(timeoutMs),
    next: { revalidate },
  });
  return res.ok ? res.json() : null;
}

/**
 * Runs one platform lookup. A miss, timeout, or outage on one catalog must not
 * hide the results of the others, so every failure becomes null.
 */
export async function resolveOrNull<T>(
  lookup: () => Promise<T | null>,
): Promise<T | null> {
  try {
    return await lookup();
  } catch {
    return null;
  }
}
