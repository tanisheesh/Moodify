import { describe, expect, it, vi } from "vitest";
import { importAppleMusicPlaylist } from "@/lib/importers/apple-music";
import { importJioSaavnPlaylist } from "@/lib/importers/jiosaavn";

const APPLE_URL = new URL("https://music.apple.com/in/playlist/hits/pl.1");
const SAAVN_URL = new URL("https://www.jiosaavn.com/featured/mix/token__");

function mockFetch(...responses: Response[]) {
  const fetchMock = vi.fn<typeof fetch>();
  for (const response of responses) fetchMock.mockResolvedValueOnce(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const redirectTo = (location: string) =>
  new Response(null, { status: 302, headers: { location } });

describe("importAppleMusicPlaylist", () => {
  const data = {
    items: [
      {
        title: "Song A",
        contentDescriptor: { kind: "song" },
        subtitleLinks: [{ title: "Artist A" }],
      },
      { title: "Not a song", contentDescriptor: { kind: "album" } },
    ],
  };
  const page = `<meta property="og:title" content="Hits &amp; More on Apple Music">
<script type="application/json" id="serialized-server-data">${JSON.stringify(data)}</script>`;

  it("reads the songs and the decoded title", async () => {
    mockFetch(new Response(page));
    const playlist = await importAppleMusicPlaylist(APPLE_URL);
    expect(playlist.title).toBe("Hits & More");
    expect(playlist.tracks).toEqual([{ name: "Song A", artist: "Artist A" }]);
  });

  it("follows redirects on Apple Music only", async () => {
    const allowed = mockFetch(
      redirectTo("/us/playlist/hits/pl.1"),
      new Response(page),
    );
    await importAppleMusicPlaylist(APPLE_URL);
    expect(allowed.mock.calls[1]?.[0]).toBe(
      "https://music.apple.com/us/playlist/hits/pl.1",
    );

    const blocked = mockFetch(redirectTo("http://169.254.169.254/latest"));
    await expect(importAppleMusicPlaylist(APPLE_URL)).rejects.toThrow(
      "Could not load Apple Music playlist.",
    );
    expect(blocked).toHaveBeenCalledTimes(1);
  });
});

describe("importJioSaavnPlaylist", () => {
  it("reads decoded titles and artists", async () => {
    mockFetch(
      Response.json({
        title: "Mix",
        list: [
          {
            title: "Dil &amp; Jaan",
            more_info: { artistMap: { primary_artists: [{ name: "A" }] } },
          },
          { title: "" },
        ],
      }),
    );
    const playlist = await importJioSaavnPlaylist(SAAVN_URL);
    expect(playlist.tracks).toEqual([{ name: "Dil & Jaan", artist: "A" }]);
  });

  it("explains when JioSaavn refuses requests", async () => {
    mockFetch(new Response("Access Denied", { status: 403 }));
    await expect(importJioSaavnPlaylist(SAAVN_URL)).rejects.toThrow(
      "refusing requests right now",
    );
  });
});
