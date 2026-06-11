/**
 * One-off, idempotent seed of the old hackathon model suggestions into `labels`
 * with tagger = 'model'. Safe to re-run: inserts use ON CONFLICT DO NOTHING on the
 * (project_id, tag, tagger) primary key, so duplicates collapse and existing rows
 * are never mutated.
 *
 *   npm run seed
 *
 * Reads suggestions.json from the repo root. That file is grouped by tag:
 *   [{ "name": "Painterly", "projectIds": ["...", ...] }, ...]
 * We flatten it to one model row per (project_id, tag). Note the file may contain
 * tags outside our 8-tag vocabulary (e.g. "Particle & Flow Dynamics") and repeated
 * tag groups; both are preserved faithfully and deduped by primary key.
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { config } from "dotenv";
import ws from "ws";

// supabase-js eagerly constructs a realtime client that needs a WebSocket impl;
// Node < 22 has no global WebSocket. We never use realtime, but the constructor
// still runs, so provide one. (Browser build is unaffected.)
(globalThis as unknown as { WebSocket?: unknown }).WebSocket ??= ws;

config();

const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_ANON_KEY ?? process.env.VITE_SUPABASE_ANON_KEY;

if (!url || !key) {
  throw new Error(
    "Missing SUPABASE_URL / SUPABASE_ANON_KEY (or VITE_ equivalents). Set them in .env.",
  );
}

const supabase = createClient(url, key);

type Group = { name: string; projectIds: string[] };
type LabelRow = { project_id: string; tag: string; tagger: "model" };

const CHUNK = 500;

async function main() {
  const suggestionsPath = resolve(
    dirname(fileURLToPath(import.meta.url)),
    "../suggestions.json",
  );
  const groups = JSON.parse(readFileSync(suggestionsPath, "utf8")) as Group[];

  const seen = new Set<string>();
  const rows: LabelRow[] = [];
  for (const group of groups) {
    for (const projectId of group.projectIds) {
      const dedupeKey = `${projectId}\u0000${group.name}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      rows.push({ project_id: projectId, tag: group.name, tagger: "model" });
    }
  }

  console.log(
    `Seeding ${rows.length} model label rows (${groups.length} groups) into labels...`,
  );

  for (let i = 0; i < rows.length; i += CHUNK) {
    const chunk = rows.slice(i, i + CHUNK);
    const { error } = await supabase
      .from("labels")
      .upsert(chunk, { onConflict: "project_id,tag,tagger", ignoreDuplicates: true });
    if (error) throw error;
    process.stdout.write(`  upserted ${Math.min(i + CHUNK, rows.length)}/${rows.length}\r`);
  }

  const { count, error: countErr } = await supabase
    .from("labels")
    .select("*", { count: "exact", head: true })
    .eq("tagger", "model");
  if (countErr) throw countErr;
  console.log(`\nDone. labels rows with tagger='model': ${count}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
