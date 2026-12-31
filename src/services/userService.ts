import { supabase } from '../lib/supabase';
import type { AppUser, AppUserInput, UserPermissions, UserRole } from '../types';

const USERS_STORAGE_KEY = 'rotaclientes_users_v2';

interface SupabaseSafeUserRow {
  id: string;
  name: string;
  username: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  active: boolean;
  permissions: Partial<UserPermissions> | null;
  created_at: string;
}

interface StoredLocalUser extends AppUser {
  passwordHash: string;
}

export const ALL_PERMISSIONS_TRUE: UserPermissions = {
  canCreateClient: true,
  canEditClient: true,
  canDeleteClient: true,
  canAddBonus: true,
  canAccessRoutes: true,
  canCreateRoute: true,
  canEditRoute: true,
  canDeleteRoute: true,
  canAccessDrivers: true,
  canCreateDriver: true,
  canEditDriver: true,
  canDeleteDriver: true,
  canAccessUsers: true,
  canCreateUser: true,
  canEditUser: true,
  canDeleteUser: true,
};

export const DEFAULT_NON_ADMIN_PERMISSIONS: UserPermissions = {
  canCreateClient: true,
  canEditClient: true,
  canDeleteClient: false,
  canAddBonus: false,
  canAccessRoutes: false,
  canCreateRoute: false,
  canEditRoute: false,
  canDeleteRoute: false,
  canAccessDrivers: false,
  canCreateDriver: false,
  canEditDriver: false,
  canDeleteDriver: false,
  canAccessUsers: false,
  canCreateUser: false,
  canEditUser: false,
  canDeleteUser: false,
};

export function normalizePermissions(
  role: UserRole,
  raw?: Partial<UserPermissions> | null,
  username?: string,
): UserPermissions {
  // O usuário 'admin' principal sempre mantém acesso total para nunca perder controle
  if (username && username.trim().toLowerCase() === 'admin') {
    return { ...ALL_PERMISSIONS_TRUE };
  }

  // Se for admin sem permissões explícitas gravadas ainda, libera tudo por padrão
  if (role === 'admin' && (!raw || Object.keys(raw).length === 0)) {
    return { ...ALL_PERMISSIONS_TRUE };
  }

  const base =
    role === 'admin' ? ALL_PERMISSIONS_TRUE : DEFAULT_NON_ADMIN_PERMISSIONS;

  return {
    canCreateClient:
      raw?.canCreateClient !== undefined
        ? Boolean(raw.canCreateClient)
        : base.canCreateClient,
    canEditClient:
      raw?.canEditClient !== undefined
        ? Boolean(raw.canEditClient)
        : base.canEditClient,
    canDeleteClient:
      raw?.canDeleteClient !== undefined
        ? Boolean(raw.canDeleteClient)
        : base.canDeleteClient,
    canAddBonus:
      raw?.canAddBonus !== undefined
        ? Boolean(raw.canAddBonus)
        : base.canAddBonus,
    canAccessRoutes:
      raw?.canAccessRoutes !== undefined
        ? Boolean(raw.canAccessRoutes)
        : base.canAccessRoutes,
    canCreateRoute:
      raw?.canCreateRoute !== undefined
        ? Boolean(raw.canCreateRoute)
        : base.canCreateRoute,
    canEditRoute:
      raw?.canEditRoute !== undefined
        ? Boolean(raw.canEditRoute)
        : base.canEditRoute,
    canDeleteRoute:
      raw?.canDeleteRoute !== undefined
        ? Boolean(raw.canDeleteRoute)
        : base.canDeleteRoute,
    canAccessDrivers:
      raw?.canAccessDrivers !== undefined
        ? Boolean(raw.canAccessDrivers)
        : base.canAccessDrivers,
    canCreateDriver:
      raw?.canCreateDriver !== undefined
        ? Boolean(raw.canCreateDriver)
        : base.canCreateDriver,
    canEditDriver:
      raw?.canEditDriver !== undefined
        ? Boolean(raw.canEditDriver)
        : base.canEditDriver,
    canDeleteDriver:
      raw?.canDeleteDriver !== undefined
        ? Boolean(raw.canDeleteDriver)
        : base.canDeleteDriver,
    canAccessUsers:
      raw?.canAccessUsers !== undefined
        ? Boolean(raw.canAccessUsers)
        : base.canAccessUsers,
    canCreateUser:
      raw?.canCreateUser !== undefined
        ? Boolean(raw.canCreateUser)
        : base.canCreateUser,
    canEditUser:
      raw?.canEditUser !== undefined
        ? Boolean(raw.canEditUser)
        : base.canEditUser,
    canDeleteUser:
      raw?.canDeleteUser !== undefined
        ? Boolean(raw.canDeleteUser)
        : base.canDeleteUser,
  };
}

export async function hashPasswordLocal(plain: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`rotaclientes::${plain}`);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return btoa(plain);
}

function mapRowToSafeUser(row: SupabaseSafeUserRow): AppUser {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    email: row.email ?? '',
    phone: row.phone ?? '',
    role: row.role,
    active: row.active,
    permissions: normalizePermissions(row.role, row.permissions, row.username),
    createdAt: row.created_at,
  };
}

function stripLocalHash(user: StoredLocalUser): AppUser {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email ?? '',
    phone: user.phone ?? '',
    role: user.role,
    active: user.active,
    permissions: normalizePermissions(user.role, user.permissions, user.username),
    createdAt: user.createdAt,
  };
}

async function getDefaultLocalUsers(): Promise<StoredLocalUser[]> {
  const now = new Date().toISOString();
  const [adminHash, driverHash, salesHash] = await Promise.all([
    hashPasswordLocal(import.meta.env.VITE_ADMIN_PASSWORD?.trim() || 'admin'),
    hashPasswordLocal(import.meta.env.VITE_DRIVER_PASSWORD?.trim() || 'motorista'),
    hashPasswordLocal(
      import.meta.env.VITE_SALESPERSON_PASSWORD?.trim() || 'vendedor',
    ),
  ]);

  return [
    {
      id: 'user-admin',
      name: 'Administrador',
      username: import.meta.env.VITE_ADMIN_USER?.trim() || 'admin',
      email: '',
      phone: '',
      passwordHash: adminHash,
      role: 'admin',
      active: true,
      permissions: { ...ALL_PERMISSIONS_TRUE },
      createdAt: now,
    },
    {
      id: 'user-motorista',
      name: 'Motorista Padrão',
      username: import.meta.env.VITE_DRIVER_USER?.trim() || 'motorista',
      email: '',
      phone: '',
      passwordHash: driverHash,
      role: 'driver',
      active: true,
      permissions: { ...DEFAULT_NON_ADMIN_PERMISSIONS },
      createdAt: now,
    },
    {
      id: 'user-vendedor',
      name: 'Vendedor Padrão',
      username: import.meta.env.VITE_SALESPERSON_USER?.trim() || 'vendedor',
      email: '',
      phone: '',
      passwordHash: salesHash,
      role: 'salesperson',
      active: true,
      permissions: { ...DEFAULT_NON_ADMIN_PERMISSIONS },
      createdAt: now,
    },
  ];
}

export async function readLocalStoredUsers(): Promise<StoredLocalUser[]> {
  const raw = localStorage.getItem(USERS_STORAGE_KEY);
  if (!raw) {
    const defaults = await getDefaultLocalUsers();
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(defaults));
    return defaults;
  }
  try {
    const parsed = JSON.parse(raw) as StoredLocalUser[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const defaults = await getDefaultLocalUsers();
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }
    return parsed.map((u) => ({
      ...u,
      email: u.email ?? '',
      phone: u.phone ?? '',
    }));
  } catch {
    const defaults = await getDefaultLocalUsers();
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(defaults));
    return defaults;
  }
}

export function writeLocalStoredUsers(users: StoredLocalUser[]): void {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

export async function listUsers(): Promise<AppUser[]> {
  if (supabase) {
    const { data, error } = await supabase.rpc('list_app_users_safe');
    if (error) {
      throw new Error(`Erro ao carregar usuários: ${error.message}`);
    }
    return ((data ?? []) as SupabaseSafeUserRow[]).map(mapRowToSafeUser);
  }

  const stored = await readLocalStoredUsers();
  return stored.map(stripLocalHash);
}

export async function createUserRecord(input: AppUserInput): Promise<AppUser> {
  const cleanUsername = input.username.trim().toLowerCase();
  const cleanName = input.name.trim();
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanPhone = input.phone.trim();
  const cleanPassword = (input.password ?? '').trim();
  const cleanPermissions = normalizePermissions(
    input.role,
    input.permissions,
    cleanUsername,
  );

  if (!cleanName) throw new Error('Informe o nome do usuário.');
  if (!cleanUsername) throw new Error('Informe o login do usuário.');
  if (/\s/.test(cleanUsername)) {
    throw new Error('O login não pode conter espaços.');
  }
  if (cleanPassword.length < 4) {
    throw new Error('A senha deve ter pelo menos 4 caracteres.');
  }

  if (supabase) {
    const { data, error } = await supabase.rpc('create_app_user', {
      p_name: cleanName,
      p_username: cleanUsername,
      p_password: cleanPassword,
      p_role: input.role,
      p_active: input.active,
      p_permissions: cleanPermissions,
      p_email: cleanEmail || null,
      p_phone: cleanPhone || null,
    });

    if (error) {
      if (error.code === '23505') {
        throw new Error('Já existe um usuário com este login.');
      }
      throw new Error(`Erro ao criar usuário: ${error.message}`);
    }

    const row = Array.isArray(data) ? data[0] : data;
    return mapRowToSafeUser(row as SupabaseSafeUserRow);
  }

  const current = await readLocalStoredUsers();
  if (current.some((u) => u.username.toLowerCase() === cleanUsername)) {
    throw new Error('Já existe um usuário com este login.');
  }

  const passwordHash = await hashPasswordLocal(cleanPassword);
  const newUser: StoredLocalUser = {
    id: crypto.randomUUID ? crypto.randomUUID() : `user-${Date.now()}`,
    name: cleanName,
    username: cleanUsername,
    email: cleanEmail,
    phone: cleanPhone,
    passwordHash,
    role: input.role,
    active: input.active,
    permissions: cleanPermissions,
    createdAt: new Date().toISOString(),
  };

  writeLocalStoredUsers([...current, newUser]);
  return stripLocalHash(newUser);
}

export async function updateUserRecord(
  id: string,
  input: AppUserInput,
): Promise<AppUser> {
  const cleanUsername = input.username.trim().toLowerCase();
  const cleanName = input.name.trim();
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanPhone = input.phone.trim();
  const cleanPassword = (input.password ?? '').trim();
  const cleanPermissions = normalizePermissions(
    input.role,
    input.permissions,
    cleanUsername,
  );

  if (!cleanName) throw new Error('Informe o nome do usuário.');
  if (!cleanUsername) throw new Error('Informe o login do usuário.');
  if (/\s/.test(cleanUsername)) {
    throw new Error('O login não pode conter espaços.');
  }
  if (cleanPassword && cleanPassword.length < 4) {
    throw new Error('A nova senha deve ter pelo menos 4 caracteres.');
  }

  if (supabase) {
    const { data, error } = await supabase.rpc('update_app_user', {
      p_id: id,
      p_name: cleanName,
      p_username: cleanUsername,
      p_password: cleanPassword,
      p_role: input.role,
      p_active: input.active,
      p_permissions: cleanPermissions,
      p_email: cleanEmail || null,
      p_phone: cleanPhone || null,
    });

    if (error) {
      if (error.code === '23505') {
        throw new Error('Já existe outro usuário com este login.');
      }
      throw new Error(`Erro ao atualizar usuário: ${error.message}`);
    }

    const row = Array.isArray(data) ? data[0] : data;
    return mapRowToSafeUser(row as SupabaseSafeUserRow);
  }

  const current = await readLocalStoredUsers();
  if (
    current.some(
      (u) => u.id !== id && u.username.toLowerCase() === cleanUsername,
    )
  ) {
    throw new Error('Já existe outro usuário com este login.');
  }

  const nextPasswordHash = cleanPassword
    ? await hashPasswordLocal(cleanPassword)
    : null;

  let updated: StoredLocalUser | null = null;
  const next = current.map((user) => {
    if (user.id !== id) return user;
    updated = {
      ...user,
      name: cleanName,
      username: cleanUsername,
      email: cleanEmail,
      phone: cleanPhone,
      passwordHash: nextPasswordHash ?? user.passwordHash,
      role: input.role,
      active: input.active,
      permissions: cleanPermissions,
    };
    return updated;
  });

  if (!updated) throw new Error('Usuário não encontrado.');
  writeLocalStoredUsers(next);
  return stripLocalHash(updated);
}

export async function deleteUserRecord(id: string): Promise<void> {
  if (supabase) {
    const { error } = await supabase.rpc('delete_app_user', { p_id: id });
    if (error) {
      throw new Error(error.message || 'Erro ao excluir usuário.');
    }
    return;
  }

  const current = await readLocalStoredUsers();
  const target = current.find((u) => u.id === id);
  if (target?.role === 'admin') {
    const adminCount = current.filter((u) => u.role === 'admin').length;
    if (adminCount <= 1) {
      throw new Error('Não é possível excluir o único administrador do sistema.');
    }
  }

  writeLocalStoredUsers(current.filter((u) => u.id !== id));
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
