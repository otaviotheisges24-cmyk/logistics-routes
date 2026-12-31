import { useEffect, useState, type FormEvent } from 'react';
import {
  X,
  ShieldCheck,
  Smartphone,
  Lock,
  Copy,
  Check,
  ShieldOff,
  KeyRound,
} from 'lucide-react';
import {
  confirmAdminTotpSetup,
  disableAdminTotp,
  startAdminTotpSetup,
} from '../services/totpService';

interface AdminTotpModalProps {
  isOpen: boolean;
  enabled: boolean;
  onStatusChange: (enabled: boolean) => void;
  onClose: () => void;
}

type ModalStep = 'idle' | 'scan' | 'disable';

export function AdminTotpModal({
  isOpen,
  enabled,
  onStatusChange,
  onClose,
}: AdminTotpModalProps) {
  const [step, setStep] = useState<ModalStep>('idle');
  const [currentPassword, setCurrentPassword] = useState('');
  const [secret, setSecret] = useState('');
  const [qrSvg, setQrSvg] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setStep('idle');
      setCurrentPassword('');
      setSecret('');
      setQrSvg('');
      setTotpCode('');
      setCopied(false);
      setError('');
      setSuccessMsg('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleStartSetup(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const res = await startAdminTotpSetup(currentPassword);
      setSecret(res.secret);
      setQrSvg(res.qrSvg);
      setTotpCode('');
      setStep('scan');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao gerar QR Code.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmSetup(event: FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await confirmAdminTotpSetup(totpCode);
      onStatusChange(true);
      setSuccessMsg(
        'Google Authenticator ativado! Agora a senha do admin só pode ser alterada com o código de 6 dígitos.',
      );
      setStep('idle');
      setCurrentPassword('');
      setTotpCode('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Código inválido.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDisable(event: FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await disableAdminTotp(currentPassword, totpCode);
      onStatusChange(false);
      setSuccessMsg('Google Authenticator desativado.');
      setStep('idle');
      setCurrentPassword('');
      setTotpCode('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Não foi possível desativar.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCopySecret() {
    if (!secret) return;
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  const qrDataUri = qrSvg
    ? `data:image/svg+xml;utf8,${encodeURIComponent(qrSvg)}`
    : '';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 pb-20 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="glass-modal w-full sm:max-w-md rounded-3xl max-h-[84dvh] flex flex-col overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Topo */}
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${
                enabled
                  ? 'bg-emerald-500/20 border-emerald-400/30 text-emerald-300'
                  : 'bg-blue-500/20 border-blue-400/30 text-blue-300'
              }`}
            >
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="type-heading text-white truncate">
                Google Authenticator
              </h3>
              <p className="type-meta text-slate-400">
                Proteção para alteração de senha do admin
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="w-10 h-10 rounded-2xl text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corpo */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {successMsg && (
            <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/30 p-3.5 type-meta text-emerald-200 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {error && (
            <div className="rounded-2xl bg-red-500/15 border border-red-400/30 p-3.5 type-meta text-red-200 font-medium">
              {error}
            </div>
          )}

          {step === 'idle' && !enabled && (
            <form onSubmit={handleStartSetup} className="space-y-4">
              <div className="rounded-2xl bg-white/6 border border-white/10 p-4 space-y-1.5 type-meta text-slate-300">
                <p className="font-bold text-white flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-blue-400" />
                  Como funciona
                </p>
                <p className="leading-relaxed">
                  Ao ativar, <strong>ninguém poderá alterar a senha do admin</strong>{' '}
                  (nem no painel de usuários nem em &ldquo;Esqueci minha
                  senha&rdquo;) sem digitar o código de 6 dígitos do aplicativo{' '}
                  <strong>Google Authenticator</strong> no seu celular.
                </p>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="totp-current-pass"
                  className="block type-meta font-semibold uppercase tracking-wider text-slate-300"
                >
                  Confirme a senha atual do admin
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="totp-current-pass"
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Digite a senha atual do admin"
                    className="glass-input w-full h-12 pl-10 pr-4 rounded-2xl type-body"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold type-body shadow-lg shadow-blue-600/25 disabled:opacity-60 cursor-pointer transition"
              >
                {loading ? 'Gerando QR Code...' : 'Configurar Google Authenticator'}
              </button>
            </form>
          )}

          {step === 'scan' && (
            <form onSubmit={handleConfirmSetup} className="space-y-4">
              <div className="text-center space-y-3">
                <p className="type-meta text-slate-300">
                  1. Abra o app <strong>Google Authenticator</strong> e escaneie
                  o QR Code abaixo (ou copie a chave manual):
                </p>

                {qrDataUri && (
                  <div className="inline-block bg-white p-3 rounded-2xl shadow-lg">
                    <img
                      src={qrDataUri}
                      alt="QR Code Google Authenticator"
                      className="w-44 h-44"
                    />
                  </div>
                )}

                <div className="rounded-2xl bg-white/6 border border-white/12 p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0 text-left">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                      Chave manual (se estiver no mesmo celular)
                    </p>
                    <p className="font-mono text-xs text-blue-200 break-all font-semibold">
                      {secret}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopySecret}
                    className="shrink-0 h-9 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 type-meta font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="totp-verify-code"
                  className="block type-meta font-semibold uppercase tracking-wider text-slate-300"
                >
                  2. Digite o código de 6 dígitos gerado no app
                </label>
                <input
                  id="totp-verify-code"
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
                  className="glass-input w-full h-14 px-4 rounded-2xl text-center text-2xl font-mono font-bold tracking-[0.35em]"
                />
              </div>

              <button
                type="submit"
                disabled={loading || totpCode.length !== 6}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold type-body shadow-lg shadow-emerald-600/25 disabled:opacity-50 cursor-pointer transition"
              >
                {loading ? 'Validando...' : 'Ativar proteção'}
              </button>
            </form>
          )}

          {step === 'idle' && enabled && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/30 p-4 flex items-start gap-3">
                <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="type-body font-bold text-emerald-200">
                    Proteção Ativa
                  </p>
                  <p className="type-meta text-slate-200 leading-relaxed">
                    A senha do <strong>admin</strong> está protegida. Qualquer
                    tentativa de alterar ou redefinir a senha exige o código de 6
                    dígitos do seu Google Authenticator.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setStep('disable');
                  setError('');
                  setSuccessMsg('');
                }}
                className="w-full h-11 rounded-2xl bg-red-500/15 hover:bg-red-500/25 border border-red-400/30 text-red-200 font-semibold type-meta flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <ShieldOff className="w-4 h-4" />
                <span>Desativar ou trocar de celular</span>
              </button>
            </div>
          )}

          {step === 'disable' && (
            <form onSubmit={handleDisable} className="space-y-4">
              <p className="type-meta text-slate-300">
                Para desativar o Google Authenticator, confirme sua senha atual
                e o código de 6 dígitos do aplicativo:
              </p>

              <div className="space-y-2">
                <label
                  htmlFor="totp-disable-pass"
                  className="block type-meta font-semibold uppercase tracking-wider text-slate-300"
                >
                  Senha atual do admin
                </label>
                <input
                  id="totp-disable-pass"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Digite a senha atual"
                  className="glass-input w-full h-12 px-4 rounded-2xl type-body"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="totp-disable-code"
                  className="block type-meta font-semibold uppercase tracking-wider text-slate-300"
                >
                  Código do Google Authenticator
                </label>
                <input
                  id="totp-disable-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={totpCode}
                  onChange={(e) =>
                    setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="000000"
                  className="glass-input w-full h-12 px-4 rounded-2xl text-center text-xl font-mono font-bold tracking-[0.35em]"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('idle')}
                  className="flex-1 h-11 rounded-2xl bg-white/10 hover:bg-white/15 text-slate-200 font-semibold type-meta cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  disabled={loading || totpCode.length !== 6}
                  className="flex-1 h-11 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-semibold type-meta disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Desativando...' : 'Desativar'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Rodapé */}
        <div className="p-4 border-t border-white/10 bg-white/4">
          <button
            type="button"
            onClick={onClose}
            className="w-full h-10 rounded-2xl bg-white/10 hover:bg-white/15 text-slate-200 font-semibold type-meta transition cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
