import { useMemo, useState } from "react";
import { ProjectImage } from "./components/ProjectImage";
import { cn } from "./lib/cn";
import { primaryImageUrl } from "./media";
import { resolveProjects } from "./resolveProject";
import { TAGS } from "./tags";

type Props = {
  categories: Map<string, Set<string>> | null;
  loading: boolean;
  onRefresh: () => void;
};

const ghostButton =
  "border-line bg-transparent px-3 py-1.5 text-[13px] text-fg hover:bg-panel";

export function CategoriesView({ categories, loading, onRefresh }: Props) {
  const [activeTag, setActiveTag] = useState<string>(TAGS[0]);

  const counts = useMemo(() => {
    const out = new Map<string, number>();
    for (const tag of TAGS) {
      out.set(tag, categories?.get(tag)?.size ?? 0);
    }
    return out;
  }, [categories]);

  const projects = useMemo(() => {
    if (!categories) return [];
    const ids = categories.get(activeTag);
    if (!ids || ids.size === 0) return [];
    return resolveProjects(ids);
  }, [categories, activeTag]);

  const inQueueCount = projects.filter((p) => !p.outsideQueue).length;

  return (
    <div className="grid min-h-0 flex-1 grid-cols-[240px_1fr] max-[720px]:grid-cols-1">
      <aside className="overflow-auto border-r border-line p-4 max-[720px]:border-r-0 max-[720px]:border-b">
        <div className="mb-1 flex items-center justify-between gap-2">
          <h2 className="m-0 text-base">Categories</h2>
          <button type="button" className={ghostButton} onClick={onRefresh} disabled={loading}>
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>
        <p className="mb-3 text-xs text-muted">
          All human labels, deduped across taggers. Includes projects tagged before a queue change
          even if they&apos;re no longer in the current queue.
        </p>
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {TAGS.map((tag) => (
            <li key={tag}>
              <button
                type="button"
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-md border border-transparent px-3 py-2.5 text-left",
                  activeTag === tag
                    ? "border-accent bg-bg text-fg"
                    : "bg-transparent text-fg",
                )}
                onClick={() => setActiveTag(tag)}
              >
                <span className="text-[13px] leading-snug">{tag}</span>
                <span className="text-xs tabular-nums text-muted">{counts.get(tag) ?? 0}</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <section className="min-h-0 overflow-auto p-4">
        <header className="mb-4 flex items-baseline gap-2.5">
          <h2 className="m-0 text-lg">{activeTag}</h2>
          <span className="text-muted">
            {projects.length} projects
            {inQueueCount < projects.length && <> · {inQueueCount} in current queue</>}
          </span>
        </header>
        {loading && !categories ? (
          <p className="text-muted">Loading categories…</p>
        ) : projects.length === 0 ? (
          <p className="text-muted">No projects in this category yet.</p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-2.5">
            {projects.map((p) => (
              <div
                key={p.id}
                className={cn(
                  "overflow-hidden rounded-lg border border-line bg-panel",
                  p.outsideQueue && "border-dashed opacity-90",
                )}
              >
                <ProjectImage src={primaryImageUrl(p)} alt={p.name} sizes="120px" />
                <div className="truncate px-2 pt-2 text-[13px] font-semibold leading-tight">
                  {p.name}
                </div>
                <div className="truncate px-2 pb-2 text-[11px] text-muted">{p.artist}</div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
