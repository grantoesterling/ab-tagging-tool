import { useState } from "react";

type Props = {
  initialName: string;
  onStart: (name: string) => void;
};

export function Landing({ initialName, onStart }: Props) {
  const [name, setName] = useState(initialName);
  const trimmed = name.trim();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (trimmed) onStart(trimmed);
  }

  return (
    <div className="landing">
      <form className="landing-card" onSubmit={submit}>
        <h1>Who's tagging?</h1>
        <p className="muted">
          Your name is the <code>tagger</code> for this session. Pick the same spelling each
          time so resume works. Model suggestions will be pre-selected — accept, edit, or add.
        </p>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. grant"
          aria-label="Your name"
        />
        <button type="submit" disabled={!trimmed}>
          Start tagging →
        </button>
      </form>
    </div>
  );
}
