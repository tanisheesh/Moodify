# Moodify — Architecture

---

## 1. Stack & Runtime

| Layer | Technology | Runtime / Region / Notes |
|---|---|---|
| Framework | Next.js (App Router, Turbopack) · TypeScript (`strict`) | Vercel Functions · Node.js · `pnpm` |
| UI & Styling | React · Tailwind CSS · Radix UI (`slot`, `toast`) · `lucide-react` · Geist | Dark studio theme (`#09090b` / `#E11D48`), tested at `375px` and `1280px` |
| Validation | Zod | Server Action input, API bodies, and LLM output |
| AI / LLM | Groq SDK, up to `5` model attempts per request | JSON mode, `20s` per attempt, `10m` model list cache |
| Platform Resolvers | Spotify Web API & OAuth 2.0 · YouTube Music · JioSaavn · iTunes Search API | Parallel lookups with `AbortSignal` timeouts |
| Testing & Security | Vitest · Playwright · axe-core · Biome · CodeQL · Gitleaks · Renovate | Run by GitHub Actions |

---

## 2. System Topology & Components

```mermaid
flowchart LR
  Browser[Browser Studio UI<br/>studio.tsx] -->|Server Actions| Next[Next.js App Router<br/>actions.ts · converter-actions.ts]
  Browser -->|OAuth Popup & Export| SpotifyRoutes["/api/spotify/*<br/>login · callback · create-playlist"]
  Next -->|JSON Mode + models.list| Groq[Groq Cloud API]
  Next -->|Parallel Catalog Lookup| SpotifyAPI[Spotify Web API<br/>client_credentials]
  Next -->|WEB_REMIX JSON + watch_videos| YTMusic[YouTube Music API]
  Next -->|search.getResults + generateAuthToken| JioSaavn[JioSaavn API<br/>320kbps AAC]
  Next -->|iTunes Song Search| Apple[iTunes Search API]
  SpotifyRoutes -->|Authorization Code + Playlist Write| SpotifyAPI
```

```text
src/
  app/
    page.tsx                  Server-rendered home page: JSON-LD, splash screen, studio, footer
    actions.ts                Server Action: fetchRecommendations
    converter-actions.ts      Server Action: convertPlaylistAction
    api/health/               GET: configuration status, 200 or 503
    api/openapi.json/         GET: OpenAPI description (src/lib/openapi-spec.ts)
    api/spotify/              login, callback, create-playlist
    api-docs/                 Interactive API reference
    privacy/, terms/          Legal pages
    not-found.tsx, error.tsx  404 page and error boundary
    robots.ts, sitemap.ts, manifest.ts, llms.txt/, indexnow-key.txt/
    opengraph-image.tsx, twitter-image.tsx, icon.svg
  ai/flows/interpret-mood.ts  Curation prompt, output normaliser, Zod schema, enrichment
  lib/
    groq.ts                   completeJson(): model discovery, fallback, limits
    playlist-url.ts           https + exact host allowlist for playlist URLs
    importers/                One playlist importer per platform
    platforms/                One catalog resolver per platform
    music-platforms.ts        Merges the four catalogs for a song or playlist
    playlist-converter.ts     Import, title cleaning, batched matching, export links
    clean-track-titles.ts     Optional LLM cleanup of YouTube titles
    spotify-auth.ts           Credentials, redirect URI, cookies, OAuth state
    spotify-auth-page.ts      Popup result page with a strict CSP
    spotify-popup.ts          Browser side of the sign-in popup
    rate-limit.ts, errors.ts, json.ts, audio.ts, utils.ts
  components/                 Studio, forms, cards, queue player, page shell, footer
    ui/                       Domain-agnostic primitives
  hooks/                      use-audio-preview, use-queue-player, use-toast
  config/                     genres, studio presets, site metadata
  types/music.ts              Shared contracts
tests/
  unit/, integration/         Vitest, no network
  e2e/                        Playwright + axe against the production build
```

### Component Boundaries
- **UI Layer (`src/components/*`, `src/hooks/*`):** `studio.tsx` owns the tabs and the Spotify dock. Both tabs stay mounted, so results survive a tab switch. Never holds API keys and never calls a catalog.
- **Action & Route Boundary (`src/app/actions.ts`, `converter-actions.ts`, `api/*`):** Validates input with Zod, applies rate limits, manages OAuth cookies, and turns errors into safe messages.
- **Orchestration & Platform Layer (`src/ai/flows/*`, `src/lib/*`):** Marked `server-only`. Handles model fallback, catalog lookups, playlist imports, and `TLGG` playlist links.

---

## 3. End-to-End Request Flows

### 3.1 Mood Curation Flow

```mermaid
sequenceDiagram
  autonumber
  actor U as Listener
  participant UI as Studio UI (mood-studio.tsx)
  participant SA as Server Action (actions.ts)
  participant AI as Groq Flow (interpret-mood.ts)
  participant MP as Platform Engine (music-platforms.ts)
  participant Ext as Spotify / YT Music / JioSaavn / iTunes

  U->>UI: Enters mood, language, >=1 genres & submits
  UI->>SA: fetchRecommendations(FormData)
  SA->>SA: Zod validation + rate limit (10/min)
  SA->>AI: generateMusicRecommendations({ mood, language, genres })
  AI->>AI: completeJson() picks models (10m cache / models.list())
  AI->>Ext: Groq chat.completions.create (JSON mode, temp 0.65)
  Ext-->>AI: Raw JSON (5 songs, 2 playlists, analysis)
  AI->>AI: parseCuration() (aliases, duplicates, Zod)
  par Parallel Track & Playlist Enrichment
    AI->>MP: Promise.all(5 songs + 2 playlists)
    MP->>Ext: Spotify /v1/search + YT WEB_REMIX + JioSaavn + iTunes (Promise.all)
    Ext-->>MP: Canonical URLs, artwork, 320kbps auth_url, previews
  end
  MP-->>AI: Enriched Song[] & Playlist[]
  SA->>MP: generateYouTubePlaylistLinks(videoIds)
  MP->>Ext: GET youtube.com/watch_videos?video_ids=... (redirect: manual)
  Ext-->>MP: 302 Location -> list=TLGG...
  SA-->>UI: ActionResponse { songs[5], playlists[2], analysis, youtubeQueueUrl }
  UI-->>U: Renders liner notes, 5 track cards & 2 playlist cards
```

### 3.2 Cross-Platform Playlist Conversion & Export Flow

```mermaid
sequenceDiagram
  autonumber
  actor U as Listener
  participant UI as playlist-converter.tsx / SaveToSpotifyButton
  participant CA as convertPlaylistAction
  participant PC as playlist-converter.ts
  participant MP as music-platforms.ts
  participant OAuth as /api/spotify/* Routes
  participant SpAPI as Spotify / YT Music / JioSaavn / Apple

  U->>UI: Pastes Spotify / YT / JioSaavn / Apple playlist URL
  UI->>CA: convertPlaylistAction(FormData)
  CA->>PC: convertPlaylistFromUrl(url)
  PC->>PC: parsePlaylistUrl(url) (https + exact host)
  PC->>SpAPI: Fetch up to 50 source tracks (embed JSON / WEB_REMIX / webapi.get / server-data)
  SpAPI-->>PC: RawPlaylistTrack[] (capped at 50)
  opt Source is YouTube with noisy video titles
    PC->>SpAPI: Groq cleanTrackTitles (temp 0.1)
    SpAPI-->>PC: Normalized { name, artist }[]
  end
  loop Batches of 10 tracks
    PC->>MP: Promise.all(enrichSongAcrossPlatforms)
    MP->>SpAPI: Parallel 4-platform search + JioSaavn 320kbps token
  end
  PC->>MP: generateYouTubePlaylistLinks(videoIds)
  CA-->>UI: PlaylistConversionResult (tracks, youtubeMusicPlaylistUrl, spotifyTrackUris)

  alt User clicks "Save to My Spotify"
    UI->>OAuth: POST /api/spotify/create-playlist
    OAuth-->>UI: 401 NOT_AUTHENTICATED (if cookie absent)
    UI->>OAuth: Open popup GET /api/spotify/login (sets state cookie)
    OAuth->>OAuth: GET /api/spotify/callback compares state
    OAuth->>SpAPI: Exchange code for a token
    OAuth-->>UI: Set httpOnly token cookie + same-origin postMessage SPOTIFY_AUTH_SUCCESS
    UI->>OAuth: Retry POST /api/spotify/create-playlist (cookie)
    OAuth->>SpAPI: POST /v1/me/playlists + POST /v1/playlists/{id}/items (<=100 URIs)
    OAuth-->>UI: 200 { playlistId, playlistUrl }
  else User clicks "Play in Browser"
    UI->>UI: Plays fullAudioUrl or previewUrl one after another via HTML5 Audio queue
  else User clicks "Open YT Music Playlist"
    UI->>SpAPI: Opens music.youtube.com/watch?v={first}&list=TLGG...
  end
```

---

## 4. Domain Model & Data Contracts (Stateless)

Moodify operates **without a database**. All state flows through typed payloads defined in `src/types/music.ts`:

```mermaid
erDiagram
  RECOMMENDATION_RESULT ||--|{ SONG : contains_up_to_5
  RECOMMENDATION_RESULT ||--|{ PLAYLIST : contains_2
  PLAYLIST_CONVERSION_RESULT ||--|{ CONVERTED_TRACK : contains_up_to_50
  CONVERTED_TRACK }o--|| ENRICHED_SONG_METADATA : extends
  SONG }o--|| ENRICHED_SONG_METADATA : extends
```

| Interface (`src/types/music.ts`) | Key Fields | Constraints / Notes |
|---|---|---|
| `EnrichedSongMetadata` | `artworkUrl`, `previewUrl`, `fullAudioUrl`, `album`, `releaseYear`, `youtubeVideoId`, `youtubeMusicUrl`, `youtubeUrl`, `jioSaavnUrl`, `spotifyTrackId`, `spotifyUrl`, `appleMusicUrl` | Populated in parallel by `enrichSongAcrossPlatforms`; artwork priority `Spotify -> iTunes -> JioSaavn -> YouTube`; audio priority `JioSaavn 320kbps -> iTunes 30s -> Spotify preview -> JioSaavn vlink` |
| `Song` | `name`, `artist`, `note?` + `EnrichedSongMetadata` | Validated `1..5` unique items by `parseCuration` |
| `Playlist` | `name`, `description` + `EnrichedPlaylistMetadata` | Validated `1..2` items (`youtubePlaylistId`, `youtubeMusicUrl`, `jioSaavnUrl`, `spotifyPlaylistId`, `spotifyUrl`) |
| `PlaylistConversionResult` | `source { platform, title, coverUrl, sourceUrl, totalFound, convertedCount }`, `tracks: ConvertedTrack[]`, `youtubePlaylistUrl?`, `youtubeMusicPlaylistUrl?`, `youtubeQueueUrl?`, `spotifyTrackUris: string[]` | `tracks` capped at `MAX_TRACKS_TO_CONVERT = 50`, each with its `position`; `spotifyTrackUris` formatted as `spotify:track:{id}` |

---

## 5. Caching, State & Concurrency Control

| Layer / Mechanism | TTL / Window | Implementation (`file`) |
|---|---|---|
| Groq available model list | `10 minutes` (`10 * 60 * 1000` ms) | Module-level `cachedModels` in `src/lib/groq.ts` |
| Spotify `client_credentials` token | `expires_in` minus `30,000ms` buffer | Module-level `cachedToken` in `src/lib/platforms/spotify.ts` |
| Platform catalog lookups (Spotify, YT Music `WEB_REMIX`, JioSaavn search, iTunes) | `86,400s` (`24 hours`) | Next.js Data Cache (`next: { revalidate: 86400 }`) through `src/lib/platforms/` |
| JioSaavn `320kbps` signed audio URL (`song.generateAuthToken`) | `3,600s` (`1 hour`) | Next.js Data Cache (`next: { revalidate: 3600 }`) in `src/lib/platforms/jiosaavn.ts` |
| Dynamic imports & OAuth calls | `no-store` (uncached) | Spotify token, `watch_videos`, and all 4 playlist importers use `cache: "no-store"` |
| Playlist batch concurrency | `batchSize = 10` parallel songs | Sequential batch loop of `Promise.all` (`5` batches max for `50` tracks) in `src/lib/playlist-converter.ts` |
| Rate limits | `60s` sliding window | In-memory per server instance in `src/lib/rate-limit.ts`: `10` curations, `6` conversions, `10` exports per client IP |
| Client submit & audio lock | Per action | `useActionState` disables submit while pending; the `moodify:audio-play` event in `src/lib/audio.ts` keeps one audio source active |

---

## 6. AI / LLM Design

### Models & Token Budgets
| Task | Provider & Fallback Chain | Max Output / Temp | Timeout |
|---|---|---|---|
| Mood Curation (`interpret-mood.ts`) | Groq (`GROQ_MODEL` → `openai/gpt-oss-120b` → `qwen/qwen3.8-27b` → `openai/gpt-oss-20b` → `qwen/qwen3.6-27b` → `llama-3.3-70b-versatile` → discovered chat models), at most `5` attempts | JSON mode · `3,000` tokens · `temperature: 0.65` | `20s` per attempt |
| YouTube Title Cleaning (`clean-track-titles.ts`) | Same chain, only for YouTube playlists with noisy titles | JSON mode · `5,000` tokens · `temperature: 0.1` | `20s` per attempt |

### Input & Pre-Processing
- **Mood curation:** Mood text (`600` characters max), language (`40` max), and genres from the supported list are validated in `src/app/actions.ts` before the prompt is built.
- **Title cleaning:** A regular expression looks for noise such as brackets, `official`, `lyrics`, or `feat.`. Clean playlists skip the LLM call.

### System Prompt & Injection Defense
- Instructions live only in the system message. Listener text is sent as JSON inside `<listener_context>` tags, with `<` escaped so that it cannot close the tag, and the model is told to treat it as a description.
- Playlist titles are sent as JSON data and are treated the same way.
- The output can only become song names, playlist names, and short notes. React renders them as text.

### Response Schema
```jsonc
{
  "songs": [
    { "name": "string", "artist": "string", "note": "string?" }
  ],
  "playlists": [
    { "name": "string", "description": "string" }
  ],
  "analysis": "string"
}
```

### Validation & Graceful Degradation
- **Parsing:** `extractJsonFromText()` accepts raw JSON or the outermost `{ ... }`. `parseCuration()` tolerates key aliases (`title`/`song`, `singer`/`performer`, `reason`/`summary`), drops duplicates, caps the counts, and validates with Zod.
- **Retriable fallback:** `completeJson()` moves to the next model on a missing or retired model, `429`, `503`, a timeout, an empty answer, or output that fails validation. Other errors, such as a bad API key, stop at once.
- **Converter degradation:** If cleaning fails or returns a different number of tracks, the conversion continues with the original titles.

---

## 7. API Contracts & Server Actions

The HTTP routes are described in `src/lib/openapi-spec.ts` and served at `/api/openapi.json` and `/api-docs`.

| Kind | Entrypoint | Auth / Limit | Input | Responses / Behavior |
|---|---|---|---|---|
| Server Action | `fetchRecommendations` | Public · `10`/min | `FormData`: `mood` (`1–600` characters), `language` (default `English`), `genres[]` (at least 1 supported slug) | `{ success, data?, errors?, message?, timestamp }` |
| Server Action | `convertPlaylistAction` | Public · `6`/min | `FormData`: `playlistUrl` (`2,000` characters max) | `{ success, data?, message?, timestamp }` |
| `GET` | `/api/health` | Public | — | `200 { status: "ok", checks, ... }` · `503` when a key is missing |
| `GET` | `/api/spotify/login` | Public | — | `307` to `accounts.spotify.com/authorize`, sets the state cookie · `500` when not configured |
| `GET` | `/api/spotify/callback` | OAuth `state` cookie | `state`, `code` or `error` | HTML result page: `200` · `400` wrong state · `500` · `502` |
| `POST` | `/api/spotify/create-playlist` | `moodify_sp_user_token` cookie · `10`/min | JSON `{ name?, description?, uris }` with `1–100` `spotify:track:` URIs | `200 { success, playlistId, playlistUrl }` · `400` · `401` · `403` · `429` · `502`, errors as `{ error, message }` |
| `GET` | `/api/openapi.json`, `/api-docs` | Public | — | OpenAPI JSON, interactive reference |
| `GET` | `/opengraph-image`, `/twitter-image`, `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/llms.txt`, `/indexnow-key.txt` | Public | — | Social cards (`1200x630`) and crawler files; the IndexNow key is `404` until `INDEXNOW_KEY` is set |

---

## 8. Security Controls

- **Secrets:** `GROQ_API_KEY`, `SPOTIFY_CLIENT_ID`, and `SPOTIFY_CLIENT_SECRET` are read only in `server-only` modules. No `NEXT_PUBLIC_` variable exists.
- **SSRF:** `parsePlaylistUrl()` accepts only `https:` URLs on exact platform hosts. Importers build their request from a fixed host, and Apple Music redirects (at most `3`) go through the same check again.
- **OAuth:** `/login` stores a random `state` (`32` bytes, `10` minutes, `httpOnly`) and `/callback` compares it in constant time. The access token goes into an `httpOnly`, `sameSite: "lax"` cookie, `secure` on HTTPS, for as long as the token is valid.
- **XSS:** The callback page shows only fixed texts under a strict Content-Security-Policy. Query text and Spotify error text never reach it, and `postMessage` is limited to the app's own origin. The opener also checks the origin and the source window.
- **Abuse:** Public actions and the export route have rate limits per client IP and server instance.
- **Error hygiene:** Visitors see only `UserFacingError` messages. Other details stay in the server log, without tokens.
- **HTTP headers (`vercel.json`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`.
- **Third-party script:** `/api-docs` loads a pinned Scalar version with a Subresource Integrity hash.

---

## 9. Error Handling, Reliability & Observability

| Failure Mode | System Behavior | Logged / Alerted |
|---|---|---|
| Invalid mood input | Zod returns messages before Groq or a catalog is called | Inline alert in the form |
| Groq model missing, `429`, `503`, timeout, or invalid JSON | `completeJson` tries the next model, `5` at most | Generic message for the visitor, details in the server log |
| Single platform resolver timeout (`2.5s–4.0s`) or HTTP error | Individual resolver catches and returns `null`; remaining platforms still populate `Song` / `Playlist` | Graceful partial metadata (fallback cover art & links) |
| Catalog refuses requests (`403` / `429`) | That platform's links are missing; a JioSaavn import explains that JioSaavn is refusing requests | Inline alert for imports |
| Missing API keys | `/api/health` answers `503` and the footer shows `System Degraded` | Health endpoint |
| YouTube `watch_videos` redirect failure | Falls back to raw `watch_videos?video_ids=...` queue URL and `music.youtube.com/watch?v={firstId}` | Transparent fallback link |
| Spotify token expired (`401`) | The route clears the cookie and answers `401`; the client opens the sign-in popup and retries | Toast |
| Vercel build / runtime logs | Standard Next.js server logs visible in Vercel Dashboard → Project → Logs | Manual inspection + weekly GitHub Maintenance Report |

---

## 10. Performance Budgets & Scale Ceilings

| Parameter / Limit | Current Configured Value | What Breaks at 10x / 100x Load | Next Scaling Step |
|---|---|---|---|
| Playlist conversion cap | `MAX_TRACKS_TO_CONVERT = 50` tracks (`batchSize = 10`, `~200` upstream fetches max) | `> 50` tracks or slow upstream APIs approach Vercel Hobby function execution ceiling | Stream batches progressively via SSE + background queue (`QStash` / `BullMQ`) |
| Upstream `AbortSignal` timeouts | `2.5s` JioSaavn stream URL · up to `4s` per catalog search · `6–6.5s` per playlist import request | Cold upstream responses drop individual platform links | Tune per-platform retries & edge-cached Redis layer |
| In-memory state (model list, Spotify token, rate limits) | Per-serverless-instance memory (`10m` / `~59.5m`) | Cold starts across many concurrent lambdas re-fetch `models.list()` and Spotify tokens, and every instance counts its own rate limits | Move shared caches & rate limits to Upstash Redis |
| Groq & Spotify quotas | Free/Developer rate limits + `25` Dev Mode OAuth users | Burst traffic triggers `429` across concurrent anonymous users | Shared rate-limit store + Groq paid tier + Spotify Extended Quota |

---

## 11. Explicit Scope Cuts

- **Database & user accounts** — Deliberately omitted in v1 so first-time visitors experience instant curation and playlist conversion without authentication walls.
- **Playlists > 50 tracks** — Truncated deterministically (`tracks.slice(0, 50)`) to keep the request short.
- **Apple Music library write** — Read-only import supported; write requires paid Apple Developer MusicKit membership.

---

<div align="center">

<h3>Tanish Poddar</h3>

<a href="https://tanisheesh.in"><img src="https://img.shields.io/badge/Website-tanisheesh.in-111111?style=flat-square&logo=googlechrome&logoColor=white" alt="Website"></a>
<a href="https://linkedin.com/in/tanisheesh"><img src="https://img.shields.io/badge/LinkedIn-tanisheesh-0A66C2?style=flat-square" alt="LinkedIn"></a>
<a href="https://github.com/tanisheesh"><img src="https://img.shields.io/badge/GitHub-tanisheesh-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub"></a>
<a href="mailto:hi@tanisheesh.in"><img src="https://img.shields.io/badge/Email-hi%40tanisheesh.in-EA4335?style=flat-square&logo=gmail&logoColor=white" alt="Email"></a>

</div>
