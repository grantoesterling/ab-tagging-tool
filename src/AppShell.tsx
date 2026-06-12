import { cn } from "./lib/cn";
import type { View } from "./views";
import { VIEWS } from "./views";

type Props = {
  tagger: string;
  view: View;
  onViewChange: (view: View) => void;
  meta?: React.ReactNode;
  children: React.ReactNode;
};

export function AppShell({ tagger, view, onViewChange, meta, children }: Props) {
  return (
    <div className="flex min-h-screen flex-1 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-panel px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="font-bold tracking-wide">AB Tagging · {tagger}</div>
          <nav className="flex gap-1" aria-label="Views">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                className={cn(
                  "rounded-md border px-3 py-1.5 text-[13px]",
                  view === v.id
                    ? "border-line bg-bg text-fg"
                    : "border-transparent bg-transparent text-muted hover:text-fg",
                )}
                onClick={() => onViewChange(v.id)}
              >
                {v.label}
              </button>
            ))}
          </nav>
        </div>
        {meta && <div className="tabular-nums text-muted">{meta}</div>}
      </header>
      {children}
    </div>
  );
}
