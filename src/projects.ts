import rawProjects from "./data/projects.json";
import type { Project } from "./types";

// Static, read-only project list. Shared queue = this order.
// Respect an optional `order` field if present, otherwise keep file order (stable).
export const PROJECTS: Project[] = (rawProjects as Project[])
  .map((p, i) => ({ ...p, _i: i }))
  .sort((a, b) => {
    const ao = a.order ?? Number.MAX_SAFE_INTEGER;
    const bo = b.order ?? Number.MAX_SAFE_INTEGER;
    if (ao !== bo) return ao - bo;
    return (a as Project & { _i: number })._i - (b as Project & { _i: number })._i;
  })
  .map(({ _i, ...p }: Project & { _i: number }) => p);

export const PROJECT_BY_ID = new Map<string, Project>();
for (const p of PROJECTS) {
  PROJECT_BY_ID.set(p.id, p);
  PROJECT_BY_ID.set(p.id.toLowerCase(), p);
}
