import {
  CONTACT_EMAIL,
  REPOSITORY_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from "@/config/site";

const LLMS_TXT = `# ${SITE_NAME}

> ${SITE_DESCRIPTION}

## Key Pages

- [Studio](${SITE_URL}/): Mood curation from a text description, 126 genres, and a language, plus a playlist converter for public playlists of up to 50 tracks.
- [API Docs](${SITE_URL}/api-docs): Interactive OpenAPI reference for the health and Spotify export endpoints.
- [Privacy Policy](${SITE_URL}/privacy): Data handling, third-party services, and cookies.
- [Terms of Use](${SITE_URL}/terms): Usage terms and open-source license.

## Source & Author

- [GitHub Repository](${REPOSITORY_URL}): Source code, architecture docs, and issue tracker.
- [Author — Tanish Poddar](https://tanisheesh.in): Portfolio and contact (${CONTACT_EMAIL}).
- [Sponsor](https://github.com/sponsors/tanisheesh): Support ongoing open-source maintenance.
`;

export function GET() {
  return new Response(LLMS_TXT, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
