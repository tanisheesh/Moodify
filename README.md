<p align="center">
  <img src="docs/assets/logo.svg" width="64" height="64" alt="Moodify logo">
</p>

<h1 align="center">Moodify</h1>

<p align="center">
  <strong>Mood-driven music curation studio and cross-platform playlist exporter across Spotify, YouTube Music, JioSaavn, and Apple Music.</strong>
</p>

<p align="center">
  <a href="https://moodify.tanisheesh.in"><strong>Live Demo</strong></a> ·
  <a href="https://moodify.tanisheesh.in/api-docs">API Docs</a> ·
  <a href="docs/ARCHITECTURE.md">Architecture</a> ·
  <a href="docs/SETUP.md">Setup</a> ·
  <a href="docs/DECISIONS.md">Decisions</a>
</p>

<p align="center">
  <a href="https://github.com/tanisheesh/Moodify/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/tanisheesh/Moodify/ci.yml?branch=main&style=flat-square&logo=githubactions&logoColor=white&label=CI" alt="CI"></a>
  <a href="https://github.com/tanisheesh/Moodify/actions/workflows/codeql.yml"><img src="https://img.shields.io/github/actions/workflow/status/tanisheesh/Moodify/codeql.yml?branch=main&style=flat-square&logo=github&logoColor=white&label=CodeQL" alt="CodeQL"></a>
  <img src="https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js">
  <img src="https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/Spotify_API-1DB954?style=flat-square&logo=spotify&logoColor=white" alt="Spotify API">
  <img src="https://img.shields.io/badge/Groq-F55036?style=flat-square" alt="Groq">
  <img src="https://img.shields.io/badge/License-GPL--3.0-E11D48?style=flat-square" alt="License">
  <a href="https://github.com/sponsors/tanisheesh"><img src="https://img.shields.io/badge/Sponsor-GitHub_Sponsors-EA4AAA?style=flat-square&logo=githubsponsors&logoColor=white" alt="Sponsor"></a>
  <a href="https://buymeacoffee.com/tanisheesh"><img src="https://img.shields.io/badge/Buy_Me_a_Coffee-FFDD00?style=flat-square&logo=buymeacoffee&logoColor=black" alt="Buy Me a Coffee"></a>
  <img src="https://komarev.com/ghpvc/?username=tanisheesh-Moodify&style=flat-square&color=06b6d4&label=views" alt="Views">
</p>

---

## What is Moodify?

Streaming platforms surface playlists built from historical listening habits rather than how you feel right now, and moving a playlist between ecosystems usually fails on messy video titles or regional catalog gaps. **Moodify** pairs a natural-language mood curation studio with a 4-platform playlist converter and exporter. Describe your current state, language, and sonic palette from 126 genres to get five curated tracks and two playlist directions with exact direct links and in-app audio playback — or paste any public playlist from Spotify, YouTube Music, JioSaavn, or Apple Music to match and export tracks across platforms in one click.

> **Live demo →** [https://moodify.tanisheesh.in](https://moodify.tanisheesh.in)

---

## What you get

- **Natural-language mood curation** — Describe how right now feels, pick a language, and choose from 126 genres to get 5 tracks, 2 playlist directions, and curator liner notes.
- **Direct platform links instead of search pages** — The server matches tracks to their own pages on **Spotify**, **YouTube Music**, **JioSaavn**, and **Apple Music**, and shows only the links it found.
- **Playlist converter and exporter** — Import up to 50 tracks from a public Spotify, YouTube Music, JioSaavn, or Apple Music playlist, clean noisy video titles with an LLM, and export in one click.
- **In-app playback** — Preview tracks on their covers, play a converted playlist as a queue, or open the docked Spotify player. Only one source plays at a time.

---

## By the numbers

| Metric | Value | Source |
|---|---|---|
| Sonic palette & presets | `126` genres · `7` languages plus custom input · `5` mood scenarios | `src/config/genres.ts`, `src/config/studio.ts` |
| Curation output | `5` tracks + `2` playlist directions per query | `src/ai/flows/interpret-mood.ts` |
| Conversion cap | `50` tracks in parallel batches of `10` · `100` tracks per Spotify export | `src/lib/playlist-converter.ts`, `src/app/api/spotify/create-playlist/route.ts` |
| Upstream timeouts | `2.5–4s` per catalog request · `6–6.5s` per playlist import request · `20s` per LLM attempt | `src/lib/platforms/`, `src/lib/importers/`, `src/lib/groq.ts` |
| Rate limits per client and server instance | `10` curations · `6` conversions · `10` exports per minute | `src/app/actions.ts`, `src/app/converter-actions.ts`, `src/app/api/spotify/create-playlist/route.ts` |
| Automated tests | `74` unit and integration tests · `14` E2E tests at 2 viewports, with axe checks | `tests/` |

---

## Stack

| Layer | Tech |
|---|---|
| Frontend | Next.js (App Router) · React · TypeScript · Tailwind CSS · Radix UI · Geist |
| AI & Curation | Groq SDK with model discovery and fallback · Zod |
| Platform Resolvers | Spotify Web API & OAuth 2.0 · YouTube Music · JioSaavn · iTunes Search API |
| Quality | Vitest · Playwright · axe-core · Biome |
| Infra & Security | Vercel · GitHub Actions · CodeQL · Gitleaks · Renovate |

---

## Engineering Decisions

**Why resolve track and playlist IDs on the server instead of linking to `/search?q=`?**
Search links make listeners hunt through results and break when regional catalogs differ. Looking up four catalogs in parallel returns direct links, cover art, and playable audio in one server round trip, and a miss on one catalog never hides the others.

**Why use YouTube Music's JSON endpoint and the `watch_videos` redirect?**
Scraping YouTube's result pages moves far more data per track and is throttled quickly. The JSON search endpoint returns official songs, and the redirect of `watch_videos?video_ids=...` yields a playable playlist without OAuth or API quota.

**Why discover Groq models at runtime?**
A single hardcoded model breaks production when the provider retires it. Moodify caches the live model list for 10 minutes and tries up to 5 models on missing-model, rate-limit, timeout, or invalid-output errors.

**Why does the Spotify token never reach page scripts?**
It is stored in an `httpOnly` cookie. The sign-in popup reports only success or failure to its own origin, and a random `state` value ties the callback to the browser that started it.

**What would you improve next?**
Stream each converted batch to the page as it finishes, and move the per-instance rate limits to a shared store once traffic needs a global quota.

---

## Docs

| Document | Description |
|---|---|
| [PRD](docs/PRD.md) | Product requirements — impact, acceptance criteria, edge cases, quota budget |
| [Architecture](docs/ARCHITECTURE.md) | System topology, API & Server Action contracts, caching, LLM design, scale ceilings |
| [Decisions](docs/DECISIONS.md) | Technical ADRs — comparison tables, tradeoffs, and reversal triggers |
| [Setup](docs/SETUP.md) | Local development, env vars, tests, and troubleshooting |
| [Deploy](docs/DEPLOY.md) | Production topology, smoke checks, rollback, and incident runbooks |
| [Contributing](CONTRIBUTING.md) | Branching, PR gates, commit style, and AI contribution rules |
| [Changelog](CHANGELOG.md) | Release history |
| [Security](SECURITY.md) | Vulnerability reporting SLAs, automated controls, and Safe Harbor |
| [Accessibility](ACCESSIBILITY.md) | WCAG AA target, test coverage, and barrier reporting |

---

<div align="center">

<h3>Tanish Poddar</h3>

<a href="https://tanisheesh.in"><img src="https://img.shields.io/badge/Website-tanisheesh.in-111111?style=flat-square&logo=googlechrome&logoColor=white" alt="Website"></a>
<a href="https://linkedin.com/in/tanisheesh"><img src="https://img.shields.io/badge/LinkedIn-tanisheesh-0A66C2?style=flat-square" alt="LinkedIn"></a>
<a href="https://github.com/tanisheesh"><img src="https://img.shields.io/badge/GitHub-tanisheesh-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub"></a>
<a href="mailto:hi@tanisheesh.in"><img src="https://img.shields.io/badge/Email-hi%40tanisheesh.in-EA4335?style=flat-square&logo=gmail&logoColor=white" alt="Email"></a>

</div>
