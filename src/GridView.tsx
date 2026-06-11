import { useMemo, useState } from "react";
import { ProjectImage } from "./components/ProjectImage";
import { primaryImageUrl } from "./media";
import { TAGS } from "./tags";
import type { Project } from "./types";

type Filter = "all" | "unreviewed" | "reviewed";

type Props = {
  projects: Project[];
  reviewed: Set<string>;
  humanLabels: Map<string, Set<string>>;
  onApplyTag: (projectIds: string[], tag: string) => Promise<void>;
};

export function GridView({ projects, reviewed, humanLabels, onApplyTag }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [applying, setApplying] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (filter === "unreviewed" && reviewed.has(p.id)) return false;
      if (filter === "reviewed" && !reviewed.has(p.id)) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.artist.toLowerCase().includes(q);
    });
  }, [projects, reviewed, filter, query]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAllVisible() {
    setSelected(new Set(filtered.map((p) => p.id)));
  }

  function clearSelection() {
    setSelected(new Set());
  }

  async function applyTag(tag: string) {
    if (selected.size === 0 || applying) return;
    setApplying(true);
    try {
      await onApplyTag([...selected], tag);
      setSelected(new Set());
    } finally {
      setApplying(false);
    }
  }

  return (
    <div className="grid-view">
      <div className="grid-toolbar">
        <input
          type="search"
          placeholder="Search name or artist…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search projects"
        />
        <div className="filter-tabs">
          {(["all", "unreviewed", "reviewed"] as const).map((f) => (
            <button
              key={f}
              type="button"
              className={filter === f ? "active" : ""}
              onClick={() => setFilter(f)}
            >
              {f === "all" ? "All" : f === "unreviewed" ? "Unreviewed" : "Reviewed"}
            </button>
          ))}
        </div>
        <span className="muted grid-count">
          {filtered.length} shown · {selected.size} selected
        </span>
        <button type="button" className="ghost" onClick={selectAllVisible} disabled={filtered.length === 0}>
          Select visible
        </button>
        <button type="button" className="ghost" onClick={clearSelection} disabled={selected.size === 0}>
          Clear
        </button>
      </div>

      <div className="project-grid">
        {filtered.map((p) => {
          const tags = humanLabels.get(p.id);
          const isSelected = selected.has(p.id);
          return (
            <div
              key={p.id}
              role="button"
              tabIndex={0}
              className={`project-card${isSelected ? " selected" : ""}${reviewed.has(p.id) ? " reviewed" : ""}`}
              onClick={() => toggle(p.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggle(p.id);
                }
              }}
            >
              <ProjectImage
                src={primaryImageUrl(p)}
                alt={p.name}
                sizes="(max-width: 900px) 33vw, 160px"
              />
              <div className="project-card-body">
                <div className="project-card-name">{p.name}</div>
                <div className="project-card-artist">{p.artist}</div>
                {tags && tags.size > 0 && (
                  <div className="tag-pills">
                    {[...tags].slice(0, 3).map((t) => (
                      <span key={t} className="tag-pill">
                        {t}
                      </span>
                    ))}
                    {tags.size > 3 && <span className="tag-pill muted">+{tags.size - 3}</span>}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {selected.size > 0 && (
        <div className="bulk-bar">
          <span>
            Add <strong>{selected.size}</strong> selected to:
          </span>
          <div className="bulk-tags">
            {TAGS.map((tag, i) => (
              <button
                key={tag}
                type="button"
                disabled={applying}
                onClick={() => void applyTag(tag)}
              >
                <span className="key">{i + 1}</span>
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
