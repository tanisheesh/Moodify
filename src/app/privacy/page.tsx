import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { CONTACT_EMAIL } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Moodify handles your mood text, playlist links, and Spotify sign-in, which services process them, and which cookies the site sets in your browser.",
  alternates: { canonical: "/privacy" },
};

const SECTIONS = [
  {
    title: "1. Information We Process",
    body: (
      <>
        <p>
          Moodify has no user accounts and no database. The mood text, language,
          and genres you submit are used to answer that one request. Playlist
          links are used to read the public playlist behind them.
        </p>
        <p>
          Your IP address is kept briefly in server memory to limit how many
          requests one visitor can send per minute.
        </p>
      </>
    ),
  },
  {
    title: "2. Hosting & Third-Party Processors",
    body: (
      <>
        <p>
          The site runs on Vercel, which may keep infrastructure logs such as IP
          address, user agent, and request time. Mood text and the titles of
          some YouTube playlists are sent to Groq, which runs the language
          models. Song and playlist names are looked up on Spotify, YouTube
          Music, JioSaavn, and Apple&apos;s iTunes catalog.
        </p>
        <p>
          Cover art and audio load directly from those platforms, and the
          optional Spotify player is a Spotify embed, so they receive your IP
          address when that content is shown or played. We do not sell personal
          data or run advertising trackers.
        </p>
      </>
    ),
  },
  {
    title: "3. Cookies & Local Storage",
    body: (
      <p>
        Moodify sets cookies only when you choose &ldquo;Save to My
        Spotify&rdquo;: one that protects the sign-in for up to 10 minutes, and
        one that holds your temporary Spotify access token until it expires,
        normally after one hour. Page scripts cannot read either of them.
        Moodify does not use local storage.
      </p>
    ),
  },
  {
    title: "4. Spotify Access",
    body: (
      <p>
        Moodify asks Spotify only for permission to create and change playlists,
        and uses it to create the playlist you asked for. You can remove this
        access at any time on your{" "}
        <a
          href="https://www.spotify.com/account/apps/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Spotify account page
        </a>
        .
      </p>
    ),
  },
  {
    title: "5. Contact",
    body: (
      <p>
        For questions or requests about your data, email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      lastUpdated="2027-01-02"
      sections={SECTIONS}
    />
  );
}
