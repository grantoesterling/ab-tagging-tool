/**
 * Root client app: session state, view routing (queue | grid | categories), Supabase sync.
 * See AGENTS.md — "App state", "Views", "File map".
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AppShell } from "./AppShell";
import { CategoriesView } from "./CategoriesView";
import { GridView } from "./GridView";
import { Landing } from "./Landing";
import { QueueMeta, Review } from "./Review";
import { PROJECTS } from "./projects";
import { TAGS } from "./tags";
import type { View } from "./views";
import {
  bulkAddTag,
  commitReview,
  fetchCategories,
  fetchHumanLabels,
  fetchModelLabels,
  fetchReviewedIds,
} from "./db";

const NAME_KEY = "ab-tagger-name";
const VOCAB = new Set<string>(TAGS);
const EMPTY: ReadonlySet<string> = new Set<string>();

function errMsg(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export function App() {
  const [mounted, setMounted] = useState(false);
  const [tagger, setTagger] = useState<string | null>(null);
  const [view, setView] = useState<View>("queue");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [reviewed, setReviewed] = useState<Set<string>>(new Set());
  const [modelLabels, setModelLabels] = useState<Map<string, Set<string>>>(new Map());
  const [humanLabels, setHumanLabels] = useState<Map<string, Set<string>>>(new Map());
  const [categories, setCategories] = useState<Map<string, Set<string>> | null>(null);
  const [categoriesLoading, setCategoriesLoading] = useState(false);

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const indexRef = useRef(index);
  indexRef.current = index;
  const humanLabelsRef = useRef(humanLabels);
  humanLabelsRef.current = humanLabels;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  useEffect(() => setMounted(true), []);

  const project = tagger && index < PROJECTS.length ? PROJECTS[index] : null;
  const projectId = project?.id;

  const refreshCategories = useCallback(async () => {
    setCategoriesLoading(true);
    try {
      setCategories(await fetchCategories());
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  const start = useCallback(async (name: string) => {
    setLoading(true);
    setError(null);
    try {
      const [reviewedIds, model, human] = await Promise.all([
        fetchReviewedIds(name),
        fetchModelLabels(),
        fetchHumanLabels(name),
      ]);
      setReviewed(reviewedIds);
      setModelLabels(model);
      setHumanLabels(human);
      const firstUnreviewed = PROJECTS.findIndex((p) => !reviewedIds.has(p.id));
      setIndex(firstUnreviewed === -1 ? PROJECTS.length : firstUnreviewed);
      setTagger(name);
      localStorage.setItem(NAME_KEY, name);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (view === "categories" && tagger) void refreshCategories();
  }, [view, tagger, refreshCategories]);

  useEffect(() => {
    if (!tagger || !projectId) {
      setSelected(new Set());
      return;
    }
    if (reviewed.has(projectId)) {
      setSelected(new Set(humanLabels.get(projectId) ?? []));
    } else {
      const model = modelLabels.get(projectId);
      setSelected(new Set([...(model ?? [])].filter((t) => VOCAB.has(t))));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, tagger]);

  const toggle = useCallback((tag: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      return next;
    });
  }, []);

  const save = useCallback(() => {
    if (!tagger) return;
    const i = indexRef.current;
    const p = PROJECTS[i];
    if (!p) return;

    const id = p.id;
    const existing = humanLabelsRef.current.get(id) ?? EMPTY;
    const sel = new Set(selectedRef.current);

    setHumanLabels((prev) => new Map(prev).set(id, sel));
    setReviewed((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
    setIndex(Math.min(PROJECTS.length, i + 1));

    void commitReview(tagger, id, sel, new Set(existing)).catch((err) =>
      setError(`Save failed for "${p.name}": ${errMsg(err)}`),
    );
  }, [tagger]);

  const skip = useCallback(() => {
    if (!tagger) return;
    const i = indexRef.current;
    const p = PROJECTS[i];
    if (!p) return;

    const id = p.id;
    const existing = new Set(humanLabelsRef.current.get(id) ?? EMPTY);

    setReviewed((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
    setIndex(Math.min(PROJECTS.length, i + 1));

    void commitReview(tagger, id, existing, existing).catch((err) =>
      setError(`Skip failed for "${p.name}": ${errMsg(err)}`),
    );
  }, [tagger]);

  const prev = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  const applyBulkTag = useCallback(
    async (projectIds: string[], tag: string) => {
      if (!tagger) return;
      await bulkAddTag(tagger, projectIds, tag);
      setHumanLabels((prev) => {
        const next = new Map(prev);
        for (const id of projectIds) {
          const tags = new Set(next.get(id) ?? []);
          tags.add(tag);
          next.set(id, tags);
        }
        return next;
      });
      setReviewed((prev) => {
        const next = new Set(prev);
        for (const id of projectIds) next.add(id);
        return next;
      });
      if (categories) {
        setCategories((prev) => {
          if (!prev) return prev;
          const next = new Map(prev);
          const set = new Set(next.get(tag) ?? []);
          for (const id of projectIds) set.add(id);
          next.set(tag, set);
          return next;
        });
      }
    },
    [tagger, categories],
  );

  useEffect(() => {
    if (!tagger || !project || view !== "queue") return;
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (e.key >= "1" && e.key <= "8") {
        const n = Number(e.key) - 1;
        if (n < TAGS.length) {
          e.preventDefault();
          toggle(TAGS[n]);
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
  }, [tagger, project, view, toggle, save, skip, prev]);

  if (!mounted) return null;

  if (!tagger) {
    return (
      <>
        <Landing initialName={localStorage.getItem(NAME_KEY) ?? ""} onStart={start} />
        {loading && (
          <div className="fixed bottom-4 left-1/2 max-w-[80vw] -translate-x-1/2 rounded-md border border-line bg-panel px-3.5 py-2.5">
            Loading your progress…
          </div>
        )}
        {error && (
          <div className="fixed bottom-4 left-1/2 max-w-[80vw] -translate-x-1/2 rounded-md border border-error bg-panel px-3.5 py-2.5 text-error-fg">
            {error}
          </div>
        )}
      </>
    );
  }

  const queueMeta =
    view === "queue" && project ? (
      <QueueMeta
        index={index}
        total={PROJECTS.length}
        reviewedCount={reviewed.size}
        alreadyReviewed={reviewed.has(project.id)}
      />
    ) : view === "queue" ? (
      <span>{reviewed.size} / {PROJECTS.length} reviewed</span>
    ) : null;

  return (
    <>
      <AppShell tagger={tagger} view={view} onViewChange={setView} meta={queueMeta}>
        {view === "queue" && project && (
          <Review
            key={project.id}
            project={project}
            index={index}
            selected={selected}
            modelTags={(modelLabels.get(project.id) ?? EMPTY) as Set<string>}
            onToggle={toggle}
            onSave={save}
            onSkip={skip}
            onPrev={prev}
          />
        )}

        {view === "queue" && !project && (
          <div className="grid h-full place-items-center text-center">
            <div>
              <h1>All caught up</h1>
              <p className="text-muted">
                {tagger}: {reviewed.size} / {PROJECTS.length} reviewed.
              </p>
              <button type="button" onClick={prev}>
                ← Review the last one
              </button>
            </div>
          </div>
        )}

        {view === "grid" && (
          <GridView
            projects={PROJECTS}
            reviewed={reviewed}
            humanLabels={humanLabels}
            onApplyTag={async (ids, tag) => {
              try {
                await applyBulkTag(ids, tag);
              } catch (err) {
                setError(`Bulk tag failed: ${errMsg(err)}`);
                throw err;
              }
            }}
          />
        )}

        {view === "categories" && (
          <CategoriesView
            categories={categories}
            loading={categoriesLoading}
            onRefresh={() => void refreshCategories()}
          />
        )}
      </AppShell>
      {error && (
        <div className="fixed bottom-4 left-1/2 z-10 flex max-w-[80vw] -translate-x-1/2 items-center gap-2.5 rounded-md border border-error bg-panel px-3.5 py-2.5 text-error-fg">
          {error}
          <button
            type="button"
            className="border border-current bg-transparent px-2 py-0.5 text-base leading-none text-inherit"
            onClick={() => setError(null)}
          >
            ×
          </button>
        </div>
      )}
    </>
  );
}
