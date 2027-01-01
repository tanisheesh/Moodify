import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/spotify/callback/route";

const BASE = "https://moodify.test/api/spotify/callback";
const STATE = "a".repeat(64);

function callback(query: Record<string, string>, stateCookie?: string) {
  return GET(
    new NextRequest(`${BASE}?${new URLSearchParams(query)}`, {
      headers: stateCookie
        ? { cookie: `moodify_sp_oauth_state=${stateCookie}` }
        : {},
    }),
  );
}

function mockTokenResponse(status: number, body: unknown) {
  const fetchMock = vi.fn(async () => Response.json(body, { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  vi.stubEnv("SPOTIFY_CLIENT_ID", "client-id");
  vi.stubEnv("SPOTIFY_CLIENT_SECRET", "client-secret");
});

describe("GET /api/spotify/callback", () => {
  it("never reflects the error parameter into the page", async () => {
    const payload = "</script><script>alert(document.domain)</script>";
    const res = await callback({ error: payload, state: STATE }, STATE);
    const html = await res.text();
    expect(html).not.toContain("alert(document.domain)");
    expect(html).toContain("SPOTIFY_AUTH_ERROR");
  });

  it("never reflects an upstream error description into the page", async () => {
    mockTokenResponse(400, { error_description: "<img src=x onerror=pwn()>" });
    const res = await callback({ code: "c", state: STATE }, STATE);
    expect(await res.text()).not.toContain("onerror=pwn()");
    expect(res.headers.get("set-cookie") ?? "").not.toContain(
      "moodify_sp_user_token=",
    );
  });

  it("pins postMessage to its own origin and keeps the token out of the page", async () => {
    mockTokenResponse(200, { access_token: "secret-token", expires_in: 3600 });
    const res = await callback({ code: "c", state: STATE }, STATE);
    const html = await res.text();
    expect(html).toContain("SPOTIFY_AUTH_SUCCESS");
    expect(html).not.toContain('"*"');
    expect(html).not.toContain("secret-token");

    const cookies = res.headers.getSetCookie();
    const token = cookies.find((c) => c.startsWith("moodify_sp_user_token="));
    expect(token).toContain("secret-token");
    expect(token).toMatch(/HttpOnly/i);
    expect(token).toMatch(/SameSite=lax/i);
    expect(
      cookies.find((c) => c.startsWith("moodify_sp_oauth_state=;")),
    ).toBeDefined();
  });

  it.each([
    ["missing cookie", { code: "c", state: STATE }, undefined],
    ["missing parameter", { code: "c" }, STATE],
    ["different value", { code: "c", state: "b".repeat(64) }, STATE],
  ])("rejects an OAuth state with a %s", async (_name, query, cookie) => {
    const fetchMock = mockTokenResponse(200, { access_token: "t" });
    const res = await callback(query as Record<string, string>, cookie);
    expect(res.status).toBe(400);
    expect(await res.text()).toContain("SPOTIFY_AUTH_ERROR");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports missing server credentials without calling Spotify", async () => {
    vi.stubEnv("SPOTIFY_CLIENT_SECRET", "");
    const fetchMock = mockTokenResponse(200, { access_token: "t" });
    const res = await callback({ code: "c", state: STATE }, STATE);
    expect(res.status).toBe(500);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
