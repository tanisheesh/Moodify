import { describe, expect, it } from "vitest";
import {
  decodeHtmlEntities,
  extractPrimaryArtist,
  formatDuration,
} from "@/lib/utils";

describe("decodeHtmlEntities", () => {
  it("decodes the entities used by the music catalogs", () => {
    expect(decodeHtmlEntities("Rock &amp; Roll &quot;Live&quot;")).toBe(
      'Rock & Roll "Live"',
    );
    expect(decodeHtmlEntities("Don&#039;t &#39;n&apos;")).toBe("Don't 'n'");
    expect(decodeHtmlEntities("a &lt;b&gt; &#38; c")).toBe("a <b> & c");
  });

  it("decodes each entity only once", () => {
    expect(decodeHtmlEntities("&amp;lt;script&amp;gt;")).toBe("&lt;script&gt;");
    expect(decodeHtmlEntities("&#38;quot;")).toBe("&quot;");
  });

  it("handles empty input and non-breaking spaces", () => {
    expect(decodeHtmlEntities(undefined)).toBe("");
    expect(decodeHtmlEntities("")).toBe("");
    expect(decodeHtmlEntities("\u00a0Tum\u00a0Hi Ho&nbsp;")).toBe("Tum Hi Ho");
  });
});

describe("extractPrimaryArtist", () => {
  it("keeps the first credited artist", () => {
    expect(extractPrimaryArtist("Arijit Singh, Mithoon")).toBe("Arijit Singh");
    expect(extractPrimaryArtist("Dua Lipa feat. DaBaby")).toBe("Dua Lipa");
    expect(extractPrimaryArtist("The Midnight - Topic")).toBe("The Midnight");
    expect(extractPrimaryArtist("")).toBe("");
  });
});

describe("formatDuration", () => {
  it("formats seconds and rejects invalid values", () => {
    expect(formatDuration(65.9)).toBe("1:05");
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(-1)).toBe("0:00");
    expect(formatDuration(Number.NaN)).toBe("0:00");
  });
});
