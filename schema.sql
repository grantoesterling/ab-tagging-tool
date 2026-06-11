-- AB internal tagging tool schema.
-- Agent docs: AGENTS.md (data model, invariants, export query).
-- Two tables only. Projects live in src/data/projects.json, never here.
-- RLS stays OFF for this throwaway tool (see README "Security").

create table if not exists labels (
  project_id text not null,
  tag        text not null,
  tagger     text not null,          -- person's name; 'model' for seeded old suggestions
  primary key (project_id, tag, tagger)
);

create table if not exists reviews (  -- a person committed this project, even with zero tags
  project_id text not null,
  tagger     text not null,
  primary key (project_id, tagger)
);

-- Helpful for per-tagger resume + export grouping.
create index if not exists labels_tagger_idx on labels (tagger);
create index if not exists reviews_tagger_idx on reviews (tagger);

-- Export (human labels only). Run from the SQL editor or via the in-app Export button:
-- select json_object_agg(tag, ids) from (
--   select tag, array_agg(distinct project_id) as ids
--   from labels where tagger <> 'model'
--   group by tag
-- ) t;
