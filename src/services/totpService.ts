import { isSupabaseConfigured } from '../lib/supabase';

async function callAdminTotp<T>(payload: Record<string, unknown>): Promise<T> {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Google Authenticator requer o modo nuvem (Supabase) configurado.',
    );
  }

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

  const response = await fetch(`${supabaseUrl}/functions/v1/admin-totp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: supabaseAnonKey ?? '',
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as T & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(data.error || 'Erro ao comunicar com o autenticador.');
  }

  return data;
}

export async function getAdminTotpStatus(): Promise<{ enabled: boolean }> {
  if (!isSupabaseConfigured) {
    return { enabled: false };
  }
  return callAdminTotp<{ enabled: boolean }>({ action: 'status' });
}

export async function startAdminTotpSetup(
  currentPassword: string,
): Promise<{ secret: string; qrSvg: string }> {
  return callAdminTotp<{ secret: string; qrSvg: string }>({
    action: 'setup',
    currentPassword,
  });
}

export async function confirmAdminTotpSetup(
  totpCode: string,
): Promise<{ enabled: boolean }> {
  return callAdminTotp<{ enabled: boolean }>({
    action: 'verify_setup',
    totpCode,
  });
}

export async function disableAdminTotp(
  currentPassword: string,
  totpCode: string,
): Promise<{ enabled: boolean }> {
  return callAdminTotp<{ enabled: boolean }>({
    action: 'disable',
    currentPassword,
    totpCode,
  });
}

export async function changeAdminPasswordWithTotp(
  newPassword: string,
  totpCode: string,
  emailResetCode?: string,
): Promise<{ success: boolean }> {
  return callAdminTotp<{ success: boolean }>({
    action: 'change_password',
    newPassword,
    totpCode,
    ...(emailResetCode ? { emailResetCode } : {}),
  });
}
