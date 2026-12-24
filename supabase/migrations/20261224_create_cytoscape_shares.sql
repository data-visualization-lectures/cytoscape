-- Shares of the Cytoscape tool (cytoscape.dataviz.jp).
-- Rows are written only by the publish-cytoscape-share Edge Function
-- (dataviz-core, service role). The share page reads one row by id.

create table if not exists public.cytoscape_shares (
    id uuid primary key default gen_random_uuid(),
    title text not null,
    chart_config jsonb not null,
    created_by uuid null,
    created_at timestamptz not null default now(),
    source_project_id uuid null
);

-- One share per saved project: publishing again updates the same row,
-- so the share URL stays the same.
create unique index if not exists cytoscape_shares_source_project_id_key
    on public.cytoscape_shares (source_project_id)
    where source_project_id is not null;

alter table public.cytoscape_shares enable row level security;

-- Anyone with the link can read. There is no insert / update / delete
-- policy: clients cannot write.
drop policy if exists "cytoscape_shares_select_public" on public.cytoscape_shares;
create policy "cytoscape_shares_select_public"
    on public.cytoscape_shares
    for select
    using (true);
