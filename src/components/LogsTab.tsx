import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Search,
  X,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Globe,
  Clock,
  FileSpreadsheet,
  Smartphone,
} from 'lucide-react';
import type { LoginLog } from '../types';
import { listLoginLogs } from '../services/authService';
import { normalizeText } from '../utils/maps';

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.toLocaleDateString('pt-BR')} ${d.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })}`;
}

function summarizeDevice(ua: string): string {
  if (!ua) return 'Dispositivo não identificado';
  const isMobile = /android|iphone|ipad|mobile/i.test(ua);
  const os = /android/i.test(ua)
    ? 'Android'
    : /iphone|ipad/i.test(ua)
      ? 'iOS'
      : /windows/i.test(ua)
        ? 'Windows'
        : /mac os/i.test(ua)
          ? 'macOS'
          : /linux/i.test(ua)
            ? 'Linux'
            : 'Outro';
  const browser = /edg\//i.test(ua)
    ? 'Edge'
    : /chrome\//i.test(ua)
      ? 'Chrome'
      : /safari\//i.test(ua)
        ? 'Safari'
        : /firefox\//i.test(ua)
          ? 'Firefox'
          : 'Navegador';
  return `${isMobile ? 'Celular' : 'Computador'} • ${os} (${browser})`;
}

export function LogsTab() {
  const [logs, setLogs] = useState<LoginLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'success' | 'fail'>(
    'all',
  );

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listLoginLogs(200);
      setLogs(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao carregar registros.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const filtered = useMemo(() => {
    const query = normalizeText(search);
    return logs.filter((log) => {
      if (statusFilter === 'success' && !log.success) return false;
      if (statusFilter === 'fail' && log.success) return false;
      if (!query) return true;
      const haystack = normalizeText(
        `${log.username} ${log.userName} ${log.ipAddress} ${log.failureReason}`,
      );
      return haystack.includes(query);
    });
  }, [logs, search, statusFilter]);

  function handleExportCsv() {
    const header = [
      'DATA_HORA',
      'USUARIO',
      'NOME',
      'PERFIL',
      'ENDERECO_IP',
      'STATUS',
      'MOTIVO',
      'DISPOSITIVO',
    ].join(';');

    const escape = (v: string) =>
      `"${v.replace(/\r?\n/g, ' ').replace(/"/g, '""')}"`;

    const rows = filtered.map((l) =>
      [
        escape(formatDateTime(l.loggedAt)),
        escape(l.username),
        escape(l.userName),
        escape(l.role),
        escape(l.ipAddress),
        escape(l.success ? 'SUCESSO' : 'FALHA'),
        escape(l.failureReason),
        escape(summarizeDevice(l.userAgent)),
      ].join(';'),
    );

    const csv = `\uFEFF${[header, ...rows].join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rotaclientes-logs-acesso-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h2 className="type-heading text-white">Logs de Acesso (Auditoria)</h2>
          <p className="type-meta text-slate-400">
            Registro imutável de logins com usuário, data/hora e IP (LGPD)
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="h-10 px-3 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-200 type-meta font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Exportar CSV</span>
          </button>
          <button
            type="button"
            onClick={loadLogs}
            disabled={loading}
            aria-label="Atualizar logs"
            className="w-10 h-10 rounded-2xl bg-white/8 hover:bg-white/15 border border-white/12 text-slate-200 flex items-center justify-center cursor-pointer transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Busca + Filtro de status */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por usuário, nome ou endereço IP..."
            className="glass-input w-full h-12 pl-10 pr-10 rounded-2xl type-body transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Limpar busca"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'success', label: 'Sucesso' },
              { id: 'fail', label: 'Falhas' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStatusFilter(item.id)}
              className={`h-10 rounded-2xl type-meta font-semibold border transition cursor-pointer ${
                statusFilter === item.id
                  ? 'bg-blue-600 border-blue-400/50 text-white shadow-md shadow-blue-600/20'
                  : 'bg-white/6 border-white/12 text-slate-300 hover:bg-white/10'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-500/15 border border-red-400/30 p-4 type-body text-red-200 font-medium">
          {error}
        </div>
      )}

      {loading && logs.length === 0 ? (
        <div className="py-12 text-center text-slate-400 type-body">
          Carregando registros de acesso...
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-3xl p-8 text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/15 border border-blue-400/25 text-blue-400 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="type-heading text-white">Nenhum registro encontrado</h3>
          <p className="type-body text-slate-400">
            Os próximos logins efetuados no sistema serão registrados aqui
            automaticamente com data, hora e IP.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((log) => (
            <article
              key={log.id}
              className="glass-card rounded-3xl p-4 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="type-body font-bold text-white">
                      {log.userName || log.username}
                    </span>
                    <span className="type-meta font-mono text-slate-400">
                      @{log.username}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 type-meta text-slate-400 mt-1">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>{formatDateTime(log.loggedAt)}</span>
                  </div>
                </div>

                <span
                  className={`shrink-0 inline-flex items-center gap-1 type-meta font-semibold px-2.5 py-1 rounded-full border ${
                    log.success
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                      : 'bg-red-500/20 text-red-300 border-red-400/30'
                  }`}
                >
                  {log.success ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Sucesso
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5" />
                      Falha
                    </>
                  )}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-white/10 type-meta text-slate-300">
                <div className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span className="text-slate-400">IP:</span>
                  <span className="font-mono font-semibold text-white">
                    {log.ipAddress}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <Smartphone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">
                    {summarizeDevice(log.userAgent)}
                  </span>
                </div>
              </div>

              {!log.success && log.failureReason && (
                <p className="type-meta text-red-300 bg-red-500/10 border border-red-400/20 rounded-xl px-3 py-1.5">
                  Motivo: {log.failureReason}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
