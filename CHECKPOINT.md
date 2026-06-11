# CHECKPOINT

Running log of what landed per phase, decisions made, and anything punted.

## Phase 1 — Scaffold (in progress)

**Landed**
- Vite + React + TypeScript SPA scaffold (hand-written config, no interactive scaffolder).
- `package.json` with `dev` / `build` / `preview` / `seed` / `typecheck` scripts.
- `@supabase/supabase-js` client in `src/supabase.ts`, env-wired via `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` (`.env.example` provided).
- `schema.sql` with the two tables (`labels`, `reviews`) + helper indexes + export query as a comment.
- `src/tags.ts` — the 8 tags as a fixed ordered list bound to keys 1–8 (PLACEHOLDERS pending real tags).
- `src/types.ts` — `Project`, `LabelRow`, `ReviewRow`, `Mode`.
- `src/projects.ts` — loads static `src/data/projects.json`, honors optional `order` field, stable otherwise.
- `src/data/projects.json` — single hardcoded sample project (8 placeholder images) for now.
- Review screen (`src/App.tsx`) renders the sample project's image grid + the 8-tag vertical list (display only).
- High-contrast dark, keyboard-first CSS (`src/styles.css`).

**Decisions**
- Hand-wrote scaffold instead of `npm create vite` to avoid interactive prompts and keep it lean.
- Projects are static JSON bundled in the app; only `labels` + `reviews` live in Supabase (per spec).
- RLS stays off; anon key is intentionally client-side (per spec security section).

**Punted**
- All interactivity (keyboard, multi-select, save/skip/back), Supabase reads/writes, resume — Phase 2/3.
- Real 8 tags and real `projects.json` / `suggestions.json` — awaiting from team.

## Phase 2 — Seed + real data + queue/resume (code complete, pending live Supabase)

**Decisions confirmed with team**
- Real 8 tags (key order 1–8): Botanical, Geometric, Painterly, Minimal, Landscape, Digital Remnants / Glitch, Figurative, Architectural.
- Queue = **all ACTIVE Art Blocks projects, all chains** (not just the suggestion subset). 6 images per project.

**Landed**
- `scripts/fetch-projects.ts` (`npm run fetch:projects`) — one-off build-time fetch from the public, read-only Hasura endpoint (`https://data.artblocks.io/v1/graphql`). Bakes `src/data/projects.json`. App never fetches projects at runtime.
- Baked `src/data/projects.json`: **1246 active projects** (925 Ethereum, 316 Arbitrum, 5 Base). Image URLs constructed deterministically (`media-proxy.artblocks.io/{chain}/{contract}/{tokenNumber}.png`), sampling 6 invocations evenly across each edition. Verified URLs resolve to images on all 3 chains.
- `scripts/seed.ts` (`npm run seed`) — idempotent upsert of `suggestions.json` model tags into `labels` (tagger='model'), ON CONFLICT DO NOTHING. Adapts to the grouped file shape `{name, projectIds[]}`.
- `src/db.ts` — paginated reads (gets past Supabase's 1000-row cap): `fetchReviewedIds`, `fetchModelLabels`, `fetchHumanLabels`, plus `commitReview` (diff-based save) and `fetchExport` ready for later phases.
- `src/Landing.tsx` — "Who's tagging?" name entry + mode toggle (default suggestions).
- `src/App.tsx` — state machine: on start, load this tagger's reviews + model labels, resume to first unreviewed project, show `reviewed / total` progress.
- `src/Review.tsx` — Phase 2 read-only queue view (image grid + progress + prev/next + model-tag readout) to verify resume. Tagging UI is Phase 3.

**Decisions**
- `suggestions.json` arrived grouped by tag (not the flat `{projectId, tag}` shape in the spec); seed flattens + dedups.
- Suggestions contain a 9th out-of-vocab group ("Particle & Flow Dynamics") and two "Painterly" groups → seeded faithfully, deduped by PK; out-of-vocab tags are inert in the UI and never reach the human-only export. Some model rows may reference projects no longer active (not in the queue) — harmless.
- Queue order = `id asc` (deterministic, shared across taggers).
- Tagger name + mode persisted to `localStorage` for convenience only (prefill) — NOT as the source of truth for tagging data, which lives solely in Supabase.

**Punted**
- Tagging multi-select + keyboard + save/skip/back + suggestions pre-select — Phase 3.
- Blind mode reveal/agreement — Phase 4.
- Export button + README — Phase 5.

**Phase 2 verified live**
- Supabase project created, `schema.sql` applied, `.env` filled in.
- `npm run seed` loaded **231** model rows into `labels` (idempotent).
- DB read/write path probed with the anon key (RLS off): read model labels, read per-tagger reviews, upsert + delete a review — all succeed.

## Stack change — Vite → Next.js (per team request)

The team needs the app on Next.js (overrides the original "no Next.js / static SPA" line). Migrated while preserving every other constraint.

**Landed**
- Next.js 15 App Router under `src/app/` (`layout.tsx`, `page.tsx`, `globals.css`). `next.config.mjs` (eslint ignored during builds, unoptimized images).
- App is **client-only**: `src/App.tsx` is a `"use client"` component, renders only after mount (no SSR of localStorage/Supabase). Still no API routes / server functions — client ↔ Supabase only.
- Env wiring switched to `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` (browser); seed still uses `SUPABASE_URL` / `SUPABASE_ANON_KEY`.
- `scripts/seed.ts` polyfills `ws` so supabase-js's realtime constructor works under Node < 22.
- Removed `vite.config.ts`, `index.html`, `src/main.tsx`, `src/vite-env.d.ts`. Scripts (`fetch:projects`, `seed`) unchanged.
- `next build` + `tsc --noEmit` (app + scripts) pass.

**Decisions**
- Deploy target is now Next.js on Vercel (native) rather than a static SPA. README (Phase 5) will reflect this.
- Kept it a single client-rendered page to stay as close to the original SPA behavior as possible.
- `package.json` keeps `"type": "module"` (Next supports it); required so the tsx scripts can use `import.meta` + top-level await.

## Phase 3 — Tagging loop (suggestions-shown mode)

**Landed**
- `src/Review.tsx` — full interactive screen: 6-image grid + 8-tag multi-select list (keys 1–8 shown), model badge on suggested tags, Save / Back / Skip buttons with key hints.
- `src/App.tsx` — interaction logic:
  - Per-project selection init: a previously committed set wins (revisiting, incl. zero-tag); else suggestions mode pre-selects model∩vocab; blind selects nothing.
  - `Enter` = diff-based save (insert added, delete removed human rows) + upsert review + advance. **Optimistic** local update + advance for throughput; failures surface a toast.
  - `S` = skip = commit review with no label change (zero-tag commit is a first-class, distinguishable state).
  - `←` = previous project (discards unsaved toggles, as intended).
  - Keys 1–8 toggle; ignores typing in inputs; progress = `reviewed / total`; "already reviewed" pill when revisiting.
- Done screen when the queue is exhausted.

**Verified** (temporary `scripts/_smoke.ts`, since removed) against live Supabase:
- save → edit (delete one) → skip (zero-tag) → model rows untouched (231) → export human-only excludes zero-tag + model → cleanup. All PASS.

**Punted**
- Blind-mode reveal + agree/disagree flag — Phase 4.
- Export button (logic exists in `db.fetchExport`) + README — Phase 5.

## Queue tweak (2026-06-11)

- **Images:** 6 → **4** per project (evenly sampled across edition); grid is 2×2.
- **Queue:** was all active (1246) → **AB500 flagship + Studio only (623)**.
  - Hasura filter: `vertical_name = "studio"` OR (`tag_name = "ab500"` AND `is_artblocks = true`).
  - Excludes Art Blocks Engine partner projects (~600+ dropped). 16 edge-case AB500-tagged Engine projects also excluded.
  - Re-bake: `npm run fetch:projects`.

## Phase 4+ — Grid, Categories, Next Image (2026-06)

**Landed**
- Three views via `AppShell`: Queue (one-by-one), Grid (bulk tag), Categories (human label browser).
- `src/GridView.tsx`, `src/CategoriesView.tsx`, `src/views.ts`, `bulkAddTag` / `fetchCategories` in `src/db.ts`.
- `src/media.ts` — shared deterministic image URL construction (runtime + fetch script).
- `src/components/ProjectImage.tsx` — `next/image` wrapper; `remotePatterns` in `next.config.mjs`.
- `src/resolveProject.ts` — show labeled projects even if outside current queue (post-rebake orphans).
- Blind mode removed from UI (never implemented).

**Punted**
- In-app Export button (`fetchExport` exists in `src/db.ts`).

## Documentation (2026-06)

- **`AGENTS.md`** — primary guide for code agents: architecture, file map, invariants, pitfalls, common tasks.
- **`README.md`** — setup, scripts, deploy, export SQL for humans.
- Pointer comments in `App.tsx`, `db.ts`, `views.ts`, `layout.tsx`, `schema.sql`.
