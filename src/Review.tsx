import { cn } from "./lib/cn";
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
    <main className="grid min-h-0 flex-1 grid-cols-[1fr_280px] gap-4 overflow-auto p-4">
      <section>
        <div className="mb-3">
          <h1 className="m-0 text-lg">{project.name}</h1>
          <p className="mt-0.5 text-muted">{project.artist}</p>
        </div>
        <div className="grid max-w-[720px] grid-cols-2 gap-2">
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

      <aside>
        <ul className="sticky top-0 m-0 flex list-none flex-col gap-1.5 p-0">
          {TAGS.map((tag, i) => {
            const isSelected = selected.has(tag);
            const isModel = modelTags.has(tag);
            return (
              <li
                key={tag}
                className={cn(
                  "flex cursor-pointer select-none items-center gap-2.5 rounded-md border border-line bg-panel px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
                  isSelected && "border-accent bg-[color-mix(in_srgb,var(--color-accent)_18%,var(--color-panel))]",
                )}
                onClick={() => onToggle(tag)}
              >
                <span className="inline-flex h-[22px] w-[22px] items-center justify-center rounded border border-line bg-bg text-xs text-muted">
                  {i + 1}
                </span>
                <span className="flex-1">{tag}</span>
                {isModel && (
                  <span className="rounded border border-[color-mix(in_srgb,var(--color-warn)_45%,var(--color-line))] px-1.5 py-px text-[11px] uppercase tracking-wide text-warn">
                    model
                  </span>
                )}
              </li>
            );
          })}
        </ul>

        <div className="mt-3.5 flex flex-col gap-2">
          <button type="button" className="w-full font-semibold" onClick={onSave}>
            Save <kbd>Enter</kbd>
          </button>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              className="flex-1 border-line bg-panel text-fg"
              onClick={onPrev}
              disabled={index <= 0}
            >
              <kbd>←</kbd> Back
            </button>
            <button type="button" className="flex-1 border-line bg-panel text-fg" onClick={onSkip}>
              Skip <kbd>S</kbd>
            </button>
          </div>
          <p className="text-xs leading-relaxed text-muted">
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
      {alreadyReviewed && (
        <span className="ml-2 inline-flex items-center rounded-full border border-[color-mix(in_srgb,var(--color-ok)_45%,var(--color-line))] px-2 py-0.5 align-middle text-[11px] uppercase tracking-wide text-ok">
          already reviewed
        </span>
      )}
    </>
  );
}
