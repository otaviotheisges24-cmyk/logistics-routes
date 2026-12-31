import { X, ShieldCheck, Lock, Database, UserCheck } from 'lucide-react';

interface LgpdModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function LgpdModal({ isOpen, onClose }: LgpdModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lgpd-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[88dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="lgpd-modal-title"
                className="text-base font-bold text-slate-900 leading-tight"
              >
                Privacidade e Segurança (LGPD)
              </h2>
              <p className="text-xs text-slate-500">
                Lei Geral de Proteção de Dados — Lei nº 13.709/2018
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

        <div className="p-5 space-y-4 overflow-y-auto text-sm text-slate-600 leading-relaxed">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-slate-900">
                Finalidade dos Dados Coletados
              </h3>
              <p className="text-xs mt-1">
                Os dados cadastrados no sistema (nome do cliente, endereço,
                coordenadas GPS, telefone, observações de entrega e fotos do
                local) são utilizados exclusivamente para roteirização e
                execução das entregas logísticas pela equipe autorizada.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-slate-900">
                Criptografia e Controle de Acesso
              </h3>
              <p className="text-xs mt-1">
                Todo tráfego é criptografado via HTTPS/TLS. As senhas de acesso
                são protegidas por criptografia irreversível (hash{' '}
                <strong>bcrypt</strong>) no servidor — nem mesmo o
                administrador consegue visualizar senhas em texto claro. Todos
                os acessos (usuário, data/hora, endereço IP e status) são
                registrados em log imutável de auditoria para segurança e
                conformidade legal.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <UserCheck className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-slate-900">
                Direitos do Titular (Art. 18 da LGPD)
              </h3>
              <p className="text-xs mt-1">
                O titular dos dados pode solicitar a qualquer momento a
                confirmação, correção, atualização ou exclusão de seus dados
                cadastrais diretamente junto ao Administrador responsável pela
                operação.
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50/70">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition cursor-pointer"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
}
