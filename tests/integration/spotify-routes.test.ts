import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/spotify/create-playlist/route";
import { GET as login } from "@/app/api/spotify/login/route";

const client = vi.hoisted(() => ({ ip: "" }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": client.ip }),
}));

const ENDPOINT = "https://moodify.test/api/spotify/create-playlist";
const TRACK = `spotify:track:${"a".repeat(22)}`;
const SESSION = { cookie: "moodify_sp_user_token=user-token" };
let clientCount = 0;

function create(
  body: unknown,
  headers: Record<string, string> = SESSION,
): Promise<Response> {
  return POST(
    new NextRequest(ENDPOINT, {
      method: "POST",
      headers,
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

function mockSpotify(...responses: Response[]) {
  const fetchMock = vi.fn<typeof fetch>();
  for (const response of responses) fetchMock.mockResolvedValueOnce(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  clientCount += 1;
  client.ip = `10.0.0.${clientCount}`;
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("GET /api/spotify/login", () => {
  it("redirects with the same state that it stores in the cookie", async () => {
    vi.stubEnv("SPOTIFY_CLIENT_ID", "client-id");
    vi.stubEnv("SPOTIFY_CLIENT_SECRET", "client-secret");
    const res = await login(
      new NextRequest("https://moodify.test/api/spotify/login"),
    );
    const target = new URL(res.headers.get("location") ?? "");
    const state = target.searchParams.get("state") ?? "";
    expect(target.origin).toBe("https://accounts.spotify.com");
    expect(state.length).toBeGreaterThanOrEqual(32);

    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toContain(`moodify_sp_oauth_state=${state}`);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(target.href).not.toContain("client-secret");
  });

  it("does not redirect without credentials", async () => {
    vi.stubEnv("SPOTIFY_CLIENT_ID", "");
    vi.stubEnv("SPOTIFY_CLIENT_SECRET", "");
    const res = await login(
      new NextRequest("https://moodify.test/api/spotify/login"),
    );
    expect(res.status).toBe(500);
    expect(res.headers.get("location")).toBeNull();
  });
});

describe("POST /api/spotify/create-playlist", () => {
  it("only accepts the httpOnly cookie as authentication", async () => {
    const fetchMock = mockSpotify();
    const res = await create(
      { uris: [TRACK] },
      { authorization: "Bearer stolen" },
    );
    expect(res.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ["malformed JSON", "{", "INVALID_BODY"],
    ["a foreign URI", { uris: ["spotify:album:x"] }, "INVALID_BODY"],
    ["too many tracks", { uris: Array(101).fill(TRACK) }, "INVALID_BODY"],
    ["no tracks", { uris: [] }, "NO_TRACKS"],
  ])("rejects %s", async (_case, body, error) => {
    const fetchMock = mockSpotify();
    const res = await create(body);
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("creates a private playlist and adds the tracks", async () => {
    const fetchMock = mockSpotify(
      Response.json({ id: "playlist-1" }, { status: 201 }),
      Response.json({ snapshot_id: "s" }, { status: 201 }),
    );
    const res = await create({
      name: "Rain",
      description: "line\nbreak",
      uris: [TRACK],
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      success: true,
      playlistId: "playlist-1",
      playlistUrl: "https://open.spotify.com/playlist/playlist-1",
    });
    const [createCall, addCall] = fetchMock.mock.calls;
    expect(JSON.parse(String(createCall?.[1]?.body))).toEqual({
      name: "Rain",
      description: "line break",
      public: false,
    });
    expect(addCall?.[0]).toBe(
      "https://api.spotify.com/v1/playlists/playlist-1/items",
    );
  });

  it("clears an expired session", async () => {
    mockSpotify(new Response(null, { status: 401 }));
    const res = await create({ uris: [TRACK] });
    expect(res.status).toBe(401);
    expect(res.headers.get("set-cookie")).toMatch(
      /moodify_sp_user_token=;.*Max-Age=0/i,
    );
  });

  it("answers 502 when Spotify times out", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new DOMException("slow", "TimeoutError")),
    );
    const res = await create({ uris: [TRACK] });
    expect(res.status).toBe(502);
    expect(await res.json()).toMatchObject({ error: "SPOTIFY_UNAVAILABLE" });
  });

  it("limits one client to 10 exports per minute", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 403 })),
    );
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 11; attempt += 1) {
      statuses.push((await create({ uris: [TRACK] })).status);
    }
    expect(statuses).toEqual([...Array(10).fill(403), 429]);
  });
});
