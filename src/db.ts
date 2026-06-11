/**
 * All Supabase access for the browser. Paginates past the 1000-row default limit.
 * Never mutate tagger='model' rows. See AGENTS.md — "Data model".
 */
import { supabase } from "./supabase";
import type { LabelRow } from "./types";

const PAGE = 1000;

// The supabase query-builder generics are noisy; a local alias keeps call sites honest
// while letting us add filters dynamically. This is a throwaway internal tool.
type QueryBuilder = {
  range: (from: number, to: number) => Promise<{ data: unknown[] | null; error: unknown }>;
  eq: (column: string, value: string) => QueryBuilder;
  neq: (column: string, value: string) => QueryBuilder;
};

// Supabase caps a select at 1000 rows by default; page through everything.
async function fetchAll<T>(
  table: string,
  columns: string,
  apply: (q: QueryBuilder) => QueryBuilder,
): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const base = supabase.from(table).select(columns) as unknown as QueryBuilder;
    const { data, error } = await apply(base).range(from, from + PAGE - 1);
    if (error) throw error;
    const rows = (data ?? []) as unknown as T[];
    out.push(...rows);
    if (rows.length < PAGE) break;
  }
  return out;
}

/** Set of project_ids this tagger has committed (reviewed), regardless of label count. */
export async function fetchReviewedIds(tagger: string): Promise<Set<string>> {
  const rows = await fetchAll<{ project_id: string }>("reviews", "project_id", (q) =>
    q.eq("tagger", tagger),
  );
  return new Set(rows.map((r) => r.project_id));
}

function toTagMap(rows: LabelRow[]): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  for (const row of rows) {
    let set = map.get(row.project_id);
    if (!set) {
      set = new Set();
      map.set(row.project_id, set);
    }
    set.add(row.tag);
  }
  return map;
}

/** project_id -> set of model-suggested tags. */
export async function fetchModelLabels(): Promise<Map<string, Set<string>>> {
  const rows = await fetchAll<LabelRow>("labels", "project_id,tag,tagger", (q) =>
    q.eq("tagger", "model"),
  );
  return toTagMap(rows);
}

/** project_id -> set of tags this human has already saved (for diffing on save). */
export async function fetchHumanLabels(tagger: string): Promise<Map<string, Set<string>>> {
  const rows = await fetchAll<LabelRow>("labels", "project_id,tag,tagger", (q) =>
    q.eq("tagger", tagger),
  );
  return toTagMap(rows);
}

/**
 * Commit a review: diff the chosen tags against what this human previously saved,
 * apply only the delta to `labels`, then upsert the `reviews` row. Model rows
 * (tagger='model') are never touched. Returns the new saved set for this project.
 */
export async function commitReview(
  tagger: string,
  projectId: string,
  selected: Set<string>,
  existing: Set<string>,
): Promise<void> {
  const toInsert: LabelRow[] = [];
  for (const tag of selected) {
    if (!existing.has(tag)) toInsert.push({ project_id: projectId, tag, tagger });
  }
  const toDelete: string[] = [];
  for (const tag of existing) {
    if (!selected.has(tag)) toDelete.push(tag);
  }

  if (toDelete.length > 0) {
    const { error } = await supabase
      .from("labels")
      .delete()
      .eq("tagger", tagger)
      .eq("project_id", projectId)
      .in("tag", toDelete);
    if (error) throw error;
  }

  if (toInsert.length > 0) {
    const { error } = await supabase
      .from("labels")
      .upsert(toInsert, { onConflict: "project_id,tag,tagger", ignoreDuplicates: true });
    if (error) throw error;
  }

  const { error: reviewErr } = await supabase
    .from("reviews")
    .upsert({ project_id: projectId, tagger }, { onConflict: "project_id,tagger" });
  if (reviewErr) throw reviewErr;
}

/** Union of all human labels grouped by tag (deduped project ids per tag). */
export async function fetchCategories(): Promise<Map<string, Set<string>>> {
  const rows = await fetchAll<LabelRow>("labels", "project_id,tag,tagger", (q) =>
    q.neq("tagger", "model"),
  );
  const map = new Map<string, Set<string>>();
  for (const row of rows) {
    let set = map.get(row.tag);
    if (!set) {
      set = new Set();
      map.set(row.tag, set);
    }
    set.add(row.project_id);
  }
  return map;
}

/** Add one tag to many projects (merge — never removes existing tags). Upserts reviews. */
export async function bulkAddTag(
  tagger: string,
  projectIds: string[],
  tag: string,
): Promise<void> {
  if (projectIds.length === 0) return;

  const rows: LabelRow[] = projectIds.map((project_id) => ({ project_id, tag, tagger }));
  const CHUNK = 500;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const chunk = rows.slice(i, i + CHUNK);
    const { error } = await supabase
      .from("labels")
      .upsert(chunk, { onConflict: "project_id,tag,tagger", ignoreDuplicates: true });
    if (error) throw error;
  }

  const reviews = projectIds.map((project_id) => ({ project_id, tagger }));
  for (let i = 0; i < reviews.length; i += CHUNK) {
    const chunk = reviews.slice(i, i + CHUNK);
    const { error } = await supabase
      .from("reviews")
      .upsert(chunk, { onConflict: "project_id,tagger" });
    if (error) throw error;
  }
}

/** Export: human labels only, as { tag: [projectId, ...] } with union semantics. */
export async function fetchExport(): Promise<Record<string, string[]>> {
  const rows = await fetchAll<LabelRow>("labels", "project_id,tag,tagger", (q) =>
    q.neq("tagger", "model"),
  );
  const map: Record<string, Set<string>> = {};
  for (const row of rows) {
    (map[row.tag] ??= new Set()).add(row.project_id);
  }
  const out: Record<string, string[]> = {};
  for (const tag of Object.keys(map).sort()) {
    out[tag] = [...map[tag]].sort();
  }
  return out;
}
