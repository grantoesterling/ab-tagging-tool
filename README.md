# Art Blocks tagging tool

Internal tool for applying 8 aesthetic tags to Art Blocks projects. Multiple people tag in parallel; export human labels as `{ tag: [projectId, ...] }`.

**For AI/code agents:** start with [`AGENTS.md`](./AGENTS.md) — architecture, file map, invariants, and pitfalls.

## Stack

- **Next.js 15** (App Router, client-only page)
- **Supabase** — `labels` + `reviews` tables only
- **Static** `projects.json` — queue + image URLs (no runtime Art Blocks API in the browser)

## Setup

1. **Clone and install**

   ```bash
   npm install
   cp .env.example .env
   ```

2. **Supabase**

   - Create a free-tier project.
   - Run [`schema.sql`](./schema.sql) in the SQL editor.
   - Copy Project URL + anon key into `.env`:

     ```
     NEXT_PUBLIC_SUPABASE_URL=...
     NEXT_PUBLIC_SUPABASE_ANON_KEY=...
     SUPABASE_URL=...          # same URL (for seed script)
     SUPABASE_ANON_KEY=...     # same anon key
     ```

3. **Seed model suggestions** (optional, one-off)

   ```bash
   npm run seed
   ```

   Reads [`suggestions.json`](./suggestions.json) → `labels` with `tagger='model'`. Idempotent.

4. **Dev**

   ```bash
   npm run dev
   ```

   Open http://localhost:3000, enter your name, start tagging.

## Rebaking the project queue

Projects are **not** loaded from the network at runtime. To refresh the list (e.g. after new Studio releases):

```bash
npm run fetch:projects
```

This queries the public Hasura endpoint once and writes [`src/data/projects.json`](./src/data/projects.json). Current filter: **AB500 flagship + Studio** (~623 projects). Edit `PROJECT_WHERE` in `scripts/fetch-projects.ts` to change scope.

Commit the updated JSON and redeploy.

## Views

| Tab | Purpose |
|-----|---------|
| **Queue** | One project at a time; keyboard-first (1–8, Enter, S, ←) |
| **Grid** | Thumbnail grid; multi-select; bulk-add to a tag |
| **Categories** | All human labels by tag (deduped across taggers) |

## Export (human labels only)

Run in Supabase SQL editor:

```sql
select json_object_agg(tag, ids) from (
  select tag, array_agg(distinct project_id) as ids
  from labels where tagger <> 'model'
  group by tag
) t;
```

Or call `fetchExport()` from `src/db.ts` (in-app export UI not wired yet).

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Next dev server |
| `npm run build` | Production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run fetch:projects` | Rebake `projects.json` from Hasura |
| `npm run seed` | Seed model suggestions into Supabase |

## Security

- Anon key is **intentionally** in the client bundle (throwaway tool, public project metadata, aesthetic tags only).
- RLS is off by design.
- **Never** put the Supabase service-role key in this repo or the Next.js app.

## Deploy

Deploy to **Vercel** as a standard Next.js app. Set the `NEXT_PUBLIC_*` env vars in the Vercel project settings.

## Change log

See [`CHECKPOINT.md`](./CHECKPOINT.md) for phased implementation notes and decisions.
