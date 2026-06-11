/**
 * One-off, build-time fetch of the tagging queue.
 *
 * Pulls every ACTIVE Art Blocks project (all chains) from the public, read-only
 * Hasura endpoint and bakes a static src/data/projects.json. This runs locally
 * by a maintainer; the app NEVER fetches projects at runtime.
 *
 *   npm run fetch:projects
 *
 * Image URLs are constructed deterministically from contract + token number:
 *   https://media-proxy.artblocks.io/{chainId}/{contract}/{tokenNumber}.png
 * where tokenNumber = projectNumber * 1_000_000 + invocation.
 * We sample IMAGES_PER_PROJECT invocations evenly across the minted range so the
 * grid represents the project's aesthetic spread, not just its first outputs.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const ENDPOINT = "https://data.artblocks.io/v1/graphql";
const IMAGES_PER_PROJECT = 6;
const PAGE_SIZE = 500;

type Row = {
  id: string;
  name: string | null;
  artist_name: string | null;
  invocations: number | null;
  chain_id: number | null;
};

type OutProject = {
  id: string;
  name: string;
  artist: string;
  sampleImageUrls: string[];
};

async function gql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${await res.text()}`);
  const json = (await res.json()) as { data?: T; errors?: unknown };
  if (json.errors) throw new Error(`GraphQL errors: ${JSON.stringify(json.errors)}`);
  if (!json.data) throw new Error("No data in GraphQL response");
  return json.data;
}

function sampleInvocations(invocations: number, count: number): number[] {
  const max = invocations - 1;
  if (max <= 0) return [0];
  const out: number[] = [];
  const seen = new Set<number>();
  for (let k = 0; k < count; k++) {
    const inv = Math.round((k * max) / (count - 1));
    if (!seen.has(inv)) {
      seen.add(inv);
      out.push(inv);
    }
  }
  return out;
}

function buildImageUrls(row: Row): string[] {
  const contract = row.id.slice(0, 42);
  const projectNumber = Number(row.id.split("-").pop());
  const chain = row.chain_id ?? 1;
  const inv = row.invocations ?? 0;
  if (!Number.isFinite(projectNumber) || inv < 1) return [];
  return sampleInvocations(inv, IMAGES_PER_PROJECT).map((invocation) => {
    const tokenNumber = projectNumber * 1_000_000 + invocation;
    return `https://media-proxy.artblocks.io/${chain}/${contract}/${tokenNumber}.png`;
  });
}

async function main() {
  const rows: Row[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const data = await gql<{ projects_metadata: Row[] }>(
      `query($limit:Int!,$offset:Int!){
        projects_metadata(
          where:{active:{_eq:true}, invocations:{_gte:1}},
          order_by:{id:asc}, limit:$limit, offset:$offset
        ){ id name artist_name invocations chain_id }
      }`,
      { limit: PAGE_SIZE, offset },
    );
    const page = data.projects_metadata;
    rows.push(...page);
    process.stdout.write(`  fetched ${rows.length} projects...\r`);
    if (page.length < PAGE_SIZE) break;
  }
  console.log(`\n  total active projects: ${rows.length}`);

  const byChain: Record<number, number> = {};
  const out: OutProject[] = [];
  let skipped = 0;
  for (const row of rows) {
    const urls = buildImageUrls(row);
    if (urls.length === 0) {
      skipped++;
      continue;
    }
    byChain[row.chain_id ?? 1] = (byChain[row.chain_id ?? 1] ?? 0) + 1;
    out.push({
      id: row.id,
      name: row.name ?? "(untitled)",
      artist: row.artist_name ?? "(unknown)",
      sampleImageUrls: urls,
    });
  }

  const outPath = resolve(dirname(fileURLToPath(import.meta.url)), "../src/data/projects.json");
  writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
  console.log(`  wrote ${out.length} projects to ${outPath}`);
  console.log(`  skipped (no images): ${skipped}`);
  console.log(`  by chain:`, byChain);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
