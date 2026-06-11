"use client";

import { useCallback, useEffect, useState } from "react";
import { Landing } from "./Landing";
import { Review } from "./Review";
import { PROJECTS } from "./projects";
import { fetchModelLabels, fetchReviewedIds } from "./db";
import type { Mode } from "./types";

const NAME_KEY = "ab-tagger-name";
const MODE_KEY = "ab-tagger-mode";

const EMPTY = new Set<string>();

type Session = { tagger: string; mode: Mode };

export function App() {
  const [mounted, setMounted] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setMounted(true), []);

  const [reviewed, setReviewed] = useState<Set<string>>(EMPTY);
  const [modelLabels, setModelLabels] = useState<Map<string, Set<string>>>(new Map());
  const [index, setIndex] = useState(0);

  const start = useCallback(async (tagger: string, mode: Mode) => {
    setLoading(true);
    setError(null);
    try {
      const [reviewedIds, model] = await Promise.all([
        fetchReviewedIds(tagger),
        fetchModelLabels(),
      ]);
      setReviewed(reviewedIds);
      setModelLabels(model);
      const firstUnreviewed = PROJECTS.findIndex((p) => !reviewedIds.has(p.id));
      setIndex(firstUnreviewed === -1 ? PROJECTS.length : firstUnreviewed);
      setSession({ tagger, mode });
      localStorage.setItem(NAME_KEY, tagger);
      localStorage.setItem(MODE_KEY, mode);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  // Client-only SPA: don't render browser-state-dependent UI during SSR.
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

  const project = index < PROJECTS.length ? PROJECTS[index] : null;
  const modelTags = project ? modelLabels.get(project.id) ?? EMPTY : EMPTY;

  return (
    <>
      <Review
        project={project}
        index={index}
        total={PROJECTS.length}
        reviewedCount={reviewed.size}
        tagger={session.tagger}
        modelTags={modelTags}
        onPrev={() => setIndex((i) => Math.max(0, i - 1))}
        onNext={() => setIndex((i) => Math.min(PROJECTS.length - 1, i + 1))}
      />
      {error && <div className="toast error">{error}</div>}
    </>
  );
}
