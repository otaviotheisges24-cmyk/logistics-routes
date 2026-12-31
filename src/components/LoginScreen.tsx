import { useEffect, useState, type FormEvent } from 'react';
import {
  Lock,
  MapPin,
  User,
  ArrowRight,
  Cloud,
  HardDrive,
  ShieldCheck,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  getStoredLoginBlockedUntil,
  LoginAuthError,
  signInWithCredentials,
} from '../services/authService';
import type { AuthSession } from '../types';
import { LgpdModal } from './LgpdModal';
import { ForgotPasswordModal } from './ForgotPasswordModal';

interface LoginScreenProps {
  onLoginSuccess: (session: AuthSession) => void;
  notice?: string;
}

export function LoginScreen({ onLoginSuccess, notice }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [lgpdOpen, setLgpdOpen] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [blockedUntil, setBlockedUntil] = useState<number | null>(() =>
    getStoredLoginBlockedUntil(),
  );
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() => {
    const until = getStoredLoginBlockedUntil();
    return until ? Math.max(0, Math.ceil((until - Date.now()) / 1000)) : 0;
  });

  useEffect(() => {
    if (!blockedUntil) {
      setRemainingSeconds(0);
      return;
    }

    const updateTick = () => {
      const secs = Math.max(0, Math.ceil((blockedUntil - Date.now()) / 1000));
      setRemainingSeconds(secs);
      if (secs <= 0) {
        setBlockedUntil(null);
        setError('');
      }
    };

    updateTick();
    const interval = window.setInterval(updateTick, 1000);
    return () => window.clearInterval(interval);
  }, [blockedUntil]);

  const isLocked = remainingSeconds > 0;
  const countdownText = `${Math.floor(remainingSeconds / 60)}m ${String(
    remainingSeconds % 60,
  ).padStart(2, '0')}s`;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (isLocked) return;
    setError('');
    setLoading(true);

    try {
      const session = await signInWithCredentials(username, password);
      setBlockedUntil(null);
      onLoginSuccess(session);
    } catch (err) {
      if (err instanceof LoginAuthError && err.blockedUntil) {
        setBlockedUntil(err.blockedUntil);
      }
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-dvh flex flex-col justify-center px-4 py-8">
      <div className="ambient-bg" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-sm mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-xl shadow-blue-600/30 ring-1 ring-white/25 mb-2">
            <MapPin className="w-8 h-8" />
          </div>
          <h1 className="type-display text-white">RotaClientes</h1>
          <p className="type-body text-slate-400">
            Acesso restrito à equipe autorizada
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="glass-card rounded-3xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2 type-meta font-medium text-slate-200 bg-white/5 border border-white/10 rounded-2xl px-4 py-2">
            {isSupabaseConfigured ? (
              <>
                <Cloud className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Conexão segura na nuvem</span>
              </>
            ) : (
              <>
                <HardDrive className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Modo local</span>
              </>
            )}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="username"
              className="block type-meta font-semibold text-slate-200 uppercase tracking-wider"
            >
              Usuário
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Digite seu usuário"
                className="glass-input w-full h-12 pl-10 pr-4 rounded-2xl type-body transition"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="password"
                className="block type-meta font-semibold text-slate-200 uppercase tracking-wider"
              >
                Senha
              </label>
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="type-meta font-semibold text-blue-400 hover:text-blue-300 hover:underline cursor-pointer"
              >
                Esqueci minha senha
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Digite sua senha"
                className="glass-input w-full h-12 pl-10 pr-4 rounded-2xl type-body transition"
              />
            </div>
          </div>

          {notice && !error && (
            <div className="rounded-2xl bg-amber-500/15 border border-amber-400/30 px-4 py-3 flex items-start gap-2.5 type-meta text-amber-200 font-medium">
              <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {isLocked ? (
            <div className="rounded-2xl bg-red-500/20 border border-red-400/40 px-4 py-3 flex items-start gap-2.5 type-meta text-red-100 font-medium">
              <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold text-red-200">
                  Acesso bloqueado temporariamente
                </p>
                <p>
                  Limite de 5 tentativas incorretas atingido. Tente novamente em{' '}
                  <strong className="font-mono text-white">{countdownText}</strong>.
                </p>
              </div>
            </div>
          ) : (
            error && (
              <div className="rounded-2xl bg-red-500/15 border border-red-400/30 px-4 py-2.5 type-body text-red-200 font-medium">
                {error}
              </div>
            )
          )}

          <button
            type="submit"
            disabled={loading || isLocked}
            className="w-full h-12 px-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-[0.99] text-white font-semibold type-body shadow-lg shadow-blue-600/30 ring-1 ring-white/15 flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
          >
            <span>
              {isLocked
                ? `Bloqueado (${countdownText})`
                : loading
                  ? 'Entrando...'
                  : 'Entrar'}
            </span>
            {!loading && !isLocked && <ArrowRight className="w-4 h-4" />}
          </button>

          <div className="pt-4 border-t border-white/10 text-center">
            <button
              type="button"
              onClick={() => setLgpdOpen(true)}
              className="inline-flex items-center gap-2 type-meta font-medium text-slate-400 hover:text-slate-200 transition cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Privacidade e Proteção de Dados (LGPD)</span>
            </button>
          </div>
        </form>
      </div>

      <LgpdModal isOpen={lgpdOpen} onClose={() => setLgpdOpen(false)} />
      <ForgotPasswordModal
        isOpen={forgotOpen}
        initialUsername={username}
        onClose={() => setForgotOpen(false)}
      />
    </div>
  );
}
