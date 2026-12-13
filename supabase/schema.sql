-- Schema completo do RotaClientes para Supabase (já aplicado via migração)

create extension if not exists "pgcrypto";

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text not null,
  latitude double precision,
  longitude double precision,
  phone text,
  notes text,
  driver text,
  route text,
  salesperson text,
  photos jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_clients_name on public.clients (lower(name));
create index if not exists idx_clients_route on public.clients (lower(route));
create index if not exists idx_clients_driver on public.clients (lower(driver));

create table if not exists public.routes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.app_users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  username text not null unique,
  password text not null,
  role text not null check (role in ('admin', 'driver', 'salesperson')),
  active boolean not null default true,
  permissions jsonb not null default '{"canAccessRoutes": false, "canAccessDrivers": false}'::jsonb,
  created_at timestamptz not null default now()
);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.clients to anon, authenticated;
grant select, insert, update, delete on table public.routes to anon, authenticated;
grant select, insert, update, delete on table public.app_users to anon, authenticated;

alter table public.clients enable row level security;
alter table public.routes enable row level security;
alter table public.app_users enable row level security;

drop policy if exists "Acesso app clients" on public.clients;
create policy "Acesso app clients"
  on public.clients for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Acesso app routes" on public.routes;
create policy "Acesso app routes"
  on public.routes for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Acesso app users" on public.app_users;
create policy "Acesso app users"
  on public.app_users for all
  to anon, authenticated
  using (true)
  with check (true);

insert into public.app_users (name, username, password, role, active, permissions)
values
  ('Administrador', 'admin', 'admin', 'admin', true, '{"canAccessRoutes": true, "canAccessDrivers": true}'::jsonb),
  ('Motorista Padrão', 'motorista', 'motorista', 'driver', true, '{"canAccessRoutes": false, "canAccessDrivers": false}'::jsonb),
  ('Vendedor Padrão', 'vendedor', 'vendedor', 'salesperson', true, '{"canAccessRoutes": false, "canAccessDrivers": false}'::jsonb)
on conflict (username) do nothing;

insert into public.routes (name)
values
  ('Rota Centro'),
  ('Rota Jardins')
on conflict (name) do nothing;
