import type { Project } from "./types";

// Phase 2: read-only queue view — shows the current project, progress, and lets you
// page through the queue to confirm resume works. Tagging / save / keyboard land in Phase 3.
type Props = {
  project: Project | null;
  index: number;
  total: number;
  reviewedCount: number;
  tagger: string;
  modelTags: Set<string>;
  onPrev: () => void;
  onNext: () => void;
};

export function Review({
  project,
  index,
  total,
  reviewedCount,
  tagger,
  modelTags,
  onPrev,
  onNext,
}: Props) {
  if (!project) {
    return (
      <div className="done">
        <h1>All caught up 🎉</h1>
        <p className="muted">
          {tagger}: {reviewedCount} / {total} reviewed.
        </p>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">AB Tagging · {tagger}</div>
        <div className="progress">
          {reviewedCount} / {total} reviewed · #{index + 1} in queue
        </div>
      </header>

      <main className="review">
        <section className="images">
          <div className="meta">
            <h1>{project.name}</h1>
            <p>
              {project.artist}
              {modelTags.size > 0 && (
                <span className="muted"> · model: {[...modelTags].join(", ")}</span>
              )}
            </p>
          </div>
          <div className="grid">
            {project.sampleImageUrls.map((url, i) => (
              <img key={i} src={url} alt={`${project.name} sample ${i + 1}`} loading="lazy" />
            ))}
          </div>
        </section>

        <aside className="tags">
          <p className="muted">Tagging UI lands in Phase 3.</p>
          <div className="nav">
            <button onClick={onPrev} disabled={index <= 0}>
              ← Prev
            </button>
            <button onClick={onNext} disabled={index >= total - 1}>
              Next →
            </button>
          </div>
        </aside>
      </main>
    </div>
  );
}
