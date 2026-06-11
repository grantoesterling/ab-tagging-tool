# Agent guide — Art Blocks tagging tool

Internal, throwaway web app for manually tagging ~623 Art Blocks projects with 8 aesthetic labels. Multiple taggers work in parallel; the deliverable is a JSON map `{ tag: [projectId, ...] }` of **human** labels only.

**Read this file first.** `README.md` covers setup/deploy for humans. `CHECKPOINT.md` is a phase-by-phase change log.

---

## Quick commands

```bash
npm install
cp .env.example .env          # fill Supabase URL + anon key
# Run schema.sql in Supabase SQL editor once

npm run dev                   # http://localhost:3000
npm run typecheck
npm run build

npm run fetch:projects        # rebake src/data/projects.json from Hasura (build-time only)
npm run seed                  # idempotent: load suggestions.json → labels (tagger=model)
```

---

## Architecture (mental model)

```
┌─────────────────────────────────────────────────────────────┐
│  Next.js App Router (client-only UI)                        │
│  src/app/page.tsx → src/App.tsx                             │
│    Landing → AppShell + (Queue | Grid | Categories)         │
└──────────────────────────┬──────────────────────────────────┘
                           │ @supabase/supabase-js (anon key)
                           ▼
┌─────────────────────────────────────────────────────────────┐
│  Supabase (2 tables): labels, reviews                       │
└─────────────────────────────────────────────────────────────┘

Static (bundled, never fetched at runtime in the browser):
  src/data/projects.json   ← npm run fetch:projects
  suggestions.json         ← npm run seed (model rows only)
```

**Hard constraints (do not violate):**

| Rule | Why |
|------|-----|
| No API routes / server actions for tagging | Spec: client ↔ Supabase only |
| No runtime Hasura/Art Blocks calls in the app | Projects + image URLs are baked static |
| Never mutate `tagger='model'` rows | Model vs human diff depends on separation |
| `reviews` = committed (incl. zero-tag skip); ≠ having labels | Resume uses `reviews`, not `labels` |
| `localStorage` only prefills tagger name | Source of truth is Supabase |
| RLS off; anon key in client is intentional | Throwaway tool, public project metadata |

---

## File map — where to change what

| Goal | Primary files |
|------|----------------|
| Add/change UI view | `src/views.ts`, `src/AppShell.tsx`, new `src/*View.tsx`, wire in `src/App.tsx` |
| One-by-one tagging UX | `src/Review.tsx`, keyboard handler in `src/App.tsx` |
| Bulk grid tagging | `src/GridView.tsx`, `bulkAddTag` in `src/db.ts` |
| Browse labels by category | `src/CategoriesView.tsx`, `fetchCategories` in `src/db.ts` |
| Change the 8 tags | `src/tags.ts` (order = keys 1–8) |
| Supabase reads/writes | `src/db.ts` |
| Supabase client / env | `src/supabase.ts`, `.env.example` |
| Project queue + lookup | `src/projects.ts`, `src/data/projects.json` |
| Image URL construction | `src/media.ts` (shared with `scripts/fetch-projects.ts`) |
| Display project by id (incl. outside queue) | `src/resolveProject.ts` |
| Next `<Image>` wrapper | `src/components/ProjectImage.tsx`, `next.config.mjs` `images.remotePatterns` |
| DB schema | `schema.sql` |
| Rebake project list / queue filter | `scripts/fetch-projects.ts` → `PROJECT_WHERE` |
| Seed model suggestions | `scripts/seed.ts`, `suggestions.json` |
| Global styles | `src/app/globals.css` |
| Export JSON (logic exists, no UI yet) | `fetchExport()` in `src/db.ts` |

---

## Data model

### Supabase (`schema.sql`)

```sql
labels (project_id, tag, tagger)  -- PK(project_id, tag, tagger)
reviews (project_id, tagger)      -- PK(project_id, tagger); commit even with 0 tags
```

- `tagger` = person's name string, or `'model'` for seeded hackathon suggestions.
- Human export (union across all taggers, deduped per tag):

```sql
select json_object_agg(tag, ids) from (
  select tag, array_agg(distinct project_id) as ids
  from labels where tagger <> 'model'
  group by tag
) t;
```

### Static projects (`src/data/projects.json`)

```ts
{ id, name, artist, sampleImageUrls: string[]; order?: number }
```

Queue = file order, unless `order` field set. Current filter (in fetch script): **AB500 flagship + Studio**, ~623 projects.

### Tags (`src/tags.ts`)

Exact strings stored in DB (case-sensitive): Botanical, Geometric, Painterly, Minimal, Landscape, Digital Remnants / Glitch, Figurative, Architectural.

---

## Images — never query Hasura at runtime

URLs are **deterministic** (see `src/media.ts`):

```
https://media-proxy.artblocks.io/{chainId}/{contract}/{tokenNumber}.png
tokenNumber = projectNumber * 1_000_000 + invocation
```

- `npm run fetch:projects` pulls metadata from `https://data.artblocks.io/v1/graphql` once and bakes 4 sample URLs per project.
- UI uses `next/image` via `ProjectImage` — remote hosts configured in `next.config.mjs`.
- Do **not** add runtime image fetching from Art Blocks.

---

## App state (`src/App.tsx`)

Central state machine after landing:

| State | Purpose |
|-------|---------|
| `tagger` | Session identity (Supabase `tagger` column) |
| `view` | `"queue"` \| `"grid"` \| `"categories"` |
| `reviewed` | Set of project_ids with a `reviews` row for this tagger |
| `humanLabels` | Map project_id → Set of tags for **this tagger** |
| `modelLabels` | Map project_id → Set of model tags (read-only, for pre-select) |
| `categories` | Map tag → Set of project_ids (all humans, for Categories view) |
| `index` / `selected` | Queue position + current tag multi-select |

**Save path:** `commitReview(tagger, projectId, selected, existing)` diffs labels, upserts review. Optimistic advance in queue view.

**Bulk path:** `bulkAddTag(tagger, projectIds, tag)` merges one tag, upserts reviews — does not remove other tags.

---

## Views

1. **Queue** — one project, 4-up sample grid, 8 tags, keyboard 1–8 / Enter / S / ←.
2. **Grid** — scrollable thumbnails; multi-select; bottom bar adds tag to selection (merge).
3. **Categories** — sidebar tag counts (human union); grid of projects per tag via `resolveProject()`.

---

## Common agent tasks

### Change which projects are in the queue

Edit `PROJECT_WHERE` in `scripts/fetch-projects.ts`, run `npm run fetch:projects`, commit the new `projects.json`. Rebuild/redeploy.

### Add an Export button

Call `fetchExport()` from `src/db.ts`, trigger download as JSON blob. No new backend.

### Add a 9th tag

Update `src/tags.ts`, ensure UI lists update automatically. Existing DB rows with other tag strings remain inert in UI/export unless added to `TAGS`.

### Fix “labeled project not in categories/grid”

Labels may reference project IDs from an **older queue** (before rebake). `resolveProject()` shows them in Categories with `outsideQueue: true`. Re-tagging in the current queue is the fix for queue-only workflows.

---

## Pitfalls (learned in production)

1. **Supabase 1000-row default limit** — all list queries paginate in `fetchAll()` (`src/db.ts`).
2. **React `<img loading="lazy">` in big grids** — images may never load; use `ProjectImage` / `next/image`.
3. **Don't wrap thumbnails in `<button>`** — use `div role="button"` (see `GridView`).
4. **Remount on project change** — use `key={project.id}` on review/grid cells so images swap.
5. **`scripts/seed.ts` on Node < 22** — needs `ws` polyfill for supabase-js realtime constructor.
6. **`package.json` `"type": "module"`** — required for tsx scripts using `import.meta`.
7. **Queue rebake invalidates progress visually** — old `reviews`/`labels` still valid in DB; IDs may not appear in new `projects.json`.

---

## Verification

```bash
npm run typecheck && npm run build
```

Manual: two tagger names in incognito → independent resume; grid bulk-add → appears in Categories after Refresh; model rows unchanged after human saves.

---

## Deploy

Vercel + Next.js. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in project env. No service-role key in the client bundle.

---

## Still punted / easy wins

- [ ] In-app Export button (`fetchExport` ready)
- [ ] Blind mode (removed from UI; was spec Phase 4)
- [ ] Shift-click range select in Grid

When you land meaningful changes, append a short note to `CHECKPOINT.md`.
