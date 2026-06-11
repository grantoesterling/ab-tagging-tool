"use client";

import { useCallback, useEffect, useState } from "react";
import { Landing } from "./Landing";
import { Review } from "./Review";
import { PROJECTS } from "./projects";
import { TAGS } from "./tags";
import { commitReview, fetchHumanLabels, fetchModelLabels, fetchReviewedIds } from "./db";
import type { Mode } from "./types";

const NAME_KEY = "ab-tagger-name";
const MODE_KEY = "ab-tagger-mode";
const VOCAB = new Set<string>(TAGS);
const EMPTY: ReadonlySet<string> = new Set<string>();

type Session = { tagger: string; mode: Mode };

function errMsg(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export function App() {
  const [mounted, setMounted] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [reviewed, setReviewed] = useState<Set<string>>(new Set());
  const [modelLabels, setModelLabels] = useState<Map<string, Set<string>>>(new Map());
  const [humanLabels, setHumanLabels] = useState<Map<string, Set<string>>>(new Map());
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => setMounted(true), []);

  const project = session && index < PROJECTS.length ? PROJECTS[index] : null;
  const projectId = project?.id;

  const start = useCallback(async (tagger: string, mode: Mode) => {
    setLoading(true);
    setError(null);
    try {
      const [reviewedIds, model, human] = await Promise.all([
        fetchReviewedIds(tagger),
        fetchModelLabels(),
        fetchHumanLabels(tagger),
      ]);
      setReviewed(reviewedIds);
      setModelLabels(model);
      setHumanLabels(human);
      const firstUnreviewed = PROJECTS.findIndex((p) => !reviewedIds.has(p.id));
      setIndex(firstUnreviewed === -1 ? PROJECTS.length : firstUnreviewed);
      setSession({ tagger, mode });
      localStorage.setItem(NAME_KEY, tagger);
      localStorage.setItem(MODE_KEY, mode);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLoading(false);
    }
  }, []);

  // Initialize the tag selection whenever we land on a different project.
  // Priority: a previously committed set (revisiting) wins; otherwise pre-select
  // model suggestions in suggestions mode, or nothing in blind mode.
  useEffect(() => {
    if (!session || !projectId) {
      setSelected(new Set());
      return;
    }
    if (reviewed.has(projectId)) {
      setSelected(new Set(humanLabels.get(projectId) ?? []));
    } else if (session.mode === "suggestions") {
      const model = modelLabels.get(projectId);
      setSelected(new Set([...(model ?? [])].filter((t) => VOCAB.has(t))));
    } else {
      setSelected(new Set());
    }
    // Intentionally keyed only on the project identity (and session); the maps are
    // read fresh when navigation happens and must not reset mid-edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, session]);

  const advance = useCallback(() => {
    setIndex((i) => Math.min(PROJECTS.length, i + 1));
  }, []);

  const toggle = useCallback((tag: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      return next;
    });
  }, []);

  const save = useCallback(() => {
    if (!session || !project) return;
    const id = project.id;
    const name = project.name;
    const existing = humanLabels.get(id) ?? EMPTY;
    const sel = new Set(selected);
    // Optimistic: update local state and advance immediately for throughput.
    setHumanLabels((prev) => new Map(prev).set(id, sel));
    setReviewed((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
    advance();
    void commitReview(session.tagger, id, sel, new Set(existing)).catch((err) =>
      setError(`Save failed for "${name}": ${errMsg(err)}`),
    );
  }, [session, project, humanLabels, selected, advance]);

  const skip = useCallback(() => {
    if (!session || !project) return;
    const id = project.id;
    const name = project.name;
    const existing = new Set(humanLabels.get(id) ?? EMPTY);
    // Commit a review with no label change (uncertain / zero-tag commit is valid).
    setReviewed((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
    advance();
    void commitReview(session.tagger, id, existing, existing).catch((err) =>
      setError(`Skip failed for "${name}": ${errMsg(err)}`),
    );
  }, [session, project, humanLabels, advance]);

  const prev = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  // Keyboard: 1-8 toggle, Enter saves+advances, S skips, ArrowLeft goes back.
  useEffect(() => {
    if (!session || !project) return;
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (e.key >= "1" && e.key <= "8") {
        const i = Number(e.key) - 1;
        if (i < TAGS.length) {
          e.preventDefault();
          toggle(TAGS[i]);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        save();
      } else if (e.key === "s" || e.key === "S") {
        e.preventDefault();
        skip();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prev();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [session, project, toggle, save, skip, prev]);

  if (!mounted) return null;

  if (!session) {
    return (
      <>
        <Landing
          initialName={localStorage.getItem(NAME_KEY) ?? ""}
          initialMode={(localStorage.getItem(MODE_KEY) as Mode) ?? "suggestions"}
          onStart={start}
        />
        {loading && <div className="toast">Loading your progress…</div>}
        {error && <div className="toast error">{error}</div>}
      </>
    );
  }

  if (!project) {
    return (
      <div className="done">
        <div>
          <h1>All caught up</h1>
          <p className="muted">
            {session.tagger}: {reviewed.size} / {PROJECTS.length} reviewed.
          </p>
          <button onClick={prev}>← Review the last one</button>
        </div>
        {error && <div className="toast error">{error}</div>}
      </div>
    );
  }

  const modelTags = modelLabels.get(project.id) ?? EMPTY;

  return (
    <>
      <Review
        project={project}
        index={index}
        total={PROJECTS.length}
        reviewedCount={reviewed.size}
        tagger={session.tagger}
        mode={session.mode}
        selected={selected}
        modelTags={modelTags as Set<string>}
        alreadyReviewed={reviewed.has(project.id)}
        onToggle={toggle}
        onSave={save}
        onSkip={skip}
        onPrev={prev}
      />
      {error && <div className="toast error">{error}</div>}
    </>
  );
}
