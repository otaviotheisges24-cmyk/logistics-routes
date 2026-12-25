import { useRef, useState, type ChangeEvent } from 'react';
import {
  X,
  HardDriveDownload,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  Loader2,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import type { AppUser, Client, DeliveryRoute } from '../types';
import {
  downloadBackupJson,
  downloadClientsCsv,
  getLastBackupDate,
  restoreBackupJsonFile,
  type RestoreSummary,
} from '../services/backupService';
import { listClientsWithPhotos } from '../services/clientService';

interface BackupModalProps {
  isOpen: boolean;
  clients: Client[];
  routes: DeliveryRoute[];
  users: AppUser[];
  onClose: () => void;
  onRestoreComplete: () => Promise<void>;
}

function formatPtBrDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.toLocaleDateString('pt-BR')} às ${date.toLocaleTimeString(
    'pt-BR',
    { hour: '2-digit', minute: '2-digit' },
  )}`;
}

export function BackupModal({
  isOpen,
  clients,
  routes,
  users,
  onClose,
  onRestoreComplete,
}: BackupModalProps) {
  const [lastBackup, setLastBackup] = useState<string | null>(() =>
    getLastBackupDate(),
  );
  const [exportingJson, setExportingJson] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [restoreResult, setRestoreResult] = useState<RestoreSummary | null>(
    null,
  );
  const [error, setError] = useState('');
  const [downloadSuccess, setDownloadSuccess] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  async function handleDownloadJson() {
    setError('');
    setExportingJson(true);
    try {
      const fullClients = await listClientsWithPhotos();
      const savedAt = downloadBackupJson(fullClients, routes, users);
      setLastBackup(savedAt);
      setDownloadSuccess('Backup completo (.json) com fotos baixado com sucesso!');
      window.setTimeout(() => setDownloadSuccess(''), 4000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao gerar backup completo.',
      );
    } finally {
      setExportingJson(false);
    }
  }

  function handleDownloadCsv() {
    setError('');
    downloadClientsCsv(clients);
    setDownloadSuccess('Planilha (.csv) exportada para Excel!');
    window.setTimeout(() => setDownloadSuccess(''), 4000);
  }

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError('');
    setRestoreResult(null);
    setRestoring(true);
    try {
      const summary = await restoreBackupJsonFile(file);
      await onRestoreComplete();
      setRestoreResult(summary);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao restaurar arquivo de backup.',
      );
    } finally {
      setRestoring(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[90dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
              <HardDriveDownload className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="backup-modal-title"
                className="text-base font-bold text-slate-900 leading-tight"
              >
                Backup de Dados (Admin)
              </h2>
              <p className="text-xs text-slate-500">
                Salve uma cópia segura ou restaure seus cadastros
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

        {/* Corpo */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Resumo atual */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-2.5">
              <p className="text-lg font-extrabold text-slate-900">
                {clients.length}
              </p>
              <p className="text-[11px] font-medium text-slate-500">Clientes</p>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-2.5">
              <p className="text-lg font-extrabold text-slate-900">
                {routes.length}
              </p>
              <p className="text-[11px] font-medium text-slate-500">Rotas</p>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-2.5">
              <p className="text-lg font-extrabold text-slate-900">
                {users.length}
              </p>
              <p className="text-[11px] font-medium text-slate-500">Usuários</p>
            </div>
          </div>

          {lastBackup && (
            <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-100 rounded-xl px-3 py-2">
              <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>
                Último backup neste aparelho:{' '}
                <strong>{formatPtBrDateTime(lastBackup)}</strong>
              </span>
            </div>
          )}

          {/* Seção 1: Baixar Backup */}
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              1. Exportar / Salvar Cópia
            </p>

            <button
              type="button"
              disabled={exportingJson}
              onClick={handleDownloadJson}
              className="w-full py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-sm flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer"
            >
              {exportingJson ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Gerando backup com fotos...</span>
                </>
              ) : (
                <>
                  <HardDriveDownload className="w-4 h-4" />
                  <span>Baixar Backup Completo (.json)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="w-full py-3 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Exportar Planilha Excel (.csv)</span>
            </button>

            {downloadSuccess && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800 font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{downloadSuccess}</span>
              </div>
            )}
          </div>

          {/* Seção 2: Restaurar Backup */}
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              2. Restaurar de um Arquivo (.json)
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileSelect}
              className="hidden"
            />

            <button
              type="button"
              disabled={restoring}
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-3 px-4 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/50 text-slate-700 font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer"
            >
              {restoring ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                  <span>Restaurando dados no banco...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 text-blue-600" />
                  <span>Selecionar arquivo .json para restaurar</span>
                </>
              )}
            </button>

            <p className="text-[11px] text-slate-500 flex items-start gap-1.5 leading-relaxed">
              <ShieldAlert className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              <span>
                A restauração importa rotas e clientes ausentes e atualiza os
                existentes sem duplicar registros. Senhas criptografadas não são
                incluídas no arquivo por segurança (LGPD).
              </span>
            </p>

            {restoreResult && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Restauração concluída!
                </p>
                <p>
                  • {restoreResult.routesAdded} rota(s) adicionada(s)
                  <br />• {restoreResult.clientsAdded} cliente(s) adicionado(s)
                  <br />• {restoreResult.clientsUpdated} cliente(s)
                  atualizado(s)
                </p>
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2.5 text-xs text-red-700 font-medium">
                {error}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
