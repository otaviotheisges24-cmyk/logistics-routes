import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { AuthSession, UserPermissions, UserRole } from '../types';
import { normalizePermissions, readLocalUsers } from './userService';

const SESSION_STORAGE_KEY = 'rotaclientes_session_v1';

interface SupabaseUserRow {
  id: string;
  name: string;
  username: string;
  password: string;
  role: UserRole;
  active: boolean;
  permissions: Partial<UserPermissions> | null;
}

export async function restoreSession(): Promise<AuthSession | null> {
  const raw = localStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (!parsed.username && !parsed.userId) return null;

    if (isSupabaseConfigured && supabase) {
      let query = supabase.from('app_users').select('*');
      if (parsed.username) {
        query = query.ilike('username', parsed.username);
      } else if (parsed.userId) {
        query = query.eq('id', parsed.userId);
      }

      const { data, error } = await query.maybeSingle();
      if (error || !data) {
        localStorage.removeItem(SESSION_STORAGE_KEY);
        return null;
      }

      const user = data as SupabaseUserRow;
      if (!user.active) {
        localStorage.removeItem(SESSION_STORAGE_KEY);
        return null;
      }

      const freshSession: AuthSession = {
        mode: 'supabase',
        userId: user.id,
        role: user.role,
        driverName: user.name,
        username: user.username,
        permissions: normalizePermissions(user.role, user.permissions),
      };
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(freshSession));
      return freshSession;
    }

    const users = readLocalUsers();
    const matched = users.find(
      (u) =>
        (parsed.userId && u.id === parsed.userId) ||
        (parsed.username &&
          u.username.toLowerCase() === parsed.username.toLowerCase()),
    );

    if (!matched || !matched.active) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }

    return {
      mode: 'local',
      userId: matched.id,
      role: matched.role,
      driverName: matched.name,
      username: matched.username,
      permissions: matched.permissions,
    };
  } catch {
    return null;
  }
}

export async function signInWithCredentials(
  username: string,
  password: string,
): Promise<AuthSession> {
  const cleanUser = username.trim().toLowerCase();

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('app_users')
      .select('*')
      .ilike('username', cleanUser)
      .maybeSingle();

    if (error) {
      throw new Error(`Erro ao conectar no Supabase: ${error.message}`);
    }

    const matched = data as SupabaseUserRow | null;
    if (!matched || matched.password !== password) {
      throw new Error('Login ou senha incorretos.');
    }

    if (!matched.active) {
      throw new Error('Este login está desativado. Contate o administrador.');
    }

    const session: AuthSession = {
      mode: 'supabase',
      userId: matched.id,
      role: matched.role,
      driverName: matched.name,
      username: matched.username,
      permissions: normalizePermissions(matched.role, matched.permissions),
    };

    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    return session;
  }

  const users = readLocalUsers();
  const matched = users.find(
    (u) => u.username.toLowerCase() === cleanUser && u.password === password,
  );

  if (!matched) {
    throw new Error('Login ou senha incorretos.');
  }

  if (!matched.active) {
    throw new Error('Este login está desativado. Contate o administrador.');
  }

  const session: AuthSession = {
    mode: 'local',
    userId: matched.id,
    role: matched.role,
    driverName: matched.name,
    username: matched.username,
    permissions: matched.permissions,
  };

  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  return session;
}

export async function signOut(): Promise<void> {
  localStorage.removeItem(SESSION_STORAGE_KEY);
}
