import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { AuthSession, UserPermissions, UserRole } from '../types';
import {
  hashPasswordLocal,
  normalizePermissions,
  readLocalStoredUsers,
} from './userService';

const SESSION_STORAGE_KEY = 'rotaclientes_session_v1';

interface SupabaseSafeUserRow {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  active: boolean;
  permissions: Partial<UserPermissions> | null;
}

export async function restoreSession(): Promise<AuthSession | null> {
  const raw = localStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (!parsed.userId) return null;

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('get_app_user_by_id', {
        p_user_id: parsed.userId,
      });

      const user = (Array.isArray(data) ? data[0] : data) as
        | SupabaseSafeUserRow
        | undefined;

      if (error || !user || !user.active) {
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

    const users = await readLocalStoredUsers();
    const matched = users.find((u) => u.id === parsed.userId);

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
    const { data, error } = await supabase.rpc('login_app_user', {
      p_username: cleanUser,
      p_password: password,
    });

    if (error) {
      throw new Error(`Erro ao conectar no servidor: ${error.message}`);
    }

    const matched = (Array.isArray(data) ? data[0] : data) as
      | SupabaseSafeUserRow
      | undefined;

    if (!matched) {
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

  const users = await readLocalStoredUsers();
  const attemptedHash = await hashPasswordLocal(password);
  const matched = users.find(
    (u) =>
      u.username.toLowerCase() === cleanUser &&
      u.passwordHash === attemptedHash,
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
