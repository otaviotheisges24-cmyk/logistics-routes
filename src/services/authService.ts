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

/**
 * Etapa 1: Solicita apenas o usuário e envia código de 6 dígitos por e-mail via Edge Function.
 */
export async function requestPasswordResetCode(
  username: string,
): Promise<{ maskedEmail: string }> {
  const cleanUser = username.trim().toLowerCase();
  if (!cleanUser) {
    throw new Error('Informe o seu usuário (login).');
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Envio de código por e-mail requer o modo nuvem (Supabase) configurado.',
    );
  }

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

  const response = await fetch(
    `${supabaseUrl}/functions/v1/send-reset-code`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseAnonKey ?? '',
      },
      body: JSON.stringify({ username: cleanUser }),
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    success?: boolean;
    maskedEmail?: string;
    error?: string;
  };

  if (!response.ok || !payload.success) {
    throw new Error(
      payload.error || 'Não foi possível enviar o código de recuperação.',
    );
  }

  return { maskedEmail: payload.maskedEmail || 'seu e-mail cadastrado' };
}

/**
 * Etapa 2: Valida o código de 6 dígitos para liberar a tela de nova senha.
 */
export async function verifyPasswordResetCode(
  username: string,
  code: string,
): Promise<void> {
  const cleanUser = username.trim().toLowerCase();
  const cleanCode = code.replace(/\D/g, '').trim();

  if (cleanCode.length !== 6) {
    throw new Error('Digite o código de 6 dígitos enviado no seu e-mail.');
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Modo nuvem (Supabase) não configurado.');
  }

  const { error } = await supabase.rpc('verify_reset_code', {
    p_username: cleanUser,
    p_code: cleanCode,
  });

  if (error) {
    throw new Error(error.message || 'Código inválido ou expirado.');
  }
}

/**
 * Etapa 3: Grava a nova senha criptografada com bcrypt e invalida o código usado.
 */
export async function resetPasswordWithCode(
  username: string,
  code: string,
  newPassword: string,
): Promise<void> {
  const cleanUser = username.trim().toLowerCase();
  const cleanCode = code.replace(/\D/g, '').trim();
  const cleanPassword = newPassword.trim();

  if (cleanPassword.length < 4) {
    throw new Error('A nova senha deve ter pelo menos 4 caracteres.');
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Modo nuvem (Supabase) não configurado.');
  }

  const { error } = await supabase.rpc('reset_password_with_code', {
    p_username: cleanUser,
    p_code: cleanCode,
    p_new_password: cleanPassword,
  });

  if (error) {
    throw new Error(error.message || 'Não foi possível redefinir a senha.');
  }
}
