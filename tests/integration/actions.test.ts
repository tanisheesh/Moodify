import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateMusicRecommendations } from "@/ai/flows/interpret-mood";
import { fetchRecommendations } from "@/app/actions";
import { convertPlaylistAction } from "@/app/converter-actions";

const client = vi.hoisted(() => ({ ip: "" }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": client.ip }),
}));
vi.mock("@/ai/flows/interpret-mood", () => ({
  generateMusicRecommendations: vi.fn(),
}));

const generate = vi.mocked(generateMusicRecommendations);
let clientCount = 0;

function form(fields: Record<string, string | string[]>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    for (const item of [value].flat()) data.append(name, item);
  }
  return data;
}

const recommend = (fields: Record<string, string | string[]>) =>
  fetchRecommendations({ success: false }, form(fields));
const convert = (playlistUrl: string) =>
  convertPlaylistAction({ success: false }, form({ playlistUrl }));

beforeEach(() => {
  clientCount += 1;
  client.ip = `10.0.1.${clientCount}`;
  generate.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("fetchRecommendations", () => {
  it.each([
    ["an empty mood", { mood: " ", genres: "pop" }, "describe"],
    ["a long mood", { mood: "x".repeat(601), genres: "pop" }, "600"],
    ["no genre", { mood: "calm" }, "at least one genre"],
    ["an unknown genre", { mood: "calm", genres: "nope" }, "Unknown genre"],
  ])("rejects %s", async (_case, fields, text) => {
    const result = await recommend(fields as Record<string, string>);
    expect(result.success).toBe(false);
    expect(result.errors?.[0]?.message).toContain(text);
    expect(generate).not.toHaveBeenCalled();
  });

  it("returns the curation with the query it answers", async () => {
    generate.mockResolvedValue({ songs: [], playlists: [], analysis: "Calm." });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const result = await recommend({ mood: " calm ", genres: ["pop"] });
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      analysis: "Calm.",
      queryContext: { mood: "calm", language: "English", genres: ["pop"] },
    });
  });

  it("hides internal error details", async () => {
    generate.mockRejectedValue(new Error("GROQ_API_KEY is not configured"));
    const result = await recommend({ mood: "calm", genres: "pop" });
    expect(result.success).toBe(false);
    expect(result.message).toMatch(/^Could not curate tracks/);
  });

  it("limits one client to 10 requests per minute", async () => {
    generate.mockRejectedValue(new Error("down"));
    for (let attempt = 0; attempt < 10; attempt += 1) {
      await recommend({ mood: "calm", genres: "pop" });
    }
    const result = await recommend({ mood: "calm", genres: "pop" });
    expect(result.message).toMatch(/^Too many requests/);
    expect(generate).toHaveBeenCalledTimes(10);
  });
});

describe("convertPlaylistAction", () => {
  it.each([
    "http://169.254.169.254/latest/meta-data",
    "https://music.apple.com.evil.example/in/playlist/x/pl.1",
    "https://evil.example/?u=open.spotify.com/playlist/abc",
  ])("never fetches %s", async (url) => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const result = await convert(url);
    expect(result.message).toMatch(/^Unsupported URL/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("limits one client to 6 conversions per minute", async () => {
    for (let attempt = 0; attempt < 6; attempt += 1) {
      await convert("https://evil.example");
    }
    expect((await convert("https://evil.example")).message).toMatch(
      /^Too many conversions/,
    );
  });
});
