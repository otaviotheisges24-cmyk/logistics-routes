import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { AuthSession, LoginLog, UserPermissions, UserRole } from '../types';
import {
  hashPasswordLocal,
  normalizePermissions,
  readLocalStoredUsers,
} from './userService';

const SESSION_STORAGE_KEY = 'rotaclientes_session_v1';
const SESSION_EXPIRED_FLAG_KEY = 'rotaclientes_session_expired_v1';
const LOCAL_LOGS_STORAGE_KEY = 'rotaclientes_login_logs_v1';
const LOGIN_LOCKOUT_KEY = 'rotaclientes_login_lockout_v1';

export const SESSION_DURATION_MS = 60 * 60 * 1000; // 60 minutos
export const MAX_LOGIN_ATTEMPTS = 5;
export const LOGIN_LOCKOUT_MS = 5 * 60 * 1000; // 5 minutos

export class LoginAuthError extends Error {
  blockedUntil?: number;
  attemptsRemaining?: number;

  constructor(
    message: string,
    opts?: { blockedUntil?: number; attemptsRemaining?: number },
  ) {
    super(message);
    this.name = 'LoginAuthError';
    this.blockedUntil = opts?.blockedUntil;
    this.attemptsRemaining = opts?.attemptsRemaining;
  }
}

export function getStoredLoginBlockedUntil(): number | null {
  try {
    const raw = localStorage.getItem(LOGIN_LOCKOUT_KEY);
    if (!raw) return null;
    const until = Number(raw);
    if (!Number.isFinite(until) || Date.now() >= until) {
      localStorage.removeItem(LOGIN_LOCKOUT_KEY);
      return null;
    }
    return until;
  } catch {
    return null;
  }
}

function setStoredLoginBlockedUntil(until: number | null): void {
  try {
    if (until && until > Date.now()) {
      localStorage.setItem(LOGIN_LOCKOUT_KEY, String(until));
    } else {
      localStorage.removeItem(LOGIN_LOCKOUT_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function isSessionExpired(expiresAt?: number): boolean {
  return typeof expiresAt !== 'number' || !Number.isFinite(expiresAt) || Date.now() >= expiresAt;
}

export function consumeSessionExpiredFlag(): boolean {
  try {
    const expired = sessionStorage.getItem(SESSION_EXPIRED_FLAG_KEY) === '1';
    if (expired) {
      sessionStorage.removeItem(SESSION_EXPIRED_FLAG_KEY);
    }
    return expired;
  } catch {
    return false;
  }
}

function markSessionExpiredFlag(): void {
  try {
    sessionStorage.setItem(SESSION_EXPIRED_FLAG_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

interface SupabaseLoginLogRow {
  id: string;
  user_id: string | null;
  username: string;
  user_name: string | null;
  role: string | null;
  ip_address: string;
  user_agent: string | null;
  success: boolean;
  failure_reason: string | null;
  logged_at: string;
}

function appendLocalLoginLog(entry: Omit<LoginLog, 'id' | 'loggedAt'>): void {
  try {
    const raw = localStorage.getItem(LOCAL_LOGS_STORAGE_KEY);
    const current = raw ? (JSON.parse(raw) as LoginLog[]) : [];
    const next: LoginLog = {
      ...entry,
      id: `log-${Date.now()}`,
      loggedAt: new Date().toISOString(),
    };
    localStorage.setItem(
      LOCAL_LOGS_STORAGE_KEY,
      JSON.stringify([next, ...current].slice(0, 200)),
    );
  } catch {
    // ignore storage errors
  }
}

export async function listLoginLogs(limit = 150): Promise<LoginLog[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('list_login_logs_safe', {
      p_limit: limit,
    });
    if (error) {
      throw new Error(`Erro ao carregar logs de acesso: ${error.message}`);
    }
    return ((data ?? []) as SupabaseLoginLogRow[]).map((row) => ({
      id: row.id,
      userId: row.user_id,
      username: row.username,
      userName: row.user_name ?? '',
      role: row.role ?? '',
      ipAddress: row.ip_address || 'desconhecido',
      userAgent: row.user_agent ?? '',
      success: row.success,
      failureReason: row.failure_reason ?? '',
      loggedAt: row.logged_at,
    }));
  }

  try {
    const raw = localStorage.getItem(LOCAL_LOGS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as LoginLog[]) : [];
    return Array.isArray(parsed) ? parsed.slice(0, limit) : [];
  } catch {
    return [];
  }
}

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
    if (!parsed.userId) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }

    // Sessões antigas sem expiresAt ou já vencidas (60 min) são encerradas automaticamente
    if (isSessionExpired(parsed.expiresAt)) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      markSessionExpiredFlag();
      return null;
    }

    const expiresAt = parsed.expiresAt as number;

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
        permissions: normalizePermissions(
          user.role,
          user.permissions,
          user.username,
        ),
        expiresAt,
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
      expiresAt,
    };
  } catch {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }
}

export async function signInWithCredentials(
  username: string,
  password: string,
): Promise<AuthSession> {
  const cleanUser = username.trim().toLowerCase();

  if (isSupabaseConfigured && supabase) {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
    const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

    const response = await fetch(
      `${supabaseUrl}/functions/v1/login-with-audit`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseAnonKey ?? '',
        },
        body: JSON.stringify({ username: cleanUser, password }),
      },
    );

    const payload = (await response.json().catch(() => ({}))) as {
      user?: SupabaseSafeUserRow;
      error?: string;
      blockedUntil?: number;
      attemptsRemaining?: number;
    };

    if (!response.ok || !payload.user) {
      if (payload.blockedUntil) {
        setStoredLoginBlockedUntil(payload.blockedUntil);
      }
      throw new LoginAuthError(payload.error || 'Login ou senha incorretos.', {
        blockedUntil: payload.blockedUntil,
        attemptsRemaining: payload.attemptsRemaining,
      });
    }

    setStoredLoginBlockedUntil(null);

    const matched = payload.user;
    const session: AuthSession = {
      mode: 'supabase',
      userId: matched.id,
      role: matched.role,
      driverName: matched.name,
      username: matched.username,
      permissions: normalizePermissions(
        matched.role,
        matched.permissions,
        matched.username,
      ),
      expiresAt: Date.now() + SESSION_DURATION_MS,
    };

    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    return session;
  }

  const existingBlockedUntil = getStoredLoginBlockedUntil();
  if (existingBlockedUntil) {
    throw new LoginAuthError(
      'Acesso temporariamente bloqueado por excesso de tentativas. Aguarde 5 minutos.',
      { blockedUntil: existingBlockedUntil, attemptsRemaining: 0 },
    );
  }

  const users = await readLocalStoredUsers();
  const attemptedHash = await hashPasswordLocal(password);
  const matched = users.find(
    (u) =>
      u.username.toLowerCase() === cleanUser &&
      u.passwordHash === attemptedHash,
  );

  if (!matched) {
    appendLocalLoginLog({
      userId: null,
      username: cleanUser,
      userName: '',
      role: '',
      ipAddress: 'local',
      userAgent: navigator.userAgent,
      success: false,
      failureReason: 'Login ou senha incorretos',
    });

    const recentLocalLogs = await listLoginLogs(30);
    const windowStart = Date.now() - LOGIN_LOCKOUT_MS;
    let consecutiveFails = 0;
    for (const log of recentLocalLogs) {
      if (new Date(log.loggedAt).getTime() < windowStart) break;
      if (log.success) break;
      consecutiveFails += 1;
    }

    if (consecutiveFails >= MAX_LOGIN_ATTEMPTS) {
      const blockedUntil = Date.now() + LOGIN_LOCKOUT_MS;
      setStoredLoginBlockedUntil(blockedUntil);
      throw new LoginAuthError(
        'Limite de 5 tentativas atingido. Acesso bloqueado por 5 minutos.',
        { blockedUntil, attemptsRemaining: 0 },
      );
    }

    const remaining = MAX_LOGIN_ATTEMPTS - consecutiveFails;
    throw new LoginAuthError(
      `Login ou senha incorretos. Restam ${remaining} ${
        remaining === 1 ? 'tentativa' : 'tentativas'
      } antes do bloqueio de 5 minutos.`,
      { attemptsRemaining: remaining },
    );
  }

  if (!matched.active) {
    appendLocalLoginLog({
      userId: matched.id,
      username: matched.username,
      userName: matched.name,
      role: matched.role,
      ipAddress: 'local',
      userAgent: navigator.userAgent,
      success: false,
      failureReason: 'Usuário desativado',
    });
    throw new Error('Este login está desativado. Contate o administrador.');
  }

  setStoredLoginBlockedUntil(null);

  appendLocalLoginLog({
    userId: matched.id,
    username: matched.username,
    userName: matched.name,
    role: matched.role,
    ipAddress: 'local',
    userAgent: navigator.userAgent,
    success: true,
    failureReason: '',
  });

  const session: AuthSession = {
    mode: 'local',
    userId: matched.id,
    role: matched.role,
    driverName: matched.name,
    username: matched.username,
    permissions: matched.permissions,
    expiresAt: Date.now() + SESSION_DURATION_MS,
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
