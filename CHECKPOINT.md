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

**Needs confirmation before Phase 2**
- The real 8 tags (currently: painterly, minimal, geometric, abstract, landscape, figurative, textural, monochrome).
- `projects.json` and `suggestions.json` files.
