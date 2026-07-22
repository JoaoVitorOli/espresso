create table if not exists public.workspaces (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default '',
  position double precision not null,
  created_at timestamptz not null,
  updated_at timestamptz not null
);

create index if not exists idx_workspaces_user_id on public.workspaces (user_id);

create table if not exists public.pages (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  title text not null default '',
  content text not null default '{}',
  position double precision not null,
  icon_emoji text,
  icon_image_url text,
  banner_url text,
  banner_position_y double precision,
  created_at timestamptz not null,
  updated_at timestamptz not null
);

create index if not exists idx_pages_user_id on public.pages (user_id);
create index if not exists idx_pages_workspace_id on public.pages (workspace_id);

alter table public.workspaces enable row level security;
alter table public.pages enable row level security;

create policy "workspaces_select_own" on public.workspaces
  for select using (auth.uid() = user_id);
create policy "workspaces_insert_own" on public.workspaces
  for insert with check (auth.uid() = user_id);
create policy "workspaces_update_own" on public.workspaces
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "workspaces_delete_own" on public.workspaces
  for delete using (auth.uid() = user_id);

create policy "pages_select_own" on public.pages
  for select using (auth.uid() = user_id);
create policy "pages_insert_own" on public.pages
  for insert with check (auth.uid() = user_id);
create policy "pages_update_own" on public.pages
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "pages_delete_own" on public.pages
  for delete using (auth.uid() = user_id);
