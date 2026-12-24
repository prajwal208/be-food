create table public.grocery_items (
  id uuid primary key default gen_random_uuid(),
  user_id text not null check (user_id <> ''), -- Firebase Authentication UID
  name text not null check (btrim(name) <> ''),
  quantity numeric not null check (quantity > 0),
  unit text not null check (btrim(unit) <> ''),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index grocery_items_user_created_idx
  on public.grocery_items (user_id, created_at desc);

-- Only the backend (service_role) may touch this table. RLS with no policies
-- blocks Supabase's public API roles.
alter table public.grocery_items enable row level security;
revoke all on public.grocery_items from anon, authenticated;
grant select, insert, delete on public.grocery_items to service_role;
