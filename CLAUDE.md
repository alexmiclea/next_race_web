# CLAUDE.md

@AGENTS.md

Guidance for Claude when working in this repository. Keep this file short and current — update it whenever a decision is made.

## Project

**Racely** (slogan: "Find your next race.") — a website listing local endurance races in Romania: running, swimming, cycling, triathlon, and possibly other sports later.

The goal is to help athletes find upcoming races near them: what, where, when, distance, and how to sign up.

### Status

Draft site: race list with filters (`/`), race detail (`/concurs/[slug]`, e.g. `/concurs/bucharest-marathon-2026`; old `/concurs/<uuid>` links redirect), map (`/harta`, Leaflet + OpenStreetMap tiles), favourites (`/favorite`), about page (`/despre`), cookie page (`/cookies`) and admin (`/admin`). Data (Nov 2026): ~65 events, all in the 2027 season, ~60 of them approved; mostly running (~50), only a handful each of cycling, triathlon and swimming. Scraped (`source = 'vladcarbune.ro'`), added by hand (`'manual'`) or imported from the Oct 2026 research list (`'research'`, `research/race-urls-*.csv`, local only). A few still lack a description or have distances `?`. Each sport has its own colour (running red, swimming light blue, cycling green, triathlon purple; tokens in `globals.css`, logic in `src/lib/sports.ts`). Live at https://www.racely.ro (`racely.ro` and https://next-race-web.vercel.app also work; Vercel deploys `main` automatically; other branches get preview URLs). Not built yet: scheduled scraping, organizer accounts, English.

### Layout

- `src/app/` — Next.js 16 App Router pages (`params` / `searchParams` / `cookies()` are async)
- `src/lib/events.ts` — all event queries; `src/lib/filters.ts` — filters parsed from the URL (sport, county, distance bucket, from/to)
- `src/components/` — `FilterForm` (GET form that applies itself via `AutoApplyForm`; works without JS), filter dropdowns all built on `Dropdown` (`SelectDropdown` single choice, `CountySelect` multi-select — no native `<select>`), `EventCard`, `SportTag`/`SportIcon`, `RaceMap` (client-only Leaflet), header/footer
- `src/lib/supabase/server.ts` — Supabase client for server code (publishable key; RLS controls access)
- `src/i18n/request.ts` + `messages/ro.json` — next-intl, Romanian only, no locale prefix in URLs yet
- `supabase/migrations/` — SQL migrations, applied in order (for now: pasted into the Supabase SQL editor)
- `scraper/` — standalone scraper package (excluded from the website's TypeScript and ESLint)

### Data model

- `events` — one event (name, `slug` (set once by a DB trigger, never changes), dates, city, county, `latitude`/`longitude`, links, `description` (+ `description_evidence` quotes, `description_source_url`), review `status`, `source` / `source_url` / `external_key`). Public readers only see `approved` events (RLS).
- `races` — one per distance/category of an event (`label`, `distance_km`, `sport_slug`).
- `sports`, `counties` — reference data. Sport names live in the `sports` table, not in translation files.

## Decisions

Record decisions here so they aren't re-discussed in later sessions.

- Name: **Racely** (formerly "Next Race", dropped because nextrace.io is an existing race finder with the same name; briefly "Bibday" before the owner settled on Racely). Name and slogan live in `src/lib/site.ts` (`SITE_NAME`, `SLOGAN`). The slogan "Find your next race." stays in English in every site language (owner's choice) and is rendered with `lang="en"` (`Slogan` component). Domain: `racely.ro`, registered 2026-10-09 at Host-Age.ro (`racely.com` and `racely.io` are taken, `racely.eu` was free). DNS is Host-Age's free DNS (nameservers `ns22`/`ns23.host-age.com`), not Vercel DNS, so the domain stays independent of the host: `A @ → 216.198.79.1` and `CNAME www → <id>.vercel-dns-017.com` (values from Vercel → Settings → Domains). `www.racely.ro` is the main address; `racely.ro` redirects to it. Contact address `contact@racely.ro` (`CONTACT_EMAIL` in `src/lib/site.ts`), forwarded to the owner's Gmail; shown in the Contact section of `/despre`, which the footer's "Contact" link points to. New .ro domains must pass RoTLD's identity check (ID upload at rotld.ro) within 30 days or get suspended. The local folder and GitHub repo keep their old names.
- Scope: Romania only, for now.
- Sports: running, swimming, cycling, triathlon (more may be added — keep the sport list data-driven, not hard-coded across pages).
- Tech stack: Next.js + Supabase (Postgres database, auth, admin table view). Chosen because the site will need dynamic data beyond a static list. Rich filtering is a key feature.
- Race data is stored in Supabase.
- Hosting: Vercel (free Hobby tier to start; it is non-commercial only, so move to Pro or another host if the site starts making money). Keep the app portable so it can move to a self-hosted server later.
  - Donations are allowed on Hobby (Vercel's fair use guidelines say so explicitly): a "Buy Me a Coffee" link (`DONATE_URL` in `src/lib/site.ts`) in the footer and on `/despre`. Keep it a pure donation — no memberships, shop, perks or featured listings for donors; ads, affiliate links or paid listings would make the site commercial.
- Language: Romanian at launch, i18n-ready for English later. All UI text goes in translation files — never hard-code user-facing strings in components. Race content (names, descriptions from organizers) stays in its original language.

- Race data sourcing (business plan: become the platform organizers submit to; until then, fill the database by scraping):
  - Scraped races and, later, organizer submissions go into one review queue (`pending` / `approved` / `rejected`). Only approved races are public. The owner manually reviews every entry.
  - Scrape facts only (name, date, location, distances, registration link). Don't copy descriptions or photos verbatim. Respect `robots.txt` and terms of use. Prefer organizers' own sites over other race-listing sites (EU database right; future competitors).
  - Descriptions: never copied. Claude writes them in a Claude Code session (see **Writing race descriptions** below) using only facts stated on the organizer's page; code rejects any description whose evidence quotes aren't on the page, or that mentions a year or price. The site labels it as an automatic summary (the source page is stored in `description_source_url`, not shown publicly). Facebook pages and JavaScript-only sites are skipped (no readable text); for those, set `events.description_source_url` to another real page about the race (organizer subpage, listing such as biklo.ro / sportic.ro, or a news article) and the description is written from that page instead.
  - Always store the source URL for each race (used for de-duplication and shown in the admin). Neither it nor the description's source page is shown anywhere on the site, admin included, and no page mentions other listing sites (owner's choice, Oct 2026). The website doesn't even query these columns, and visitors' database role can't read them (migration `20261022000000_hide_event_sources.sql`, column-level grants); a new public column must be added to that grant.
  - Detect duplicates (similar name + same date + city) across sources and runs; update or flag instead of creating duplicates.
  - The scraper runs on a schedule via GitHub Actions (not Vercel Cron), one source at a time.
  - Build order: listing + filters with hand-entered seed data → review queue + admin screen → scraper → organizer accounts and submissions.

- No paid services beyond the owner's Claude subscription. In particular, never call the Anthropic API (it is billed separately): any AI work happens inside a Claude Code session, with scripts only preparing input and checking/saving output. Flag any cost before building something that would incur it.

- Colours: "Ink & volt" (Dec 2026), replacing the clay orange, which looked too much like Claude's own colour. Volt `#c6f432` (`--brand`: logo highlight on "ly", tab and home-screen icons) with ink `#14171c`. In the light theme buttons are ink with volt text and links are ink; in the dark theme both are volt. Running is red, past races grey. Keep orange and clay tones out of the brand.
- No mobile app for now. The website must be fully responsive (mobile-first) instead.
- Cookies: only functional cookies the visitor asks for (`theme`, `favorites`, `cookie_notice`), listed on `/cookies`. So the banner (`CookieNotice`) is informational, not a consent form. Adding ads, cookie-based analytics or any tracking across sites requires turning it into a real accept/reject consent banner first, and updating `/cookies`.
- Analytics: Umami Cloud (free Hobby plan; cookieless, no visitor profiles), chosen Dec 2026 over Firebase / Google Analytics 4, which sets cookies (so it would need the consent banner and would miss visitors who decline) and sends data to Google; Firebase only adds value for mobile apps. The tracker (`src/lib/analytics.ts`, loaded in the root layout) only loads when the `UMAMI_SCRIPT_URL` and `UMAMI_WEBSITE_ID` env vars are set (Vercel → Production), only sends from `www.racely.ro` (`data-domains`) and is not loaded for a signed-in admin. Clicks on a race page's registration and organizer-website buttons are counted as events (`registration-click`, `website-click`, with the race slug). The "Statistici de vizitare" section of `/cookies` describes exactly what is collected: update it when tracking changes.
- Favourites: no accounts — event ids in the `favorites` cookie (max 100, `src/lib/favorites.ts`), read on the server to fill the stars and the `/favorite` page ("Urmează" and "Trecute" sections). The header count shows upcoming favourites only.
- Past races: no separate section. Lists start today by default; picking an earlier "De la" date shows past races too (`listStart` in `src/lib/filters.ts`). Past races get an "A avut loc" tag and a faded card; their page shows a notice and hides the registration button. The map always shows upcoming races only.
- Map zoom: Ctrl/⌘ + mouse wheel (or a trackpad pinch) zooms the map; a plain wheel keeps scrolling the page and shows a hint (`src/lib/map-zoom.ts`), so the map never traps someone scrolling past it. Touch screens pinch and drag as usual.
- Admin: `/admin` (review queue: pending / published / hidden; approve, reject, edit an event and its distances). Login with email + password at `/admin/login` (Supabase Auth, sign-ups turned off; the only account is the owner's, created with the secret key); the owner sets the password with `npm run admin:password` in `scraper/` (hidden input, never in chat or files). The emailed magic link stays as a fallback for a forgotten password; it needs `https://www.racely.ro/**` in Supabase → Authentication → Redirect URLs. The `admins` table + `is_admin()` and row-level-security policies (migration `20261008000000_admins.sql`) are the real protection; pages also check (`src/lib/admin/session.ts`). Signed-in admins can read unapproved events, so every public query filters `status = 'approved'` explicitly. `src/proxy.ts` refreshes the login session, only for requests that carry a login cookie. Add a race by hand at `/admin/concurs/nou`; saving looks up map coordinates when the place changes. Signed-in admin sees an admin bar (Editează / Ascunde) on public race pages and an "Admin" link in the header. Preview: the admin can open any unpublished race at its normal address (queue link "Previzualizare"); the page shows a "Nepublicat" notice with Publică / Respinge, hides favourites and the map link, and is `noindex`. Visitors still get 404 (`getEvent(..., { includeUnapproved })` is only used for a signed-in admin, and RLS hides unapproved rows anyway).
- SEO: `SITE_URL` (`https://www.racely.ro`, `src/lib/site.ts`) is the `metadataBase`. Each indexed page sets its own canonical (`alternates.canonical`) — never in the root layout, which every page would inherit; filtered lists point to `/` or `/harta`. `/sitemap.xml` (main pages + every approved event, past ones too) and `/robots.txt` (blocks `/admin`, `/auth`) come from `src/lib/seo.ts`. Race pages carry schema.org `SportsEvent` JSON-LD (only facts shown on the page, never the source), the home page `WebSite`. `/favorite` and unpublished previews are `noindex`. A new public page goes in `INDEXED_PAGES` and gets a canonical. Link previews (WhatsApp, Facebook…): the root layout sets the Open Graph fields (`BASE_OPEN_GRAPH`, `src/lib/share-image.ts`); a page that sets `openGraph` itself must spread them (metadata merges shallowly). The image is `src/app/opengraph-image.tsx` (logo + slogan), except race pages, which point to their own `/concurs/<slug>/imagine.png` (a route handler, not an `opengraph-image` file, because those build their metadata without a request, so no database). Drawn by next/og with Geist TTFs from `assets/fonts/` (OFL); only approved races get one, everything else answers 404. Google Search Console: Domain property `racely.ro` (owner's Google account), verified by a `google-site-verification` TXT record at Host-Age — never remove it, or verification is lost. Bing Webmaster Tools was set up by importing from Search Console (Dec 2026).
- Supabase project: `ckzhgqaalsgwiomlbbdf` (EU). Env vars in `.env.local` (see `.env.example`). The secret key is server-only and must never be committed or pasted into chat.
- The scraper is generic and reusable: websites are config entries in `scraper/src/sources.ts` (URL, sport, parser); parsers in `scraper/src/parsers/` handle page layouts, not specific sites. Don't write site-specific scraper code.
- Scrape sources (add each new one here once checked):
  - https://vladcarbune.ro/calendar-evenimente-alergare-{year}/ (running)

## Open questions

Resolve these before building much; move each to **Decisions** once settled.

- More scrape sources, especially for swimming, cycling and triathlon

## To do

- Owner's note (Dec 2026): "Fix: Verifică mereu pe site-ul organizatorului". Probably the footer disclaimer (`Footer.disclaimer` in `messages/ro.json`, which says "Verifică mereu site-ul organizatorului."); ask the owner which text they mean before changing it.

## Domain notes

- A race has at least: name, sport, date, location (city/county), distances, organizer, registration link.
- One event can include several distances or categories (e.g. 5K / 10K / half marathon, sprint / olympic triathlon).
- Dates and times are in Romanian time (Europe/Bucharest).

## Conventions

- Keep the site fast, mobile-first, and accessible.
- Make small, focused changes; one feature per branch / pull request.
- Write unit tests with every change (Vitest + React Testing Library for the website, `node:test` for the scraper). Tests live next to the code as `*.test.ts(x)`. Async Server Components can't be unit-tested; keep their logic in plain functions in `src/lib/` and test those.
- Run `npm test`, `npm run typecheck` and `npm run lint` before committing.
- Don't commit secrets or API keys.
- No Vercel-specific services (Vercel Postgres/KV/Blob, Edge Config, Vercel Analytics, Vercel Cron, etc.) — keep the app portable. Use Supabase or portable alternatives instead.

## Cloud sessions (phone, claude.ai/code)

The owner sometimes works from a cloud session (Claude app → Code, or claude.ai/code) instead of their PC.

- A cloud session starts from `main` on GitHub. Local-only files aren't there: `.env.local`, `scraper/.env`, `scraper/output/`, `research/race-urls-*.csv`, and anything not pushed yet. Neither is Claude's local memory, so record decisions in this file.
- The dev server needs `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to load races; both are safe to set in the cloud environment's settings. Tests, typecheck and lint work without them.
- Never put `SUPABASE_SECRET_KEY` in a cloud environment. Everything that needs it stays on the PC: the scraper's database writes, `geocode`, `describe:prepare` / `describe:apply` (race descriptions) and `admin:password`.
- Work on a branch and open a pull request; Vercel builds a preview URL for it, which the owner can check on the phone. Merging into `main` deploys to www.racely.ro, so merge only when the owner asks.

## Commands

Website (repo root; needs `.env.local`):

- `npm install` — install dependencies
- `npm run dev` — dev server at http://localhost:3000
- `npm run build` — production build
- `npm run lint` — ESLint
- `npm run typecheck` — generate route types, then TypeScript check
- `npm test` — unit tests (Vitest); `npm run test:watch` re-runs on save

Scraper (`scraper/`, standalone Node ≥ 23.6 package, TypeScript run directly by Node — no build step):

- `npm install` — install dependencies
- `npm run scrape` — scrape all sources into `scraper/output/<hostname>.json` and `.csv` (git-ignored), and into Supabase as `pending` events when `scraper/.env` has `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (see `scraper/.env.example`). Re-runs refresh events that are still pending; approved/rejected events are never changed.
- `npm run geocode` — fill in map coordinates (OpenStreetMap Nominatim, max 1 request/second) for events with a city but no coordinates; also runs automatically after `npm run scrape`
- `npm run describe:prepare` — download organizer pages for races without a description into `scraper/output/descriptions/` (`-- --force`: all races)
- `npm run admin:password` — set the admin's login password (asks for it hidden in the terminal)
- `npm run describe:apply` — check the drafts in `scraper/output/descriptions/drafts.json` against those pages and save the ones that pass
- `npm test` — parser tests
- `npm run typecheck` — TypeScript check

To add a website, add an entry to `scraper/src/sources.ts`; add a parser only if its layout is new. Review happens in the Supabase table editor: set `events.status` to `approved` or `rejected`; parser warnings are in `review_note`. Events whose distances weren't found get one race labelled `?`.

### Writing race descriptions

When asked to write descriptions: run `npm run describe:prepare`, read `scraper/output/descriptions/todo.json` and each page in `pages/`, write `drafts.json`, then run `npm run describe:apply` and fix or drop anything it rejects. Pages come from `description_source_url` when set, otherwise `website_url`. Events still without a readable page (Oct 2026): Facebook-only or JavaScript-only sites such as Dac Warrior, Ultrabug, Maratonul Nordului, Mediaș Summer Trails, the Ultra Zărand races and several Arad/Cluj winter trails.

`drafts.json` is a list of `{ "id", "description", "evidence": [...], "note" }`, one per race in `todo.json`. Rules for each description:

- 2-3 sentences in plain, neutral Romanian, in your own words — never copy sentences from the page, no marketing superlatives.
- Only facts written on the page: type of course (road, trail, mountain), landscape or places on the route, start location, elevation gain, what makes it distinctive, organizer. Nothing from general knowledge, no inference, no guessing.
- No dates, years, prices, fees, deadlines or prize money (they change between editions), and don't list distances (the site shows them).
- `evidence`: for every fact, a short quote (a few words to one sentence) copied exactly from the page text.
- If the page is about another event, is mostly unrelated (cookie notice, login, generic homepage), or has fewer than two concrete facts about the race: `"description": null`, empty `evidence`, and the reason in `note`.
