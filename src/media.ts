/**
 * Art Blocks token image URLs are deterministic — never fetched from Hasura at runtime.
 * Build-time script (scripts/fetch-projects.ts) uses the same helpers to bake
 * sampleImageUrls into src/data/projects.json.
 *
 * Pattern: https://media-proxy.artblocks.io/{chainId}/{contract}/{tokenNumber}.png
 * where tokenNumber = projectNumber * 1_000_000 + invocation.
 */
export function constructImageUrl(
  projectId: string,
  invocation: number,
  chainId = 1,
): string {
  const contract = projectId.slice(0, 42);
  const projectNumber = Number(projectId.split("-").pop());
  if (!Number.isFinite(projectNumber)) return "";
  const tokenNumber = projectNumber * 1_000_000 + invocation;
  return `https://media-proxy.artblocks.io/${chainId}/${contract}/${tokenNumber}.png`;
}

/** Evenly sample invocation indices across a minted edition (same logic as fetch-projects). */
export function sampleInvocations(invocations: number, count: number): number[] {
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

/** Parse chain id embedded in a media-proxy URL, if present. */
export function chainFromMediaUrl(url: string): number | null {
  const m = url.match(/media-proxy\.artblocks\.io\/(\d+)\//);
  return m ? Number(m[1]) : null;
}

export function primaryImageUrl(project: { id: string; sampleImageUrls: string[] }): string {
  const url = project.sampleImageUrls[0];
  if (url) return url;
  return constructImageUrl(project.id, 0, 1);
}
