# CLAUDE.md

Write code, comments, and documentation in English. Source comments are in English; keep it that way. The one exception is the glossary's scenes: `lib/cenas/fonte/` was ported from a Portuguese package and keeps its Portuguese comments, so a new comment there is written in Portuguese to match its file, as is `lib/cenas/REGRAS_CENAS.md`. The Portuguese prose docs (`DOCUMENTACAO.md`, `README.md`, `REVISAO_TECNICA.md`) stay as-is unless asked.

User-facing UI strings are written in Portuguese first — the product is for a Brazilian audience — and the translated pages carry English beside them (see "Languages" below). An English comment still quotes those strings verbatim when it cites a UI label or a data value (`"Área desenhada"`, `'chuva'`), and keeps the domain terms the codebase uses untranslated (`recorte`, `mata branca`).

## Commands

```bash
python tests/scripts/test_build_sif.py           # unit tests of scripts/build-sif.py (stdlib unittest)
npm run contrast         # WCAG contrast check of the 12 monthly accents; runs in CI
npm run a11y             # axe on scripts/a11y/routes.ts (A11Y_BASE_URL, A11Y_SESSION); runs in CI
npm run a11y:screens -- capture <dir> | compare <before> <after> <diff>   # the no-visual-change guard
```

CI (`.github/workflows/ci.yml`) runs `npm ci`, `npm run lint`, `npm run build`, `npm run contrast` and the axe check (`npm run a11y`) — it does **not** run `npm test`, so run that locally.

Data/GEE scripts (require the service account credential): `npm run breaks` (Jenks, writes into `config/mapa/layers.json`), `npm run clip`, `npm run trim`, `npm run prewarm`, `node scripts/verify-assets.mjs`, `node scripts/list-assets.mjs`, `python scripts/build-recortes.py`.

`scripts/build-sif.py` needs no service account, but does need an Earthdata Login in `~/.netrc` plus `earthaccess`, `netCDF4` and `rasterio` (a venv, since Debian/Ubuntu block `pip install` into the system Python). It writes into `data/sif-esdr/` (gitignored).

## Architecture

One app holding two things: the institutional marketing pages (`/`) and the Caatinga carbon maps-and-analysis module (`/mapa`).

### Three sibling root layouts, not one shared layout

`app/(marketing)/layout.tsx`, `app/(mapa)/layout.tsx` and `app/(auth)/layout.tsx` each own their `<html>`, `<body>` and global CSS. **There is no `app/layout.tsx`, and adding one would break the isolation.** `mapa.css` kills scrolling (`html, body { overflow: hidden }`) and swaps the typeface; applied to the landing page it would kill its scroll. Practical consequence: **every link crossing a route-group boundary uses `<a href>`, never `next/link`** — the crossing is a full page load.

### Authentication

Only the platform requires a Firebase session: `/mapa`, `/relatorio` and the admins' `/aprovacoes`. The marketing pages, the Territórios story (`/territorios`), `/login` and the access flow in `app/(auth)/` (`/cadastro`, `/cadastro/confirmacao`, `/aguardando-liberacao`, `/esqueci-senha`, `/redefinir-senha`) are public, and logging in lands on the map unless the `redirect` names a private route (`safeRedirect`, `lib/auth.ts`). The flow: the client authenticates against Firebase (`lib/firebase.ts`) → `POST /api/session` exchanges the idToken for a 24 h HttpOnly `session` cookie (`lib/auth.ts`, `lib/firebase-admin.ts`) → the private pages and the platform's API routes (`/api/gee/*`, `/api/mapa/relatorio/*`, `/api/mapa/emissoes/*`) verify that cookie before doing any work. Two sets of exceptions serve visitors without a session, so do not add the session check to them. For the public story, `/api/territorios/*` takes only the per-IP rate limit, and `/api/gee/tile` serves without a session exactly the requests the story map makes (`lib/territorios/storyTiles.ts`). For the access flow, `/api/signup/*` (except `/api/signup/approve` and `/api/signup/invite`, which check the session and the admin list) and `/api/password-reset/*` take the origin check and rate limits instead (`rejectUntrustedOrLimited`, `lib/access/http.ts`). When adding any other API route, call `getAuthenticatedRequest(req)` and return `unauthorizedResponse()` first. `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY` are server-only; never prefix them with `NEXT_PUBLIC_`.

**Access gate and signup** (`docs/signup.md`). With `PLATFORM_ACCESS_GUARD_ENABLED=true`, a session needs the `caativar` custom claim on the account (`lib/access/claims.ts`): `createSessionCookie` refuses to mint a cookie without it and `verifySessionCookie` drops a cookie that lacks it, so every layout and route inherits the gate. Every account signup creates carries a `caativar: { access: 'requested' }` marker until access is granted, and a marked account gets no session even with the switch off (beta and prod share the Firebase accounts, not the switch). `approveAccess` is the only writer of the claim; Firestore's `access-requests` collection is the audit record and never authorizes. The switch also opens signup (the signup routes answer 404 while it is off), and turning it on before `scripts/backfill-access-claims.mjs` locks every existing account out. Signup creates the account without a password; whoever reads the mailbox chooses it on the confirmation page. Admins (`ACCESS_ADMIN_EMAILS`) decide requests and invite partners at `/aprovacoes`; an invite skips the queue on confirmation (tier `invited`). Email goes through `lib/mailer.ts`, and nothing may log a confirmation or reset code.

### `config/mapa/layers.json` is the source of truth

The ~21 layers are declared in JSON, not in code. That file governs far more than the panel listing:

- **Security allowlist**: the `/api/gee/*` routes accept an asset config from the client, but `lib/mapa/geeAllowlist.ts` only admits `id::band` pairs present in `layers.json`. Without it the service account would become a proxy to any Earth Engine asset. Layers with `asset.bandPattern` get their year range expanded into the allowlist at load time — forgetting that yields a 403 when stepping through time.
- **Behavior branches by block**: `gee.temporal` makes a layer year-navigable; `gee.classify` applies Jenks classification; `gee.stocks` makes a click open the carbon stock report (`lib/mapa/stockReport.ts`) instead of the visible band's statistics. The routes branch on the presence of the block.
- **Physical scaling**: `multiplier`/`offset`/`validMin`/`validMax` are applied inside `lib/mapa/geeImage.ts` (`buildEeImage`). **Tile, stats, point value and time series must all go through `buildEeImage`** — any path that builds its own `ee.Image` returns raw units and diverges from the map.
- **Order and panel navigation**: layer order, click priority among overlapping vectors and the accordion groups are in `lib/mapa/CLAUDE.md`.

Sensitive configuration never travels from the client: the server resolves `clipId` → geometry in `lib/mapa/clipRegistry.ts` and `layerId` → `stocks` block in `lib/mapa/stocksRegistry.ts`, rejecting with 400 when the id does not match the asset sent.

### GEE routes

Error messages are deliberately generic — they must not leak the credentials path. Route anatomy, rate limiter and tile cache: `app/api/gee/CLAUDE.md`.

`@google/earthengine` is listed in `serverExternalPackages` in `next.config.ts` (CommonJS with Node-only deps; Turbopack cannot bundle it).

### Institutional copy in Contentful

The marketing pages, the landing banners and the Territórios story read their words from Contentful and fall back to the code field by field (`lib/content/CLAUDE.md`, `lib/territorios/CLAUDE.md`). To change a copy field, use the `contentful-field-change` skill: the entry wins over the code, so copy committed to `lib/content/` alone does not reach the page.

### Languages (Portuguese and English)

The site speaks Portuguese and, page by page, English. The visitor's choice is the `NEXT_LOCALE` cookie (`lib/locale.ts`), set by the header's PT/EN switch (`components/marketing/useSiteLocale.ts`); the URLs carry no locale. next-intl reads the cookie on the server (`i18n/request.ts`).

- **Contentful copy.** A translated copy type sets `localized: true` (`defineCopy`); its English lives in the space's `en-US` locale, which falls back to `pt-BR` field by field, so an untranslated field shows in Portuguese. Pages pass the locale to `loadSiteCopy` and `getComunicacaoContent`; Portuguese, the default locale, names none. Provisioning puts the whole content type, so a type marked localized in the space must be marked here too, or the next `--apply` drops its English.
- **Interface labels and alt texts** live in `messages/pt.json` and `messages/en.json`; `tests/i18n/messages.test.ts` keeps their keys and placeholders in step. Each root layout's `NextIntlClientProvider` sends the browser only the namespaces its client components read (`i18n/clientMessages.ts`): a new client component that calls `useTranslations` needs its namespace listed there.
- `<html lang>` stays `pt-BR`; the header, the footer and a translated page's `<main>` declare their own `lang` (`HTML_LANG`).
- Translated so far: the landing page, Comunicação (its publication pages included), the four Sobre pages and the Glossário. The glossary's terms carry both languages side by side (`lib/glossario/termos.ts`), and its scenes take the language in `opcoes.idioma` (`lib/cenas/REGRAS_CENAS.md`). The Territórios story and the platform are still Portuguese only. A server component reads the language with `getSiteLocale()` (`i18n/siteLocale.ts`).

## Supporting documentation

- `lib/cenas/REGRAS_CENAS.md` — rules for the Glossário animations (engine, scenes, visual conventions, sources). Read it before touching `lib/cenas/` or `components/glossario/`.
- `DOCUMENTACAO.md` — full technical inventory: layer table with asset/band/unit, GEE pipeline, data decisions and TODOs. Read it before touching layers.
- `README.md` — Firebase setup, Docker, CI/CD and the required GitHub Actions secrets.
- `docs/superpowers/specs/2026-11-03-accessibility-design.md` — the accessibility rules. Nothing a mouse user sees may change (decision 2); UI only the keyboard brings up may (2b); the rest is a known limitation (§8). The shared pieces are `announce()` (`lib/a11y/announce.ts`), `focusFirst()` (`lib/a11y/focus.ts`) and `HiddenDataTable` (`components/a11y/`); every PR runs `npm run a11y` and the `npm run a11y:screens` comparison.
- `REVISAO_TECNICA.md` — the security/bug/performance review already implemented. Paths quoted there predate the merge: read `lib/` as `lib/mapa/`, `config/` as `config/mapa/`, `components/` as `components/mapa/`.
