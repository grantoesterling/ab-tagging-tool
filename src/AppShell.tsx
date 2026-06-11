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
    <div className="app">
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand">AB Tagging · {tagger}</div>
          <nav className="view-nav" aria-label="Views">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                className={view === v.id ? "active" : ""}
                onClick={() => onViewChange(v.id)}
              >
                {v.label}
              </button>
            ))}
          </nav>
        </div>
        {meta && <div className="progress">{meta}</div>}
      </header>
      {children}
    </div>
  );
}
