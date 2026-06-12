import { useMemo, useState } from "react";
import { ProjectImage } from "./components/ProjectImage";
import { cn } from "./lib/cn";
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

const ghostButton =
  "border-line bg-transparent px-3 py-1.5 text-[13px] text-fg hover:bg-panel";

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
    <div className="flex min-h-0 flex-1 flex-col pb-[72px]">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
        <input
          type="search"
          placeholder="Search name or artist…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search projects"
          className="min-w-[180px] flex-1 rounded-md border border-line bg-bg px-3 py-2 text-fg"
        />
        <div className="flex gap-1">
          {(["all", "unreviewed", "reviewed"] as const).map((f) => (
            <button
              key={f}
              type="button"
              className={cn(
                "rounded-md border border-line px-2.5 py-1.5 text-[13px]",
                filter === f
                  ? "border-accent bg-bg text-fg"
                  : "bg-transparent text-muted",
              )}
              onClick={() => setFilter(f)}
            >
              {f === "all" ? "All" : f === "unreviewed" ? "Unreviewed" : "Reviewed"}
            </button>
          ))}
        </div>
        <span className="text-[13px] tabular-nums text-muted">
          {filtered.length} shown · {selected.size} selected
        </span>
        <button
          type="button"
          className={ghostButton}
          onClick={selectAllVisible}
          disabled={filtered.length === 0}
        >
          Select visible
        </button>
        <button
          type="button"
          className={ghostButton}
          onClick={clearSelection}
          disabled={selected.size === 0}
        >
          Clear
        </button>
      </div>

      <div className="grid flex-1 grid-cols-6 content-start gap-2.5 overflow-auto p-4">
        {filtered.map((p) => {
          const tags = humanLabels.get(p.id);
          const isSelected = selected.has(p.id);
          const isReviewed = reviewed.has(p.id);
          return (
            <div
              key={p.id}
              role="button"
              tabIndex={0}
              className={cn(
                "flex cursor-pointer flex-col overflow-hidden rounded-lg border-2 border-line bg-panel text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                isSelected && "border-accent shadow-[0_0_0_1px_var(--color-accent)]",
                isReviewed && !isSelected && "opacity-[0.85]",
              )}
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
                sizes="16vw"
                className="aspect-auto h-40"
              />
              <div className="flex flex-col gap-0.5 p-2">
                <div className="truncate text-[13px] font-semibold leading-tight">{p.name}</div>
                <div className="truncate text-[11px] text-muted">{p.artist}</div>
                {tags && tags.size > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {[...tags].slice(0, 3).map((t) => (
                      <span
                        key={t}
                        className="max-w-full truncate rounded border border-line bg-bg px-1.5 py-px text-[10px]"
                      >
                        {t}
                      </span>
                    ))}
                    {tags.size > 3 && (
                      <span className="max-w-full truncate rounded border border-line bg-bg px-1.5 py-px text-[10px] text-muted">
                        +{tags.size - 3}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {selected.size > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-10 flex flex-wrap items-center gap-2.5 border-t border-line bg-panel px-4 py-3">
          <span>
            Add <strong>{selected.size}</strong> selected to:
          </span>
          <div className="flex flex-1 flex-wrap gap-1.5">
            {TAGS.map((tag, i) => (
              <button
                key={tag}
                type="button"
                disabled={applying}
                onClick={() => void applyTag(tag)}
                className="inline-flex items-center gap-1.5 border-line bg-bg px-2.5 py-2 text-xs text-fg hover:border-accent"
              >
                <span className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-sm border border-line bg-panel text-[11px] text-muted">
                  {i + 1}
                </span>
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
