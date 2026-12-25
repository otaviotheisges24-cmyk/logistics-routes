-- Schema completo do RotaClientes para Supabase (com criptografia bcrypt + RPCs seguras LGPD)

create extension if not exists pgcrypto with schema extensions;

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
  exchanges jsonb not null default '[]'::jsonb,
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
  password_hash text not null,
  role text not null check (role in ('admin', 'driver', 'salesperson')),
  active boolean not null default true,
  permissions jsonb not null default '{"canAccessRoutes": false, "canAccessDrivers": false}'::jsonb,
  created_at timestamptz not null default now()
);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.clients to anon, authenticated;
grant select, insert, update, delete on table public.routes to anon, authenticated;

-- app_users não pode ser lida diretamente via API REST (somente via funções RPC seguras)
revoke all on table public.app_users from anon, authenticated;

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

create or replace function public.login_app_user(p_username text, p_password text)
returns table (id uuid, name text, username text, role text, active boolean, permissions jsonb, created_at timestamptz)
language plpgsql security definer set search_path = public, extensions as $$
begin
  return query
  select u.id, u.name, u.username, u.role, u.active, u.permissions, u.created_at
  from public.app_users u
  where lower(u.username) = lower(trim(p_username))
    and u.password_hash = extensions.crypt(p_password, u.password_hash)
  limit 1;
end;
$$;

create or replace function public.get_app_user_by_id(p_user_id uuid)
returns table (id uuid, name text, username text, role text, active boolean, permissions jsonb, created_at timestamptz)
language sql security definer set search_path = public as $$
  select u.id, u.name, u.username, u.role, u.active, u.permissions, u.created_at
  from public.app_users u
  where u.id = p_user_id
  limit 1;
$$;

create or replace function public.list_app_users_safe()
returns table (id uuid, name text, username text, role text, active boolean, permissions jsonb, created_at timestamptz)
language sql security definer set search_path = public as $$
  select u.id, u.name, u.username, u.role, u.active, u.permissions, u.created_at
  from public.app_users u
  order by u.created_at asc;
$$;

create or replace function public.create_app_user(
  p_name text, p_username text, p_password text, p_role text, p_active boolean, p_permissions jsonb
)
returns table (id uuid, name text, username text, role text, active boolean, permissions jsonb, created_at timestamptz)
language plpgsql security definer set search_path = public, extensions as $$
declare v_id uuid;
begin
  if trim(coalesce(p_password, '')) = '' then raise exception 'Informe uma senha.'; end if;
  insert into public.app_users (name, username, password_hash, role, active, permissions)
  values (
    trim(p_name), lower(trim(p_username)), extensions.crypt(p_password, extensions.gen_salt('bf', 10)),
    p_role, coalesce(p_active, true), coalesce(p_permissions, '{"canAccessRoutes": false, "canAccessDrivers": false}'::jsonb)
  )
  returning public.app_users.id into v_id;
  return query select u.id, u.name, u.username, u.role, u.active, u.permissions, u.created_at from public.app_users u where u.id = v_id;
end;
$$;

create or replace function public.update_app_user(
  p_id uuid, p_name text, p_username text, p_password text, p_role text, p_active boolean, p_permissions jsonb
)
returns table (id uuid, name text, username text, role text, active boolean, permissions jsonb, created_at timestamptz)
language plpgsql security definer set search_path = public, extensions as $$
begin
  update public.app_users set
    name = trim(p_name),
    username = lower(trim(p_username)),
    password_hash = case when trim(coalesce(p_password, '')) <> '' then extensions.crypt(p_password, extensions.gen_salt('bf', 10)) else password_hash end,
    role = p_role,
    active = coalesce(p_active, true),
    permissions = coalesce(p_permissions, '{"canAccessRoutes": false, "canAccessDrivers": false}'::jsonb)
  where public.app_users.id = p_id;
  return query select u.id, u.name, u.username, u.role, u.active, u.permissions, u.created_at from public.app_users u where u.id = p_id;
end;
$$;

create or replace function public.delete_app_user(p_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare v_role text; v_admin_count int;
begin
  select role into v_role from public.app_users where id = p_id;
  if v_role = 'admin' then
    select count(*) into v_admin_count from public.app_users where role = 'admin';
    if v_admin_count <= 1 then raise exception 'Não é possível excluir o único administrador do sistema.'; end if;
  end if;
  delete from public.app_users where id = p_id;
end;
$$;

grant execute on function public.login_app_user(text, text) to anon, authenticated;
grant execute on function public.get_app_user_by_id(uuid) to anon, authenticated;
grant execute on function public.list_app_users_safe() to anon, authenticated;
grant execute on function public.create_app_user(text, text, text, text, boolean, jsonb) to anon, authenticated;
grant execute on function public.update_app_user(uuid, text, text, text, text, boolean, jsonb) to anon, authenticated;
grant execute on function public.delete_app_user(uuid) to anon, authenticated;
