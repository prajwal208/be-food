create table public.grocery_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (btrim(name) <> ''),
  quantity numeric not null check (quantity > 0),
  unit text not null check (btrim(unit) <> ''),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index grocery_items_user_created_idx
  on public.grocery_items (user_id, created_at desc);

-- Signed-in users can only reach their own rows; anonymous requests get nothing.
alter table public.grocery_items enable row level security;

create policy "Users read their own items" on public.grocery_items
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add their own items" on public.grocery_items
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users delete their own items" on public.grocery_items
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Column-level insert keeps id and timestamps server-generated.
revoke all on public.grocery_items from anon, authenticated;
grant select, delete on public.grocery_items to authenticated;
grant insert (user_id, name, quantity, unit, notes) on public.grocery_items to authenticated;
grant select on public.grocery_items to service_role; -- /health/db
