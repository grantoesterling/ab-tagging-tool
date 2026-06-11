import { useMemo, useState } from "react";
import { ProjectImage } from "./components/ProjectImage";
import { primaryImageUrl } from "./media";
import { resolveProjects } from "./resolveProject";
import { TAGS } from "./tags";

type Props = {
  categories: Map<string, Set<string>> | null;
  loading: boolean;
  onRefresh: () => void;
};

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
    <div className="categories-view">
      <aside className="category-list">
        <div className="category-list-head">
          <h2>Categories</h2>
          <button type="button" className="ghost" onClick={onRefresh} disabled={loading}>
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>
        <p className="muted category-hint">
          All human labels, deduped across taggers. Includes projects tagged before a queue
          change even if they’re no longer in the current queue.
        </p>
        <ul>
          {TAGS.map((tag) => (
            <li key={tag}>
              <button
                type="button"
                className={activeTag === tag ? "active" : ""}
                onClick={() => setActiveTag(tag)}
              >
                <span className="label">{tag}</span>
                <span className="count">{counts.get(tag) ?? 0}</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <section className="category-detail">
        <header className="category-detail-head">
          <h2>{activeTag}</h2>
          <span className="muted">
            {projects.length} projects
            {inQueueCount < projects.length && (
              <> · {inQueueCount} in current queue</>
            )}
          </span>
        </header>
        {loading && !categories ? (
          <p className="muted">Loading categories…</p>
        ) : projects.length === 0 ? (
          <p className="muted">No projects in this category yet.</p>
        ) : (
          <div className="category-project-grid">
            {projects.map((p) => (
              <div
                key={p.id}
                className={`category-card${p.outsideQueue ? " outside-queue" : ""}`}
              >
                <ProjectImage
                  src={primaryImageUrl(p)}
                  alt={p.name}
                  sizes="120px"
                />
                <div className="project-card-name">{p.name}</div>
                <div className="project-card-artist">{p.artist}</div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
