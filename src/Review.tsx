import { TAGS } from "./tags";
import type { Mode, Project } from "./types";

type Props = {
  project: Project;
  index: number;
  total: number;
  reviewedCount: number;
  tagger: string;
  mode: Mode;
  selected: Set<string>;
  modelTags: Set<string>;
  alreadyReviewed: boolean;
  onToggle: (tag: string) => void;
  onSave: () => void;
  onSkip: () => void;
  onPrev: () => void;
};

export function Review({
  project,
  index,
  total,
  reviewedCount,
  tagger,
  mode,
  selected,
  modelTags,
  alreadyReviewed,
  onToggle,
  onSave,
  onSkip,
  onPrev,
}: Props) {
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          AB Tagging · {tagger}
          <span className="mode-pill">{mode === "suggestions" ? "suggestions" : "blind"}</span>
        </div>
        <div className="progress">
          {reviewedCount} / {total} reviewed · #{index + 1} in queue
          {alreadyReviewed && <span className="reviewed-pill">already reviewed</span>}
        </div>
      </header>

      <main className="review">
        <section className="images">
          <div className="meta">
            <h1>{project.name}</h1>
            <p>{project.artist}</p>
          </div>
          <div className="grid">
            {project.sampleImageUrls.map((url, i) => (
              <img key={i} src={url} alt={`${project.name} sample ${i + 1}`} loading="lazy" />
            ))}
          </div>
        </section>

        <aside className="tags">
          <ul>
            {TAGS.map((tag, i) => {
              const isSelected = selected.has(tag);
              const isModel = mode === "suggestions" && modelTags.has(tag);
              return (
                <li
                  key={tag}
                  className={isSelected ? "selected" : ""}
                  onClick={() => onToggle(tag)}
                >
                  <span className="key">{i + 1}</span>
                  <span className="label">{tag}</span>
                  {isModel && <span className="badge">model</span>}
                </li>
              );
            })}
          </ul>

          <div className="actions">
            <button className="primary" onClick={onSave}>
              Save <kbd>Enter</kbd>
            </button>
            <div className="nav">
              <button onClick={onPrev} disabled={index <= 0}>
                <kbd>←</kbd> Back
              </button>
              <button onClick={onSkip}>
                Skip <kbd>S</kbd>
              </button>
            </div>
            <p className="hint muted">
              Keys <kbd>1</kbd>–<kbd>8</kbd> toggle tags · <kbd>Enter</kbd> saves &amp; advances ·{" "}
              <kbd>S</kbd> commits with no change · <kbd>←</kbd> goes back
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}
