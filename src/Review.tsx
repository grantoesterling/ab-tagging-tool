import { ProjectImage } from "./components/ProjectImage";
import { TAGS } from "./tags";
import type { Project } from "./types";

type Props = {
  project: Project;
  index: number;
  selected: Set<string>;
  modelTags: Set<string>;
  onToggle: (tag: string) => void;
  onSave: () => void;
  onSkip: () => void;
  onPrev: () => void;
};

export function Review({
  project,
  index,
  selected,
  modelTags,
  onToggle,
  onSave,
  onSkip,
  onPrev,
}: Props) {
  return (
    <main className="review">
      <section className="images">
        <div className="meta">
          <h1>{project.name}</h1>
          <p>{project.artist}</p>
        </div>
        <div className="grid">
          {project.sampleImageUrls.map((url, i) => (
            <ProjectImage
              key={`${project.id}-${url}`}
              src={url}
              alt={`${project.name} sample ${i + 1}`}
              sizes="(max-width: 720px) 50vw, 360px"
              priority={i === 0}
            />
          ))}
        </div>
      </section>

      <aside className="tags">
        <ul>
          {TAGS.map((tag, i) => {
            const isSelected = selected.has(tag);
            const isModel = modelTags.has(tag);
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
          <button type="button" className="primary" onClick={onSave}>
            Save <kbd>Enter</kbd>
          </button>
          <div className="nav">
            <button type="button" onClick={onPrev} disabled={index <= 0}>
              <kbd>←</kbd> Back
            </button>
            <button type="button" onClick={onSkip}>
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
  );
}

export function QueueMeta({
  index,
  total,
  reviewedCount,
  alreadyReviewed,
}: {
  index: number;
  total: number;
  reviewedCount: number;
  alreadyReviewed: boolean;
}) {
  return (
    <>
      {reviewedCount} / {total} reviewed · #{index + 1} in queue
      {alreadyReviewed && <span className="reviewed-pill">already reviewed</span>}
    </>
  );
}
