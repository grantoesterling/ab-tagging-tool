// View ids for top-nav tabs. Add a view: extend this + AppShell + App.tsx switch.
export type View = "queue" | "grid" | "categories";

export const VIEWS: { id: View; label: string }[] = [
  { id: "queue", label: "Queue" },
  { id: "grid", label: "Grid" },
  { id: "categories", label: "Categories" },
];
