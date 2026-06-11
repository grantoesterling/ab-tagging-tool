import { constructImageUrl } from "./media";
import { PROJECT_BY_ID } from "./projects";
import type { Project } from "./types";

export type DisplayProject = Project & { outsideQueue?: boolean };

function lookup(id: string): Project | undefined {
  return PROJECT_BY_ID.get(id) ?? PROJECT_BY_ID.get(id.toLowerCase());
}

/** Resolve a project id to display metadata — queue first, else construct thumb from id. */
export function resolveProject(id: string): DisplayProject {
  const p = lookup(id);
  if (p) return p;
  return {
    id,
    name: id.length > 20 ? `${id.slice(0, 18)}…` : id,
    artist: "Outside current queue",
    sampleImageUrls: [constructImageUrl(id, 0, 1)],
    outsideQueue: true,
  };
}

export function resolveProjects(ids: Iterable<string>): DisplayProject[] {
  return [...ids]
    .map((id) => resolveProject(id))
    .sort((a, b) => a.name.localeCompare(b.name));
}
