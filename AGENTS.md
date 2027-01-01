# Moodify — Agent Development Guidelines

Follow these rules strictly on every file you create or modify in **Moodify**.

---

## 1. File Organization & Architecture

- **File naming:**
  - TypeScript / JavaScript: ALWAYS use `kebab-case` (`music-platforms.ts`, `playlist-converter.ts`, `save-to-spotify-button.tsx`), except Next.js App Router files (`page.tsx`, `layout.tsx`, `route.ts`, `actions.ts`, `opengraph-image.tsx`, `twitter-image.tsx`, `sitemap.ts`, `robots.ts`, `manifest.ts`, `not-found.tsx`, `error.tsx`).
- **File size limit:** Keep files focused and **under 300 lines**. When a page, component, or library module approaches 300 lines, split it into cohesive submodules (`src/components/`, `src/hooks/`, `src/lib/`).
- **Layered separation:**
  - `src/components/ui/` — pure, domain-agnostic UI primitives (`Button`, `Input`, `Textarea`, `Alert`, `Toast`). No `fetch()`, Server Actions, or business logic inside `ui/`.
  - `src/components/` — product feature components composed from `ui/` primitives (`genre-selector.tsx`, `llm-recommendation-card.tsx`, `conversion-result.tsx`). Shared page chrome lives in `page-shell.tsx`, `legal-page.tsx`, `status-page.tsx`, and `site-footer.tsx`.
  - `src/hooks/` — reusable client hooks (`use-toast.ts`, `use-audio-preview.ts`, `use-queue-player.ts`).
  - `src/config/` — static product data (`site.ts`, `studio.ts`, `genres.ts`).
  - `src/lib/` & `src/ai/flows/` — server-only business logic, Groq orchestration, catalog resolvers (`platforms/`), playlist importers (`importers/`), and Zod schemas (`import "server-only"`). Browser helpers in `src/lib/` (`audio.ts`, `spotify-popup.ts`) must not import server-only modules.
  - `src/app/` — thin App Router pages, Server Actions (`actions.ts`, `converter-actions.ts`), and Route Handlers (`/api/*`): validate input → call `src/lib/` or `src/ai/` → return typed response.
- **Reusability (Rule of Two):** Extract any repeated UI pattern, helper, or fetch wrapper used 2+ times into `src/components/ui/`, `src/hooks/`, or `src/lib/`. Prefer props composition over boolean flag explosion.
- **App Router only (Next.js):** Never create or expand `pages/`. Always use `src/app/`.

---

## 2. Code Style & Strictness

- **No dead code or debug clutter:** Never leave unused imports, commented-out blocks, or stray `console.log` statements.
- **Named exports at definition:** Prefer `export async function foo()` / `export function bar()` at definition point. Only use `export default` where Next.js requires it (`page.tsx`, `layout.tsx`, `opengraph-image.tsx`, `sitemap.ts`, `robots.ts`, `manifest.ts`, `next.config.ts`).
- **Control flow & async:** Use `async/await` (no raw `.then()` chains or nested callbacks). Prefer early returns with `if/else` and lookup maps over sprawling `switch` blocks. Use `for...of` for sequential async iteration (`Array.prototype.forEach` does not await).
- **Strict equality:** Always use `===` and `!==` (never `==` / `!=`).
- **Type safety:** NEVER use `@ts-ignore`, `@ts-expect-error`, or `@ts-nocheck`. Avoid `any` — use `unknown` + Zod or explicit type-guard narrowing. Share canonical interfaces in `src/types/music.ts` or derive types from Zod schemas (`z.infer<typeof ...>`).
- **Error handling:** Let pure helpers throw descriptive `Error` instances. Catch explicitly at Server Actions, Route Handlers, external API resolvers, and UI boundaries — NEVER leave empty or silent `catch {}` blocks without documented fallback reasoning.
- **Directives first:** In files needing `"use client"` or `"use server"`, put the directive on **line 1** before any imports or comments.

---

## 3. UI Craft & Anti-AI-Slop Rules

- **Banned clichés:**
  - No generic purple/indigo/pink linear gradients, neon box-shadow glows, or rainbow badge spam.
  - No cookie-cutter 3-column icon-in-circle marketing grids inside the studio workspace.
  - No emoji-prefixed app UI headings (`🚀`, `✨`), hype copy (*"Supercharge..."*), or hardcoded fake telemetry.
  - No dead buttons (`onClick={() => {}}`) or `window.alert()` / `window.confirm()`.
- **Design discipline:** Stick to the studio palette (`#09090b` canvas, `#E11D48` rose primary accent, crisp `border-white/[0.08]` 1px borders, Geist Sans + Geist Mono), consistent `lucide-react` icons, and `tabular-nums` / monospace alignment on indices and audio timers.
- **Mandatory 4 states:** Every async view (mood results, playlist conversion table, Spotify export) must handle **Loading** (`LoadingAnimation`), **Empty** (guided prompts / sample chips), **Error** (`ErrorBanner`, plus a toast for button actions), and **Populated**.
- **Footer & core pages:** Every page ends with `SiteFooter` (dynamic year, live `/api/health` status that is never hardcoded green, API Docs, Privacy, Terms, Sponsor, Buy Me a Coffee). Keep a real HTTP `404` page and the error boundary.
- **SEO & AI search:** Server-render primary copy, one `<h1>` per page, unique `<title>` (`< 60` characters), description (`150–160` characters), a self-referencing canonical on every page, and truthful JSON-LD. Update `sitemap.ts`, `llms.txt`, and `lastModified` dates when pages change.
- **Accessibility & responsiveness:** Semantic HTML (`<button>`, `<label>`, `<main>`, `<nav>`), visible `focus-visible` rings, WCAG AA contrast, zero horizontal scroll across mobile (`375px`) and desktop (`1280px`), and synchronized single-source audio playback via `broadcastAudioPlay`.

---

## 4. Security & Service Contract Rules

- **Boundary validation:** Validate every Server Action (`FormData`), Route Handler JSON body (`/api/spotify/create-playlist`), and external LLM output with **Zod** before acting on it.
- **Auth & OAuth hygiene:** Store user Spotify OAuth tokens in `httpOnly`, `sameSite: "lax"` cookies (`moodify_sp_user_token`), check the OAuth `state` cookie, pin `postMessage` to the app origin, never put request text or tokens into the callback page, and fail closed (`401`) when unauthenticated.
- **Secrets isolation:** Keep `GROQ_API_KEY`, `SPOTIFY_CLIENT_ID`, and `SPOTIFY_CLIENT_SECRET` strictly server-side (`"server-only"`). NEVER prefix server secrets with `NEXT_PUBLIC_`. Never commit `.env*` files; document new keys in `.env.example` with empty values. Never log tokens or cookies.
- **SSRF & URL allowlisting:** When accepting user-supplied playlist URLs, strictly validate `https:` protocol and exact hostname allowlists with `parsePlaylistUrl` (never substring checks) before server-side fetching, and validate every redirect again.
- **LLM safety:** Keep system curation instructions separated from user mood text, call Groq only through `completeJson` (token limit, timeout, bounded model fallback), and validate/normalize every LLM JSON response with Zod before enriching or rendering.
- **Errors:** Show visitors only `UserFacingError` messages (`toUserMessage`). Keep other details in the server log.
- **Rate limits:** Every public action that calls a paid or external service goes through `isRateLimited`.
- **Health & API docs:** Keep `/api/health` free of secrets and external calls, and update `src/lib/openapi-spec.ts` whenever an API route changes.
- **HTTP headers:** Keep security headers enforced in `vercel.json` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`).

---

## 5. Testing & Verification

- **No work is complete without tests:**
  - Pure helpers (`playlist-url.ts`, `utils.ts`, `groq.ts` and `interpret-mood.ts` parsers) → unit tests in `tests/unit/` covering happy paths + null/empty/malformed inputs.
  - Route handlers & Server Actions (`/api/spotify/*`, `actions.ts`, `converter-actions.ts`) → integration tests in `tests/integration/` covering `200`/`400`/`401`/`429` and mocked upstream timeouts.
  - Bugfixes → regression test reproducing the failure before fixing.
  - UI changes → verify mobile (`375px`) & desktop (`1280px`), zero console/page errors, and Playwright + `@axe-core/playwright` checks in `tests/e2e/`.
  - Tests never call Groq, Spotify, YouTube, JioSaavn, or Apple. Mock `fetch` instead.
- **Never bypass checks:** Never delete tests, add `.skip`, or weaken TypeScript/lint rules to force green CI.

### Verification Commands (Run Before Finishing)

```bash
pnpm run lint           # Biome lint, warnings fail
pnpm run format:check   # Biome format (fix with: pnpm run format)
pnpm run typecheck      # tsc --noEmit
pnpm run test           # Vitest unit + integration tests
pnpm run build          # next build
pnpm run test:e2e       # Playwright against the production build (port 9102)
```

If `coderabbit` CLI is installed locally, optionally run a pre-PR review on your changes:

```bash
coderabbit review --agent --uncommitted   # or --base main --gate major
```

---

## 6. Git & Commit Rules

- **Atomic commits:** `<emoji> [#issue] [scope:] <present tense lowercase message>` (see `CONTRIBUTING.md`).
- **PRs:** PR titles follow the commit format (`<emoji> [scope:] <present tense lowercase message>`) because squash merges use the PR title as the commit on `main`; fill the PR template, and include docs / `.env.example` / tests in the same PR.
- **Versions:** Two numbers (`1.1`, `1.2`, … `2.0`) in tags, `CHANGELOG.md`, and the OpenAPI spec; `package.json` adds `.0`.
- **Safety:** Never force-push or run `git reset --hard` on `main`. Record any production rollback SHA and reason in a commit or PR.

---

<div align="center">

<h3>Tanish Poddar</h3>

<a href="https://tanisheesh.in"><img src="https://img.shields.io/badge/Website-tanisheesh.in-111111?style=flat-square&logo=googlechrome&logoColor=white" alt="Website"></a>
<a href="https://linkedin.com/in/tanisheesh"><img src="https://img.shields.io/badge/LinkedIn-tanisheesh-0A66C2?style=flat-square" alt="LinkedIn"></a>
<a href="https://github.com/tanisheesh"><img src="https://img.shields.io/badge/GitHub-tanisheesh-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub"></a>
<a href="mailto:hi@tanisheesh.in"><img src="https://img.shields.io/badge/Email-hi%40tanisheesh.in-EA4335?style=flat-square&logo=gmail&logoColor=white" alt="Email"></a>

</div>
