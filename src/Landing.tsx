import { useState } from "react";
import type { Mode } from "./types";

type Props = {
  initialName: string;
  initialMode: Mode;
  onStart: (name: string, mode: Mode) => void;
};

export function Landing({ initialName, initialMode, onStart }: Props) {
  const [name, setName] = useState(initialName);
  const [mode, setMode] = useState<Mode>(initialMode);

  const trimmed = name.trim();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (trimmed) onStart(trimmed, mode);
  }

  return (
    <div className="landing">
      <form className="landing-card" onSubmit={submit}>
        <h1>Who's tagging?</h1>
        <p className="muted">
          Your name is the <code>tagger</code> for this session. Pick the same spelling each
          time so resume works.
        </p>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. grant"
          aria-label="Your name"
        />

        <fieldset className="mode">
          <legend>Mode</legend>
          <label>
            <input
              type="radio"
              name="mode"
              checked={mode === "suggestions"}
              onChange={() => setMode("suggestions")}
            />
            <span>
              <strong>Suggestions shown</strong> — model tags pre-selected; accept / edit / add.
            </span>
          </label>
          <label>
            <input
              type="radio"
              name="mode"
              checked={mode === "blind"}
              onChange={() => setMode("blind")}
            />
            <span>
              <strong>Blind</strong> — nothing pre-selected; model reveal after you commit.
            </span>
          </label>
        </fieldset>

        <button type="submit" disabled={!trimmed}>
          Start tagging →
        </button>
      </form>
    </div>
  );
}
