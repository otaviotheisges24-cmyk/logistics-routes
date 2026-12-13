import { useState, type FormEvent } from 'react';
import { Lock, MapPin, User, ArrowRight, Cloud, HardDrive } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';
import { signInWithCredentials } from '../services/authService';
import type { AuthSession } from '../types';

interface LoginScreenProps {
  onLoginSuccess: (session: AuthSession) => void;
}

export function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const session = await signInWithCredentials(username, password);
      onLoginSuccess(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh bg-slate-900 flex flex-col justify-center px-5 py-8">
      <div className="w-full max-w-sm mx-auto">
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/30 mb-4">
            <MapPin className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            RotaClientes
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Entre com seu login para acessar seu painel
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl p-6 shadow-xl space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600 bg-slate-100 rounded-xl px-3 py-2">
            {isSupabaseConfigured ? (
              <>
                <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Conectado na nuvem (Supabase)</span>
              </>
            ) : (
              <>
                <HardDrive className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Modo local (sem nuvem configurada)</span>
              </>
            )}
          </div>

          <div>
            <label
              htmlFor="username"
              className="block text-sm font-semibold text-slate-700 mb-1.5"
            >
              Login
            </label>
            <div className="relative">
              <User className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Digite seu login"
                className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-base focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-semibold text-slate-700 mb-1.5"
            >
              Senha
            </label>
            <div className="relative">
              <Lock className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Digite sua senha"
                className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-base focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700 font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-semibold text-base shadow-md shadow-blue-600/25 flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer"
          >
            <span>{loading ? 'Entrando...' : 'Entrar'}</span>
            {!loading && <ArrowRight className="w-5 h-5" />}
          </button>

          <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
            <p className="font-semibold text-slate-600">Acessos iniciais:</p>
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-lg bg-slate-50 border border-slate-200/70 py-1.5 px-1">
                <p className="font-bold text-slate-800">Admin</p>
                <p>admin / admin</p>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200/70 py-1.5 px-1">
                <p className="font-bold text-indigo-700">Motorista</p>
                <p>motorista</p>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200/70 py-1.5 px-1">
                <p className="font-bold text-violet-700">Vendedor</p>
                <p>vendedor</p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
