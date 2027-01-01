# Changelog

All notable changes to **Moodify** are documented here.

This format is based on [Keep a Changelog](https://keepachangelog.com), and versions have two numbers: `MAJOR.MINOR`, starting at `1.0`.

---

## [Unreleased]

---

## [1.1] — 2027-01-02

### ✨ Added
- Privacy, Terms, 404, and error pages, and a footer with a live status check
- `/api/health`, an OpenAPI description at `/api/openapi.json`, and interactive docs at `/api-docs`
- `/llms.txt`, an IndexNow key route, per-page canonical URLs, and crawler rules for AI search
- Unit, integration, and browser tests with accessibility checks at `375px` and `1280px`, plus Biome linting and formatting
- Dynamic OpenGraph (`opengraph-image.tsx`) and Twitter (`twitter-image.tsx`) social cards, XML sitemap (`sitemap.ts`), crawler rules (`robots.txt`), PWA web manifest (`manifest.webmanifest`), vector icon (`icon.svg`), and JSON-LD `WebApplication` schema
- HTTP security headers configuration via `vercel.json` (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`)
- Runtime agent engineering guidelines (`AGENTS.md`), CodeRabbit PR review configuration (`.coderabbit.yaml`), CodeQL SAST, Gitleaks secret scanning, PR dependency review, PR auto-labeler, release workflow, and Renovate automation

### ♻️ Changed
- Split the studio page, playlist converter, catalog resolvers, and playlist importers into focused modules under 300 lines
- The home page is now server-rendered, so its text is readable without JavaScript
- Spotify exports use the `/v1/playlists/{id}/items` endpoint
- Standardized shared music and playlist TypeScript contracts in `src/types/music.ts`, centralized Groq client & 10-minute model list cache in `src/lib/groq.ts`, and unified cross-component playback synchronization (`moodify:audio-play` event in `src/lib/utils.ts`)

### 🐛 Fixed
- The link to a created Spotify playlist no longer disappears when the page updates
- Switching tabs keeps your results and stops audio from the hidden tab
- Errors stay visible next to the form, and small text meets WCAG AA contrast
- The animation-heavy parts of the page respect the reduced-motion setting
- Fixed Spotify OAuth popup lifecycle listener cleanup and token relay in `SaveToSpotifyButton` so concurrent audio players pause cleanly and expired sessions recover reliably

### 🔒 Security
- The Spotify sign-in page no longer places query text in HTML or scripts (cross-site scripting)
- Playlist URLs must use `https:` and an exact platform host, and redirects are checked again before they are followed (server-side request forgery)
- HTML entities are decoded in one pass, so double-encoded text cannot turn into markup
- The Spotify sign-in uses a single-use `state` value, and messages between windows are limited to the app's own origin
- Spotify exports accept only the `httpOnly` cookie and validate the request body, and public actions have rate limits and LLM token and time limits
- Internal error details are no longer shown to visitors
- Added `pnpm-workspace.yaml` dependency overrides (`minimatch`, `glob`, `postcss-selector-parser`, `baseline-browser-mapping`) to patch transitive security advisories

### 💀 Removed
- Removed unused UI primitives and legacy Radix dependencies from the repository
- Replaced legacy Dependabot configuration with Renovate (`Yantra [bot]`)

### 👆 Dependencies
- Upgraded Next.js (`^16.4.6`), React / React DOM (`^19.3.1`), TypeScript (`^7.0.2`), Tailwind CSS (`^3.4.19`), Zod (`^4.6.7`), `groq-sdk` (`^1.6.0`), `lucide-react` (`^1.72.0`), and `@types/node` (`^26.6.6`)

---

## 1.0 — 2024-06-30

### ✨ Added
- Natural-language mood curation engine powered by Groq LLM inference with dynamic model discovery (`openai/gpt-oss-120b`, `qwen/qwen3.8-27b`, `openai/gpt-oss-20b`) and strict Zod response validation
- Searchable 126-genre sonic palette with selected genre count badge, instant search filtering, and one-click mood scenario presets
- Quick language selector supporting English, Hindi, Punjabi, Spanish, Japanese, Korean, Instrumental, and custom languages
- 4-platform server-side exact link resolver (`src/lib/music-platforms.ts`) matching every track and playlist to exact canonical URLs across **Spotify**, **YouTube Music**, **JioSaavn**, and **Apple Music**
- Cross-platform Playlist Converter & Exporter (`src/lib/playlist-converter.ts`) supporting public playlists up to 50 tracks from Spotify, YouTube Music, JioSaavn, and Apple Music
- Spotify OAuth 2.0 playlist creation flow (`/api/spotify/*`) to save curated or converted tracklists directly into a user's Spotify account
- Server-side YouTube Music `TLGG` playlist generator and in-app JioSaavn `320kbps` HD continuous playlist queue player with seekbar and track controls

### 🎊 Improved
- Responsive dark-studio product UI (`#09090b`) adapting from compact horizontal track cards on mobile viewports (`<640px`) to 5-column record sleeves on desktop
- Custom dark-glass toast notifications with status indicator dots and auto-dismiss timing
- Polished splash screen with ambient glow, progress hairline, and smooth cubic-bezier fade-out

### 🐛 Fixed
- Resolved React 19 `useActionState` compatibility with Next.js 16 App Router
- Switched YouTube track resolution from HTML scraping to YouTube Music's `WEB_REMIX` Song catalog API to eliminate batch rate-limiting
- Replaced module-level Groq client initialization with lazy server-side instantiation and multi-model fallback

### 💀 Removed
- Removed unused template dependencies (`firebase`, `recharts`, `@tanstack/react-query`, `react-day-picker`) and 22 unused UI primitive files

---

[Unreleased]: https://github.com/tanisheesh/Moodify/compare/v1.1...HEAD
[1.1]: https://github.com/tanisheesh/Moodify/releases/tag/v1.1

---

<div align="center">

<h3>Tanish Poddar</h3>

<a href="https://tanisheesh.in"><img src="https://img.shields.io/badge/Website-tanisheesh.in-111111?style=flat-square&logo=googlechrome&logoColor=white" alt="Website"></a>
<a href="https://linkedin.com/in/tanisheesh"><img src="https://img.shields.io/badge/LinkedIn-tanisheesh-0A66C2?style=flat-square" alt="LinkedIn"></a>
<a href="https://github.com/tanisheesh"><img src="https://img.shields.io/badge/GitHub-tanisheesh-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub"></a>
<a href="mailto:hi@tanisheesh.in"><img src="https://img.shields.io/badge/Email-hi%40tanisheesh.in-EA4335?style=flat-square&logo=gmail&logoColor=white" alt="Email"></a>

</div>
