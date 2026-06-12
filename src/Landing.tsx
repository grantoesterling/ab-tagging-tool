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
    <div className="grid h-full place-items-center p-4">
      <form
        className="flex w-full max-w-[460px] flex-col gap-3.5 rounded-[10px] border border-line bg-panel p-6"
        onSubmit={submit}
      >
        <h1 className="m-0 text-[22px]">Who&apos;s tagging?</h1>
        <p className="text-muted">
          Your name is the <code>tagger</code> for this session. Pick the same spelling each time so
          resume works. Model suggestions will be pre-selected — accept, edit, or add.
        </p>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. grant"
          aria-label="Your name"
          className="w-full rounded-md border border-line bg-bg px-3 py-3 text-base text-fg focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
        />
        <button type="submit" disabled={!trimmed}>
          Start tagging →
        </button>
      </form>
    </div>
  );
}
