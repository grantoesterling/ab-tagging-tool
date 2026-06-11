/**
 * One-off, build-time fetch of the tagging queue.
 *
 * Pulls ACTIVE Art Blocks AB500 (flagship) + Studio projects from the public,
 * read-only Hasura endpoint and bakes a static src/data/projects.json.
 * Engine projects are excluded: AB500 requires is_artblocks=true; Studio is
 * vertical_name="studio". Union ≈ 484 + 139 = 623 projects.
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
import { constructImageUrl, sampleInvocations } from "../src/media";

const ENDPOINT = "https://data.artblocks.io/v1/graphql";
const IMAGES_PER_PROJECT = 4;
const PAGE_SIZE = 500;

// Active AB500 (flagship only) + Art Blocks Studio. Excludes Engine verticals.
const PROJECT_WHERE = {
  active: { _eq: true },
  invocations: { _gte: 1 },
  _or: [
    { vertical_name: { _eq: "studio" } },
    {
      _and: [{ tags: { tag_name: { _eq: "ab500" } } }, { is_artblocks: { _eq: true } }],
    },
  ],
};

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

function buildImageUrls(row: Row): string[] {
  const chain = row.chain_id ?? 1;
  const inv = row.invocations ?? 0;
  if (inv < 1) return [];
  return sampleInvocations(inv, IMAGES_PER_PROJECT).map((invocation) =>
    constructImageUrl(row.id, invocation, chain),
  );
}

async function main() {
  const rows: Row[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const data = await gql<{ projects_metadata: Row[] }>(
      `query($limit:Int!,$offset:Int!,$where:projects_metadata_bool_exp!){
        projects_metadata(
          where:$where,
          order_by:{id:asc}, limit:$limit, offset:$offset
        ){ id name artist_name invocations chain_id }
      }`,
      { limit: PAGE_SIZE, offset, where: PROJECT_WHERE },
    );
    const page = data.projects_metadata;
    rows.push(...page);
    process.stdout.write(`  fetched ${rows.length} projects...\r`);
    if (page.length < PAGE_SIZE) break;
  }
  console.log(`\n  total (AB500 flagship + Studio): ${rows.length}`);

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
