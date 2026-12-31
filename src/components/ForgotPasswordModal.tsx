import { useEffect, useState, type FormEvent } from 'react';
import {
  X,
  KeyRound,
  Mail,
  User,
  Lock,
  CheckCircle2,
  ShieldCheck,
  ArrowLeft,
  Smartphone,
} from 'lucide-react';
import {
  requestPasswordResetCode,
  resetPasswordWithCode,
  verifyPasswordResetCode,
} from '../services/authService';
import {
  changeAdminPasswordWithTotp,
  getAdminTotpStatus,
} from '../services/totpService';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  initialUsername?: string;
  onClose: () => void;
}

type RecoveryStep = 'request' | 'verify' | 'reset' | 'done';

export function ForgotPasswordModal({
  isOpen,
  initialUsername = '',
  onClose,
}: ForgotPasswordModalProps) {
  const [step, setStep] = useState<RecoveryStep>('request');
  const [username, setUsername] = useState(initialUsername);
  const [maskedEmail, setMaskedEmail] = useState('');
  const [code, setCode] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [requiresTotp, setRequiresTotp] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setStep('request');
      setUsername(initialUsername);
      setMaskedEmail('');
      setCode('');
      setTotpCode('');
      setRequiresTotp(false);
      setNewPassword('');
      setConfirmPassword('');
      setError('');
    }
  }, [isOpen, initialUsername]);

  if (!isOpen) return null;

  async function handleRequestCode(event: FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await requestPasswordResetCode(username);
      setMaskedEmail(result.maskedEmail);
      setCode('');
      setStep('verify');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível enviar o código.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyCode(event: FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await verifyPasswordResetCode(username, code);
      if (username.trim().toLowerCase() === 'admin') {
        const status = await getAdminTotpStatus().catch(() => ({
          enabled: false,
        }));
        setRequiresTotp(status.enabled);
      } else {
        setRequiresTotp(false);
      }
      setTotpCode('');
      setStep('reset');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Código inválido ou expirado.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(event: FormEvent) {
    event.preventDefault();
    setError('');

    if (newPassword.trim().length < 4) {
      setError('A nova senha deve ter pelo menos 4 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('A confirmação de senha não confere.');
      return;
    }
    if (requiresTotp && totpCode.trim().length !== 6) {
      setError(
        'Digite o código de 6 dígitos do Google Authenticator para alterar a senha do admin.',
      );
      return;
    }

    setLoading(true);
    try {
      if (requiresTotp) {
        await changeAdminPasswordWithTotp(newPassword, totpCode, code);
      } else {
        await resetPasswordWithCode(username, code, newPassword);
      }
      setStep('done');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar a nova senha.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResendCode() {
    setError('');
    setLoading(true);
    try {
      const result = await requestPasswordResetCode(username);
      setMaskedEmail(result.maskedEmail);
      setCode('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao reenviar código.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recover-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="recover-modal-title"
                className="text-base font-bold text-slate-900 leading-tight"
              >
                Recuperar Senha
              </h2>
              <p className="text-xs text-slate-500">
                {step === 'request' && 'Passo 1 de 3 — Informe seu usuário'}
                {step === 'verify' && 'Passo 2 de 3 — Código enviado no e-mail'}
                {step === 'reset' && 'Passo 3 de 3 — Cadastre sua nova senha'}
                {step === 'done' && 'Recuperação concluída'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 -mr-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Etapa 1: Somente solicitar o usuário */}
        {step === 'request' && (
          <form onSubmit={handleRequestCode} className="p-5 space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              Digite seu <strong>usuário (login)</strong>. Enviaremos
              automaticamente um código de 6 dígitos para o e-mail cadastrado na
              sua conta.
            </p>

            <div>
              <label
                htmlFor="recover-username"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Usuário (login)
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="recover-username"
                  type="text"
                  required
                  autoFocus
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Digite seu usuário"
                  className="w-full pl-10 pr-4 py-3.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-base focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                />
              </div>
            </div>

            {requiresTotp && (
              <div className="rounded-2xl bg-blue-50 border border-blue-200 p-3.5 space-y-2">
                <label
                  htmlFor="recover-totp-code"
                  className="flex items-center gap-1.5 text-xs font-bold text-blue-900"
                >
                  <Smartphone className="w-4 h-4 text-blue-600" />
                  <span>Código do Google Authenticator (6 dígitos)</span>
                </label>
                <input
                  id="recover-totp-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={totpCode}
                  onChange={(e) =>
                    setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="000000"
                  className="w-full px-4 py-3 rounded-xl border border-blue-300 bg-white text-slate-900 text-center text-xl font-mono font-bold tracking-[0.35em] focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700 font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base shadow-md shadow-blue-600/20 disabled:opacity-60 cursor-pointer transition flex items-center justify-center gap-2"
            >
              <Mail className="w-4 h-4" />
              <span>
                {loading ? 'Enviando código...' : 'Enviar código por e-mail'}
              </span>
            </button>
          </form>
        )}

        {/* Etapa 2: Validar código de 6 dígitos */}
        {step === 'verify' && (
          <form onSubmit={handleVerifyCode} className="p-5 space-y-4">
            <div className="rounded-2xl bg-blue-50 border border-blue-200 p-3.5 text-xs text-blue-900 flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Enviamos um código de 6 dígitos para{' '}
                <strong>{maskedEmail}</strong>. Confira também a caixa de spam.
              </p>
            </div>

            <div>
              <label
                htmlFor="recover-code"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Código de verificação (6 dígitos)
              </label>
              <input
                id="recover-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                autoFocus
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                }
                placeholder="000000"
                className="w-full px-4 py-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-center text-2xl font-mono font-bold tracking-[0.4em] focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
              />
            </div>

            {requiresTotp && (
              <div className="rounded-2xl bg-blue-50 border border-blue-200 p-3.5 space-y-2">
                <label
                  htmlFor="recover-totp-code"
                  className="flex items-center gap-1.5 text-xs font-bold text-blue-900"
                >
                  <Smartphone className="w-4 h-4 text-blue-600" />
                  <span>Código do Google Authenticator (6 dígitos)</span>
                </label>
                <input
                  id="recover-totp-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={totpCode}
                  onChange={(e) =>
                    setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="000000"
                  className="w-full px-4 py-3 rounded-xl border border-blue-300 bg-white text-slate-900 text-center text-xl font-mono font-bold tracking-[0.35em] focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700 font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base shadow-md shadow-blue-600/20 disabled:opacity-60 cursor-pointer transition"
            >
              {loading ? 'Validando código...' : 'Validar código'}
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setStep('request');
                  setError('');
                }}
                className="text-slate-500 hover:text-slate-800 font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Trocar usuário
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleResendCode}
                className="text-blue-600 hover:text-blue-800 font-semibold cursor-pointer disabled:opacity-50"
              >
                Reenviar código
              </button>
            </div>
          </form>
        )}

        {/* Etapa 3: Código validado -> Tela liberada para inserir nova senha */}
        {step === 'reset' && (
          <form onSubmit={handleResetPassword} className="p-5 space-y-4">
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>Código confirmado!</strong> Agora defina sua nova senha.
              </span>
            </div>

            <div>
              <label
                htmlFor="recover-new-pass"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Nova senha
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="recover-new-pass"
                  type="password"
                  required
                  autoFocus
                  minLength={4}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo 4 caracteres"
                  className="w-full pl-10 pr-4 py-3.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-base focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="recover-confirm-pass"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Confirmar nova senha
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="recover-confirm-pass"
                  type="password"
                  required
                  minLength={4}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita a nova senha"
                  className="w-full pl-10 pr-4 py-3.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-base focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                />
              </div>
            </div>

            {requiresTotp && (
              <div className="rounded-2xl bg-blue-50 border border-blue-200 p-3.5 space-y-2">
                <label
                  htmlFor="recover-totp-code"
                  className="flex items-center gap-1.5 text-xs font-bold text-blue-900"
                >
                  <Smartphone className="w-4 h-4 text-blue-600" />
                  <span>Código do Google Authenticator (6 dígitos)</span>
                </label>
                <input
                  id="recover-totp-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={totpCode}
                  onChange={(e) =>
                    setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="000000"
                  className="w-full px-4 py-3 rounded-xl border border-blue-300 bg-white text-slate-900 text-center text-xl font-mono font-bold tracking-[0.35em] focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700 font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-base shadow-md shadow-emerald-600/20 disabled:opacity-60 cursor-pointer transition"
            >
              {loading ? 'Salvando nova senha...' : 'Salvar nova senha'}
            </button>
          </form>
        )}

        {/* Etapa 4: Concluído */}
        {step === 'done' && (
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Senha redefinida com sucesso!
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                Sua nova senha já foi salva com criptografia. Agora você pode
                entrar normalmente.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base cursor-pointer transition"
            >
              Voltar para o login
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
