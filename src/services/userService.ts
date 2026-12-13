import { supabase } from '../lib/supabase';
import type { AppUser, AppUserInput, UserPermissions, UserRole } from '../types';

const USERS_STORAGE_KEY = 'rotaclientes_users_v1';

interface SupabaseUserRow {
  id: string;
  name: string;
  username: string;
  password: string;
  role: UserRole;
  active: boolean;
  permissions: Partial<UserPermissions> | null;
  created_at: string;
}

export function normalizePermissions(
  role: UserRole,
  raw?: Partial<UserPermissions> | null,
): UserPermissions {
  if (role === 'admin') {
    return {
      canAccessRoutes: true,
      canAccessDrivers: true,
    };
  }
  return {
    canAccessRoutes: Boolean(raw?.canAccessRoutes),
    canAccessDrivers: Boolean(raw?.canAccessDrivers),
  };
}

function getDefaultUsers(): AppUser[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'user-admin',
      name: 'Administrador',
      username: import.meta.env.VITE_ADMIN_USER?.trim() || 'admin',
      password: import.meta.env.VITE_ADMIN_PASSWORD?.trim() || 'admin',
      role: 'admin',
      active: true,
      permissions: { canAccessRoutes: true, canAccessDrivers: true },
      createdAt: now,
    },
    {
      id: 'user-motorista',
      name: 'Motorista Padrão',
      username: import.meta.env.VITE_DRIVER_USER?.trim() || 'motorista',
      password: import.meta.env.VITE_DRIVER_PASSWORD?.trim() || 'motorista',
      role: 'driver',
      active: true,
      permissions: { canAccessRoutes: false, canAccessDrivers: false },
      createdAt: now,
    },
    {
      id: 'user-vendedor',
      name: 'Vendedor Padrão',
      username: import.meta.env.VITE_SALESPERSON_USER?.trim() || 'vendedor',
      password: import.meta.env.VITE_SALESPERSON_PASSWORD?.trim() || 'vendedor',
      role: 'salesperson',
      active: true,
      permissions: { canAccessRoutes: false, canAccessDrivers: false },
      createdAt: now,
    },
  ];
}

function mapRowToUser(row: SupabaseUserRow): AppUser {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    password: row.password,
    role: row.role,
    active: row.active,
    permissions: normalizePermissions(row.role, row.permissions),
    createdAt: row.created_at,
  };
}

function normalizeLocalUser(raw: Partial<AppUser>): AppUser {
  const role: UserRole =
    raw.role === 'admin' || raw.role === 'driver' || raw.role === 'salesperson'
      ? raw.role
      : 'driver';
  return {
    id: raw.id ?? `user-${Date.now()}`,
    name: raw.name ?? 'Usuário',
    username: raw.username ?? 'usuario',
    password: raw.password ?? '',
    role,
    active: raw.active !== false,
    permissions: normalizePermissions(role, raw.permissions),
    createdAt: raw.createdAt ?? new Date().toISOString(),
  };
}

export function readLocalUsers(): AppUser[] {
  const raw = localStorage.getItem(USERS_STORAGE_KEY);
  if (!raw) {
    const defaults = getDefaultUsers();
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(defaults));
    return defaults;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<AppUser>[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const defaults = getDefaultUsers();
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }
    return parsed.map(normalizeLocalUser);
  } catch {
    const defaults = getDefaultUsers();
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(defaults));
    return defaults;
  }
}

function writeLocalUsers(users: AppUser[]): void {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

export async function listUsers(): Promise<AppUser[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('app_users')
      .select('*')
      .order('created_at', { ascending: true });

    if (!error && data) {
      return (data as SupabaseUserRow[]).map(mapRowToUser);
    }
  }

  return readLocalUsers();
}

export async function createUserRecord(input: AppUserInput): Promise<AppUser> {
  const cleanUsername = input.username.trim().toLowerCase();
  const cleanName = input.name.trim();
  const cleanPassword = input.password.trim();
  const cleanPermissions = normalizePermissions(input.role, input.permissions);

  if (!cleanName) throw new Error('Informe o nome do usuário.');
  if (!cleanUsername) throw new Error('Informe o login do usuário.');
  if (/\s/.test(cleanUsername)) {
    throw new Error('O login não pode conter espaços.');
  }
  if (!cleanPassword) throw new Error('Informe uma senha.');

  if (supabase) {
    const { data, error } = await supabase
      .from('app_users')
      .insert({
        name: cleanName,
        username: cleanUsername,
        password: cleanPassword,
        role: input.role,
        active: input.active,
        permissions: cleanPermissions,
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Já existe um usuário com este login.');
      }
      throw new Error(`Erro ao criar usuário: ${error.message}`);
    }
    return mapRowToUser(data as SupabaseUserRow);
  }

  const current = readLocalUsers();
  if (current.some((u) => u.username.toLowerCase() === cleanUsername)) {
    throw new Error('Já existe um usuário com este login.');
  }

  const newUser: AppUser = {
    id: crypto.randomUUID ? crypto.randomUUID() : `user-${Date.now()}`,
    name: cleanName,
    username: cleanUsername,
    password: cleanPassword,
    role: input.role,
    active: input.active,
    permissions: cleanPermissions,
    createdAt: new Date().toISOString(),
  };

  writeLocalUsers([...current, newUser]);
  return newUser;
}

export async function updateUserRecord(
  id: string,
  input: AppUserInput,
): Promise<AppUser> {
  const cleanUsername = input.username.trim().toLowerCase();
  const cleanName = input.name.trim();
  const cleanPassword = input.password.trim();
  const cleanPermissions = normalizePermissions(input.role, input.permissions);

  if (!cleanName) throw new Error('Informe o nome do usuário.');
  if (!cleanUsername) throw new Error('Informe o login do usuário.');
  if (/\s/.test(cleanUsername)) {
    throw new Error('O login não pode conter espaços.');
  }
  if (!cleanPassword) throw new Error('Informe uma senha.');

  if (supabase) {
    const { data, error } = await supabase
      .from('app_users')
      .update({
        name: cleanName,
        username: cleanUsername,
        password: cleanPassword,
        role: input.role,
        active: input.active,
        permissions: cleanPermissions,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Já existe outro usuário com este login.');
      }
      throw new Error(`Erro ao atualizar usuário: ${error.message}`);
    }
    return mapRowToUser(data as SupabaseUserRow);
  }

  const current = readLocalUsers();
  if (
    current.some(
      (u) => u.id !== id && u.username.toLowerCase() === cleanUsername,
    )
  ) {
    throw new Error('Já existe outro usuário com este login.');
  }

  let updated: AppUser | null = null;
  const next = current.map((user) => {
    if (user.id !== id) return user;
    updated = {
      ...user,
      name: cleanName,
      username: cleanUsername,
      password: cleanPassword,
      role: input.role,
      active: input.active,
      permissions: cleanPermissions,
    };
    return updated;
  });

  if (!updated) throw new Error('Usuário não encontrado.');
  writeLocalUsers(next);
  return updated;
}

export async function deleteUserRecord(id: string): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('app_users').delete().eq('id', id);
    if (error) {
      throw new Error(`Erro ao excluir usuário: ${error.message}`);
    }
    return;
  }

  const current = readLocalUsers();
  const target = current.find((u) => u.id === id);
  if (target?.role === 'admin') {
    const adminCount = current.filter((u) => u.role === 'admin').length;
    if (adminCount <= 1) {
      throw new Error('Não é possível excluir o único administrador do sistema.');
    }
  }

  writeLocalUsers(current.filter((u) => u.id !== id));
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'admin':
      return 'Administrador';
    case 'driver':
      return 'Motorista';
    case 'salesperson':
      return 'Vendedor';
  }
}
