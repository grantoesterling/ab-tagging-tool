import { PROJECTS } from "./projects";
import { TAGS } from "./tags";

// Phase 1: empty review screen reading one hardcoded sample project.
// No Supabase wiring, keyboard, or save logic yet — those land in later phases.
export function App() {
  const project = PROJECTS[0];

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">AB Tagging</div>
        <div className="progress">phase 1 · scaffold</div>
      </header>

      <main className="review">
        <section className="images">
          <div className="meta">
            <h1>{project.name}</h1>
            <p>{project.artist}</p>
          </div>
          <div className="grid">
            {project.sampleImageUrls.map((url, i) => (
              <img key={i} src={url} alt={`${project.name} sample ${i + 1}`} loading="lazy" />
            ))}
          </div>
        </section>

        <aside className="tags">
          <ul>
            {TAGS.map((tag, i) => (
              <li key={tag}>
                <span className="key">{i + 1}</span>
                <span className="label">{tag}</span>
              </li>
            ))}
          </ul>
        </aside>
      </main>
    </div>
  );
}
