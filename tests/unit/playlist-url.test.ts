import { describe, expect, it } from "vitest";
import { detectPlaylistPlatform } from "@/lib/playlist-url";

describe("detectPlaylistPlatform", () => {
  it.each([
    ["https://open.spotify.com/playlist/2gjWL0J5SQKceERGJ8Lb5e", "spotify"],
    ["https://music.youtube.com/playlist?list=PL123", "youtube"],
    ["https://www.youtube.com/playlist?list=PL123", "youtube"],
    ["https://youtube.com/playlist?list=PL123", "youtube"],
    ["https://m.youtube.com/playlist?list=PL123", "youtube"],
    ["https://youtu.be/abc?list=PL123", "youtube"],
    ["https://www.jiosaavn.com/featured/x/abc", "jiosaavn"],
    ["https://music.apple.com/us/playlist/x/pl.1", "apple-music"],
    ["  https://OPEN.spotify.com/playlist/abc  ", "spotify"],
  ])("accepts %s", (url, platform) => {
    expect(detectPlaylistPlatform(url)).toBe(platform);
  });

  it.each([
    "https://music.apple.com.attacker.tld/playlist/x",
    "https://attacker.tld/music.apple.com",
    "https://music.apple.com@attacker.tld/x",
    "https://evilspotify.com/playlist/abc",
    "https://open.spotify.com.evil.io/playlist/abc",
    "https://notyoutube.com/playlist?list=PL123",
    "https://fakejiosaavn.com/featured/x/abc",
    "http://music.apple.com/us/playlist/x/pl.1",
    "https://music.apple.com:8443/us/playlist/x/pl.1",
    "https://user:pass@music.apple.com/us/playlist/x/pl.1",
    "file:///etc/passwd",
    "http://169.254.169.254/latest/meta-data",
    "not a url",
    "",
  ])("rejects %s", (url) => {
    expect(detectPlaylistPlatform(url)).toBeNull();
  });
});
