# Deploying Moodify

> **Live:** [https://moodify.tanisheesh.in](https://moodify.tanisheesh.in) · **Host:** Vercel · **Auto-deploy:** on push to `main`

For local development, see [SETUP.md](SETUP.md).

---

## 1. Production Topology & Resource Limits

| Component | Host / Service | Region & Runtime | Configured Limits / Quotas |
|---|---|---|---|
| Web app, Server Actions & OAuth API routes | Vercel | Recommended `bom1` · Node.js `22.x` · Next.js App Router | Upstream requests bounded by `AbortSignal` timeouts; `vercel.json` edge headers |
| AI Curation & Title Cleaning | Groq Cloud | External HTTPS API (`openai/gpt-oss-120b` + 5-model cascade) | `10m` cached model catalog · up to `5` models per request, `20s` each |
| Music Catalog Resolvers | Spotify Web API · YouTube Music `WEB_REMIX` · JioSaavn · iTunes | External HTTPS APIs | `24h` metadata cache (`86,400s`) · `1h` JioSaavn `320kbps` stream cache (`3,600s`) |
| DNS & TLS | GoDaddy → Vercel | `moodify.tanisheesh.in` | CNAME → `cname.vercel-dns.com` + automatic Vercel SSL |

---

## 2. Production Environment Variables

Configure all secrets in **Vercel → Project → Settings → Environment Variables** (never commit `.env*` files). Full key list is in [`.env.example`](../.env.example).

| Variable | Required | Host Location | Rotation / Sensitivity |
|---|---|---|---|
| `GROQ_API_KEY` | ✅ | Vercel → Env Vars (Production & Preview) | High — server-only, never `NEXT_PUBLIC_` |
| `SPOTIFY_CLIENT_ID` | ✅ | Vercel → Env Vars (Production & Preview) | Medium — server-only |
| `SPOTIFY_CLIENT_SECRET` | ✅ | Vercel → Env Vars (Production & Preview) | High — server-only |
| `GROQ_MODEL` | ❌ | Vercel → Env Vars (override primary model without deploy) | Low |
| `SPOTIFY_REDIRECT_URI` | ❌ | Vercel → Env Vars (set explicitly to `https://moodify.tanisheesh.in/api/spotify/callback` if locking production redirect) | Low |
| `INDEXNOW_KEY` | ❌ | Vercel → Env Vars (Production), and the same value as the GitHub repository variable `INDEXNOW_KEY` | Public by design, served at `/indexnow-key.txt` |

In the **Spotify Developer Dashboard → Settings → Redirect URIs**, ensure `https://moodify.tanisheesh.in/api/spotify/callback` is registered.

> Changing an env var does **not** update running deployments — trigger a redeploy after editing env vars.

---

## 3. First-Time Deploy (Vercel)

1. [vercel.com/new](https://vercel.com/new) → import `tanisheesh/Moodify`.
2. Framework preset: `Next.js` · Install command: `pnpm install --frozen-lockfile` · Root directory: `./`.
3. Add the environment variables from Section 2 and deploy.
4. Apply production runtime, security & region settings via the setup toolkit:
   ```powershell
   ..\setup-toolkit\scripts\setup-vercel-project.ps1 -Project "moodify" -RepoPath . -Region "bom1" -IgnoreDocsOnlyBuilds
   ```

---

## 4. Migrations & Backups

Moodify has no database, so a deploy needs no migration and there is nothing to back up.

---

## 5. Custom Domain & Security Headers

`moodify.tanisheesh.in` is wired via:

```powershell
..\setup-toolkit\scripts\setup-subdomain.ps1 -Subdomain "moodify" -Platform Vercel -VercelProject "moodify"
```

- **Manual DNS fallback:** Add `moodify.tanisheesh.in` in the Vercel Domains dashboard, then set GoDaddy CNAME `moodify` → `cname.vercel-dns.com` (propagation 2–10 min; automatic TLS certificate).
- **Security headers (`vercel.json`):** Applies `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` across `/(.*)`.

---

## 6. Post-Deploy Smoke Verification

Run immediately after production deploys:

```bash
# 1. Health endpoint must return 200 and "status":"ok"
curl -fsS https://moodify.tanisheesh.in/api/health

# 2. Security headers from vercel.json are active
curl -sI https://moodify.tanisheesh.in | grep -iE "x-frame-options|x-content-type-options|strict-transport-security|referrer-policy|permissions-policy"

# 3. Spotify export fails closed (401) without a session
curl -s -o /dev/null -w "%{http_code}\n" -X POST https://moodify.tanisheesh.in/api/spotify/create-playlist -H "Content-Type: application/json" -d '{"uris":[]}'

# 4. Sign-in callback rejects a request without state (400)
curl -s -o /dev/null -w "%{http_code}\n" "https://moodify.tanisheesh.in/api/spotify/callback?code=x"

# 5. Unknown pages are a real 404
curl -s -o /dev/null -w "%{http_code}\n" https://moodify.tanisheesh.in/definitely-not-a-page
```

The E2E suite can also run against a deployment: `BASE_URL=https://moodify.tanisheesh.in pnpm run test:e2e`. Its `/indexnow-key.txt` check expects `404`, so it fails there once `INDEXNOW_KEY` is set.

Interactive checks:
- [ ] `https://moodify.tanisheesh.in` loads cleanly on mobile (`375px`) and desktop (`1280px`) with zero console errors
- [ ] The footer shows `All Systems Functional`
- [ ] `Mood Curation`: submitting a mood + genres returns 5 tracks with artwork, previews, and exact direct links (`Spotify`, `YT Music`, `JioSaavn`)
- [ ] `Playlist Exporter`: testing one of the 4 sample playlists matches tracks and enables `Open YT Music Playlist` and `Play in Browser`

---

## 7. Rollback Procedure

| Layer | Rollback Action |
|---|---|
| **Vercel** | Dashboard → Deployments → select last verified production deploy → **Promote to Production** (or `vercel rollback`) |

> Always record any manual rollback (target SHA and reason) in a commit or PR so the next push to `main` does not silently re-deploy the broken commit.

---

## 8. Incident & Quota Runbooks

| Incident | Immediate Action |
|---|---|
| **Groq `404` / `429` / `503` spike** | Verify fallback chain logs; set `GROQ_MODEL` env var on Vercel to an active unthrottled model (e.g. `qwen/qwen3.8-27b` or `openai/gpt-oss-20b`) and redeploy |
| **Spotify `Save to My Spotify` fails (`403` / redirect error)** | Verify user's Spotify email is allowlisted under Spotify Dashboard → **User Management** (required in Development Mode) and confirm `https://moodify.tanisheesh.in/api/spotify/callback` is registered |
| **Upstream playlist importer breaks (Spotify embed / YT `WEB_REMIX` / Apple `serialized-server-data`)** | Check Vercel Logs for parser error message; inspect upstream response markup/JSON shape and patch the importer in `src/lib/importers/` |
| **JioSaavn answers `403` / `429`** | JioSaavn is blocking the server's IP address. Other platforms keep working; wait for the block to end |
| **Suspected secret leak** | Revoke `GROQ_API_KEY` or rotate `SPOTIFY_CLIENT_SECRET` immediately in vendor dashboard → update Vercel env vars → redeploy → confirm Gitleaks & Secret Scanning pass |

---

## 9. Monitoring & Automated Maintenance

- **Logs:** Vercel → Project → Logs
- **Status:** `/api/health` checks configuration only, without spending API quota. The footer shows its result.
- **Search indexing:** `seo-ping.yml` submits the sitemap to IndexNow after a production deploy. It stays inactive until the repository variable `INDEXNOW_KEY` is set.
- **Automated Hygiene:** Renovate (`Yantra [bot]`), CodeQL, Gitleaks secret scanning, PR Dependency Review, and weekly Maintenance Report run via `.github/workflows/`.

---

## Known Production Limitations

- **Spotify Development Mode OAuth:** Creating playlists in a user's Spotify account (`Save to My Spotify`) requires the user's Spotify email to be registered under **User Management** in the Spotify Developer Dashboard while the Spotify app is in Development Mode. Track/playlist matching (`client_credentials`) works for all visitors without restriction.

---

<div align="center">

<h3>Tanish Poddar</h3>

<a href="https://tanisheesh.in"><img src="https://img.shields.io/badge/Website-tanisheesh.in-111111?style=flat-square&logo=googlechrome&logoColor=white" alt="Website"></a>
<a href="https://linkedin.com/in/tanisheesh"><img src="https://img.shields.io/badge/LinkedIn-tanisheesh-0A66C2?style=flat-square" alt="LinkedIn"></a>
<a href="https://github.com/tanisheesh"><img src="https://img.shields.io/badge/GitHub-tanisheesh-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub"></a>
<a href="mailto:hi@tanisheesh.in"><img src="https://img.shields.io/badge/Email-hi%40tanisheesh.in-EA4335?style=flat-square&logo=gmail&logoColor=white" alt="Email"></a>

</div>
