import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FileBarChart2,
  ArrowLeftRight,
  ShieldCheck,
  Users,
  Truck,
  FileDown,
  FileSpreadsheet,
  RefreshCw,
  Route,
  Calendar,
  X,
  ChevronRight,
} from 'lucide-react';
import type {
  AppUser,
  Client,
  ExchangeHistoryRecord,
  LoginLog,
} from '../types';
import { listExchangeHistory } from '../services/exchangeHistoryService';
import { listLoginLogs } from '../services/authService';
import { getRoleLabel } from '../services/userService';
import {
  generateAccessReportPdf,
  generateDriversReportPdf,
  generateExchangesReportPdf,
  generateUsersReportPdf,
} from '../utils/reportsPdf';

interface ReportsTabProps {
  clients: Client[];
  users: AppUser[];
  routeOptions: string[];
}

type ActiveReportModal = 'exchanges' | 'access' | 'users' | 'drivers' | null;

function isWithinDateRange(
  iso: string,
  dateFrom: string,
  dateTo: string,
): boolean {
  if (!dateFrom && !dateTo) return true;
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return true;
  if (dateFrom) {
    const start = new Date(`${dateFrom}T00:00:00`).getTime();
    if (time < start) return false;
  }
  if (dateTo) {
    const end = new Date(`${dateTo}T23:59:59.999`).getTime();
    if (time > end) return false;
  }
  return true;
}

function downloadCsv(filename: string, header: string[], rows: string[][]) {
  const escape = (v: string) =>
    `"${v.replace(/\r?\n/g, ' ').replace(/"/g, '""')}"`;
  const lines = [
    header.join(';'),
    ...rows.map((r) => r.map(escape).join(';')),
  ];
  const csv = `\uFEFF${lines.join('\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getPermissionsLabel(user: AppUser): string {
  if (user.role === 'admin') return 'Acesso total (Admin)';
  const perms: string[] = [];
  if (user.permissions.canAccessRoutes) perms.push('Rotas');
  if (user.permissions.canAccessDrivers) perms.push('Motoristas');
  return perms.length > 0 ? perms.join(', ') : 'Somente clientes';
}

export function ReportsTab({ clients, users, routeOptions }: ReportsTabProps) {
  const [activeModal, setActiveModal] = useState<ActiveReportModal>(null);
  const [history, setHistory] = useState<ExchangeHistoryRecord[]>([]);
  const [logs, setLogs] = useState<LoginLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filtros — Trocas
  const [exRoute, setExRoute] = useState('');
  const [exDateFrom, setExDateFrom] = useState('');
  const [exDateTo, setExDateTo] = useState('');
  const [exMode, setExMode] = useState<'both' | 'pending' | 'completed'>('both');

  // Filtros — Acessos
  const [logDateFrom, setLogDateFrom] = useState('');
  const [logDateTo, setLogDateTo] = useState('');
  const [logStatus, setLogStatus] = useState<'all' | 'success' | 'fail'>('all');

  // Filtros — Usuários
  const [userRoleFilter, setUserRoleFilter] = useState<
    'all' | 'admin' | 'driver' | 'salesperson'
  >('all');
  const [userStatusFilter, setUserStatusFilter] = useState<
    'all' | 'active' | 'inactive'
  >('all');

  // Filtros — Motoristas
  const [driverStatusFilter, setDriverStatusFilter] = useState<
    'all' | 'active' | 'inactive'
  >('all');

  const loadReportsData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [historyData, logsData] = await Promise.all([
        listExchangeHistory(400),
        listLoginLogs(400),
      ]);
      setHistory(historyData);
      setLogs(logsData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao carregar dados dos relatórios.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReportsData();
  }, [loadReportsData]);

  // --- Cálculos Trocas ---
  const totalPendingAll = useMemo(
    () =>
      clients.reduce(
        (sum, c) =>
          sum + (c.exchanges ?? []).reduce((s, e) => s + e.quantity, 0),
        0,
      ),
    [clients],
  );
  const totalCompletedAll = useMemo(
    () => history.reduce((sum, h) => sum + h.quantity, 0),
    [history],
  );

  const filteredPendingClients = useMemo(
    () =>
      clients.filter((c) => {
        if (!c.exchanges || c.exchanges.length === 0) return false;
        if (exRoute && c.route !== exRoute) return false;
        return true;
      }),
    [clients, exRoute],
  );
  const filteredCompletedHistory = useMemo(
    () =>
      history.filter((h) => {
        if (exRoute && h.route !== exRoute) return false;
        return isWithinDateRange(h.completedAt, exDateFrom, exDateTo);
      }),
    [history, exRoute, exDateFrom, exDateTo],
  );
  const pendingUnits = useMemo(
    () =>
      filteredPendingClients.reduce(
        (sum, c) => sum + c.exchanges.reduce((s, e) => s + e.quantity, 0),
        0,
      ),
    [filteredPendingClients],
  );
  const completedUnits = useMemo(
    () => filteredCompletedHistory.reduce((sum, h) => sum + h.quantity, 0),
    [filteredCompletedHistory],
  );

  // --- Cálculos Acessos ---
  const totalSuccessAll = useMemo(
    () => logs.filter((l) => l.success).length,
    [logs],
  );
  const totalFailAll = logs.length - totalSuccessAll;

  const filteredLogs = useMemo(
    () =>
      logs.filter((l) => {
        if (logStatus === 'success' && !l.success) return false;
        if (logStatus === 'fail' && l.success) return false;
        return isWithinDateRange(l.loggedAt, logDateFrom, logDateTo);
      }),
    [logs, logStatus, logDateFrom, logDateTo],
  );
  const successLogsCount = useMemo(
    () => filteredLogs.filter((l) => l.success).length,
    [filteredLogs],
  );
  const failLogsCount = filteredLogs.length - successLogsCount;

  // --- Cálculos Usuários ---
  const activeUsersAll = useMemo(
    () => users.filter((u) => u.active).length,
    [users],
  );
  const inactiveUsersAll = users.length - activeUsersAll;

  const filteredUsers = useMemo(
    () =>
      users.filter((u) => {
        if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
        if (userStatusFilter === 'active' && !u.active) return false;
        if (userStatusFilter === 'inactive' && u.active) return false;
        return true;
      }),
    [users, userRoleFilter, userStatusFilter],
  );

  // --- Cálculos Motoristas ---
  const allDriverUsers = useMemo(
    () =>
      users
        .filter((u) => u.role === 'driver')
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    [users],
  );
  const filteredDrivers = useMemo(
    () =>
      allDriverUsers.filter((d) => {
        if (driverStatusFilter === 'active' && !d.active) return false;
        if (driverStatusFilter === 'inactive' && d.active) return false;
        return true;
      }),
    [allDriverUsers, driverStatusFilter],
  );
  const filteredDriversClientsCount = useMemo(() => {
    const names = new Set(filteredDrivers.map((d) => d.name));
    return clients.filter((c) => names.has(c.driver)).length;
  }, [filteredDrivers, clients]);

  // --- Exportações CSV ---
  function handleExportExchangesCsv() {
    const rows: string[][] = [];
    if (exMode === 'both' || exMode === 'pending') {
      for (const c of filteredPendingClients) {
        for (const e of c.exchanges) {
          rows.push([
            'PENDENTE (FALTA)',
            '-',
            c.name,
            c.route || '-',
            c.driver || '-',
            e.product,
            String(e.quantity),
            '-',
          ]);
        }
      }
    }
    if (exMode === 'both' || exMode === 'completed') {
      for (const h of filteredCompletedHistory) {
        rows.push([
          'TROCADO (CONCLUIDO)',
          new Date(h.completedAt).toLocaleString('pt-BR'),
          h.clientName,
          h.route || '-',
          h.driver || '-',
          h.product,
          String(h.quantity),
          h.completedBy || '-',
        ]);
      }
    }
    downloadCsv(
      `relatorio-trocas-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'STATUS',
        'DATA_CONCLUSAO',
        'CLIENTE',
        'ROTA',
        'MOTORISTA',
        'PRODUTO',
        'QUANTIDADE',
        'CONCLUIDO_POR',
      ],
      rows,
    );
  }

  function handleExportLogsCsv() {
    const rows = filteredLogs.map((l) => [
      new Date(l.loggedAt).toLocaleString('pt-BR'),
      l.username,
      l.userName || l.username,
      l.ipAddress,
      l.success ? 'SUCESSO' : 'FALHA',
      l.success ? 'Acesso autorizado' : l.failureReason || 'Credenciais inválidas',
    ]);
    downloadCsv(
      `relatorio-acessos-${new Date().toISOString().slice(0, 10)}.csv`,
      ['DATA_HORA', 'USUARIO', 'NOME', 'IP', 'STATUS', 'MOTIVO'],
      rows,
    );
  }

  function handleExportUsersCsv() {
    const rows = filteredUsers.map((u) => [
      u.name,
      u.username,
      getRoleLabel(u.role),
      u.active ? 'ATIVO' : 'INATIVO',
      getPermissionsLabel(u),
      u.email || '-',
      u.phone || '-',
      new Date(u.createdAt).toLocaleString('pt-BR'),
    ]);
    downloadCsv(
      `relatorio-usuarios-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'NOME',
        'LOGIN',
        'PERFIL',
        'STATUS',
        'PERMISSOES',
        'EMAIL',
        'TELEFONE',
        'DATA_CADASTRO',
      ],
      rows,
    );
  }

  function handleExportDriversCsv() {
    const rows = filteredDrivers.map((d) => {
      const driverClients = clients.filter((c) => c.driver === d.name);
      const routesText =
        Array.from(new Set(driverClients.map((c) => c.route).filter(Boolean))).join(
          ', ',
        ) || '-';
      const pending = driverClients.reduce(
        (sum, c) =>
          sum + (c.exchanges ?? []).reduce((acc, e) => acc + e.quantity, 0),
        0,
      );
      return [
        d.name,
        d.username,
        d.active ? 'ATIVO' : 'INATIVO',
        getPermissionsLabel(d),
        routesText,
        String(driverClients.length),
        String(pending),
        new Date(d.createdAt).toLocaleString('pt-BR'),
      ];
    });
    downloadCsv(
      `relatorio-motoristas-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'MOTORISTA',
        'LOGIN',
        'STATUS',
        'PERMISSOES',
        'ROTAS_ATENDIDAS',
        'CLIENTES',
        'TROCAS_PENDENTES',
        'DATA_CADASTRO',
      ],
      rows,
    );
  }

  const reportCards = [
    {
      id: 'exchanges' as const,
      title: 'Trocas e Faltas',
      subtitle: 'O que foi trocado e o que falta',
      stat: `${totalPendingAll} pend. • ${totalCompletedAll} troc.`,
      icon: ArrowLeftRight,
      iconClass: 'bg-orange-500/20 border-orange-400/30 text-orange-300',
      badgeClass: 'text-orange-300',
    },
    {
      id: 'access' as const,
      title: 'Acessos (Logs)',
      subtitle: 'Logins com sucesso, falhas e IP',
      stat: `${totalSuccessAll} ok • ${totalFailAll} falhas`,
      icon: ShieldCheck,
      iconClass: 'bg-blue-500/20 border-blue-400/30 text-blue-300',
      badgeClass: 'text-blue-300',
    },
    {
      id: 'users' as const,
      title: 'Usuários',
      subtitle: 'Acessos, ativos/inativos e cadastro',
      stat: `${activeUsersAll} ativos • ${inactiveUsersAll} inativos`,
      icon: Users,
      iconClass: 'bg-violet-500/20 border-violet-400/30 text-violet-300',
      badgeClass: 'text-violet-300',
    },
    {
      id: 'drivers' as const,
      title: 'Motoristas',
      subtitle: 'Status, rotas, clientes e trocas',
      stat: `${allDriverUsers.length} ${allDriverUsers.length === 1 ? 'motorista' : 'motoristas'}`,
      icon: Truck,
      iconClass: 'bg-sky-500/20 border-sky-400/30 text-sky-300',
      badgeClass: 'text-sky-300',
    },
  ];

  return (
    <div className="space-y-4">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileBarChart2 className="w-5 h-5 text-blue-400" />
          <div>
            <h2 className="type-heading text-white">Central de Relatórios</h2>
            <p className="type-meta text-slate-400">
              Toque em um tópico para filtrar e gerar o PDF ou Excel
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadReportsData}
          disabled={loading}
          aria-label="Atualizar dados dos relatórios"
          className="w-10 h-10 rounded-2xl bg-white/8 hover:bg-white/15 border border-white/12 text-slate-200 flex items-center justify-center cursor-pointer transition"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-500/15 border border-red-400/30 p-4 type-body text-red-200 font-medium">
          {error}
        </div>
      )}

      {/* Grade de Quadradinhos (Tópicos de Relatório) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {reportCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setActiveModal(card.id)}
              className="glass-card rounded-3xl p-6 text-left hover:bg-white/10 active:scale-[0.98] transition flex flex-col justify-between gap-4 group cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${card.iconClass}`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <span className="w-8 h-8 rounded-full bg-white/6 group-hover:bg-white/15 flex items-center justify-center text-slate-400 group-hover:text-white transition">
                  <ChevronRight className="w-4 h-4" />
                </span>
              </div>

              <div className="space-y-1">
                <h3 className="type-heading text-white">{card.title}</h3>
                <p className="type-meta text-slate-400">{card.subtitle}</p>
              </div>

              <div
                className={`pt-3 border-t border-white/10 type-meta font-semibold ${card.badgeClass}`}
              >
                {card.stat}
              </div>
            </button>
          );
        })}
      </div>

      {/* POP-UP MODAL DO RELATÓRIO SELECIONADO */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="glass-modal w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[90dvh] flex flex-col overflow-hidden text-white"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Topo do Pop-up */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  {activeModal === 'exchanges' && (
                    <ArrowLeftRight className="w-5 h-5 text-orange-400" />
                  )}
                  {activeModal === 'access' && (
                    <ShieldCheck className="w-5 h-5 text-blue-400" />
                  )}
                  {activeModal === 'users' && (
                    <Users className="w-5 h-5 text-violet-400" />
                  )}
                  {activeModal === 'drivers' && (
                    <Truck className="w-5 h-5 text-sky-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="type-heading text-white truncate">
                    {activeModal === 'exchanges' && 'Relatório de Trocas e Faltas'}
                    {activeModal === 'access' && 'Relatório de Acessos'}
                    {activeModal === 'users' && 'Relatório de Usuários'}
                    {activeModal === 'drivers' && 'Relatório de Motoristas'}
                  </h3>
                  <p className="type-meta text-slate-400">
                    Ajuste os filtros e gere o relatório
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Fechar relatório"
                className="w-10 h-10 rounded-2xl text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Corpo do Pop-up */}
            <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
              {/* 1. MODAL TROCAS */}
              {activeModal === 'exchanges' && (
                <>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-2xl bg-orange-500/15 border border-orange-400/25 p-3">
                      <p className="type-display text-orange-300">
                        {pendingUnits}
                      </p>
                      <p className="type-meta text-slate-300">Falta (un.)</p>
                    </div>
                    <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/25 p-3">
                      <p className="type-display text-emerald-300">
                        {completedUnits}
                      </p>
                      <p className="type-meta text-slate-300">Trocadas</p>
                    </div>
                    <div className="rounded-2xl bg-white/8 border border-white/10 p-3">
                      <p className="type-display text-white">
                        {filteredPendingClients.length}
                      </p>
                      <p className="type-meta text-slate-300">Clientes</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="relative">
                      <Route className="w-4 h-4 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <select
                        value={exRoute}
                        onChange={(e) => setExRoute(e.target.value)}
                        aria-label="Filtrar por rota"
                        className="glass-input w-full h-12 pl-10 pr-4 rounded-2xl type-body cursor-pointer"
                      >
                        <option value="" className="bg-slate-900">
                          Todas as rotas
                        </option>
                        {routeOptions.map((opt) => (
                          <option key={opt} value={opt} className="bg-slate-900">
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="relative">
                        <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="date"
                          value={exDateFrom}
                          onChange={(e) => setExDateFrom(e.target.value)}
                          aria-label="Data inicial"
                          className="glass-input w-full h-10 pl-9 pr-3 rounded-2xl type-meta"
                        />
                      </div>
                      <div className="relative">
                        <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="date"
                          value={exDateTo}
                          onChange={(e) => setExDateTo(e.target.value)}
                          aria-label="Data final"
                          className="glass-input w-full h-10 pl-9 pr-3 rounded-2xl type-meta"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'both', label: 'Ambos' },
                          { id: 'pending', label: 'O que falta' },
                          { id: 'completed', label: 'Já trocadas' },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setExMode(item.id)}
                          className={`h-10 rounded-2xl type-meta font-semibold border transition cursor-pointer ${
                            exMode === item.id
                              ? 'bg-orange-600 border-orange-400/50 text-white'
                              : 'bg-white/6 border-white/12 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        generateExchangesReportPdf({
                          pendingClients: filteredPendingClients,
                          completedHistory: filteredCompletedHistory,
                          routeFilter: exRoute,
                          dateFrom: exDateFrom,
                          dateTo: exDateTo,
                          mode: exMode,
                        })
                      }
                      className="h-12 px-4 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-semibold type-body shadow-lg shadow-orange-600/25 flex items-center justify-center gap-2 cursor-pointer transition"
                    >
                      <FileDown className="w-4 h-4" />
                      <span>Gerar PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportExchangesCsv}
                      className="h-12 px-4 rounded-2xl bg-white/8 hover:bg-white/15 border border-white/15 text-slate-100 font-semibold type-body flex items-center justify-center gap-2 cursor-pointer transition"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                      <span>Excel (.csv)</span>
                    </button>
                  </div>
                </>
              )}

              {/* 2. MODAL ACESSOS */}
              {activeModal === 'access' && (
                <>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-2xl bg-white/8 border border-white/10 p-3">
                      <p className="type-display text-white">
                        {filteredLogs.length}
                      </p>
                      <p className="type-meta text-slate-300">Total</p>
                    </div>
                    <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/25 p-3">
                      <p className="type-display text-emerald-300">
                        {successLogsCount}
                      </p>
                      <p className="type-meta text-slate-300">Sucesso</p>
                    </div>
                    <div className="rounded-2xl bg-red-500/15 border border-red-400/25 p-3">
                      <p className="type-display text-red-300">
                        {failLogsCount}
                      </p>
                      <p className="type-meta text-slate-300">Falhas</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="date"
                        value={logDateFrom}
                        onChange={(e) => setLogDateFrom(e.target.value)}
                        aria-label="Data inicial acessos"
                        className="glass-input w-full h-10 pl-9 pr-3 rounded-2xl type-meta"
                      />
                    </div>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="date"
                        value={logDateTo}
                        onChange={(e) => setLogDateTo(e.target.value)}
                        aria-label="Data final acessos"
                        className="glass-input w-full h-10 pl-9 pr-3 rounded-2xl type-meta"
                      />
                    </div>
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
                        onClick={() => setLogStatus(item.id)}
                        className={`h-10 rounded-2xl type-meta font-semibold border transition cursor-pointer ${
                          logStatus === item.id
                            ? 'bg-blue-600 border-blue-400/50 text-white'
                            : 'bg-white/6 border-white/12 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        generateAccessReportPdf({
                          logs: filteredLogs,
                          dateFrom: logDateFrom,
                          dateTo: logDateTo,
                          statusFilter: logStatus,
                        })
                      }
                      className="h-12 px-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold type-body shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 cursor-pointer transition"
                    >
                      <FileDown className="w-4 h-4" />
                      <span>Gerar PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportLogsCsv}
                      className="h-12 px-4 rounded-2xl bg-white/8 hover:bg-white/15 border border-white/15 text-slate-100 font-semibold type-body flex items-center justify-center gap-2 cursor-pointer transition"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                      <span>Excel (.csv)</span>
                    </button>
                  </div>
                </>
              )}

              {/* 3. MODAL USUÁRIOS */}
              {activeModal === 'users' && (
                <>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-2xl bg-white/8 border border-white/10 p-3">
                      <p className="type-display text-white">
                        {filteredUsers.length}
                      </p>
                      <p className="type-meta text-slate-300">Total</p>
                    </div>
                    <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/25 p-3">
                      <p className="type-display text-emerald-300">
                        {filteredUsers.filter((u) => u.active).length}
                      </p>
                      <p className="type-meta text-slate-300">Ativos</p>
                    </div>
                    <div className="rounded-2xl bg-red-500/15 border border-red-400/25 p-3">
                      <p className="type-display text-red-300">
                        {filteredUsers.filter((u) => !u.active).length}
                      </p>
                      <p className="type-meta text-slate-300">Inativos</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="type-meta font-semibold uppercase tracking-wider text-slate-400">
                      Perfil
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          { id: 'all', label: 'Todos' },
                          { id: 'admin', label: 'Admin' },
                          { id: 'driver', label: 'Motorista' },
                          { id: 'salesperson', label: 'Vendedor' },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setUserRoleFilter(item.id)}
                          className={`h-10 rounded-2xl type-meta font-semibold border transition cursor-pointer ${
                            userRoleFilter === item.id
                              ? 'bg-violet-600 border-violet-400/50 text-white'
                              : 'bg-white/6 border-white/12 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>

                    <p className="type-meta font-semibold uppercase tracking-wider text-slate-400 pt-1">
                      Status
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'all', label: 'Todos' },
                          { id: 'active', label: 'Ativos' },
                          { id: 'inactive', label: 'Inativos' },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setUserStatusFilter(item.id)}
                          className={`h-10 rounded-2xl type-meta font-semibold border transition cursor-pointer ${
                            userStatusFilter === item.id
                              ? 'bg-violet-600 border-violet-400/50 text-white'
                              : 'bg-white/6 border-white/12 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        generateUsersReportPdf({
                          users: filteredUsers,
                          roleFilter: userRoleFilter,
                          statusFilter: userStatusFilter,
                        })
                      }
                      className="h-12 px-4 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold type-body shadow-lg shadow-violet-600/25 flex items-center justify-center gap-2 cursor-pointer transition"
                    >
                      <FileDown className="w-4 h-4" />
                      <span>Gerar PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportUsersCsv}
                      className="h-12 px-4 rounded-2xl bg-white/8 hover:bg-white/15 border border-white/15 text-slate-100 font-semibold type-body flex items-center justify-center gap-2 cursor-pointer transition"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                      <span>Excel (.csv)</span>
                    </button>
                  </div>
                </>
              )}

              {/* 4. MODAL MOTORISTAS */}
              {activeModal === 'drivers' && (
                <>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-2xl bg-white/8 border border-white/10 p-3">
                      <p className="type-display text-white">
                        {filteredDrivers.length}
                      </p>
                      <p className="type-meta text-slate-300">Motoristas</p>
                    </div>
                    <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/25 p-3">
                      <p className="type-display text-emerald-300">
                        {filteredDrivers.filter((d) => d.active).length}
                      </p>
                      <p className="type-meta text-slate-300">Ativos</p>
                    </div>
                    <div className="rounded-2xl bg-sky-500/15 border border-sky-400/25 p-3">
                      <p className="type-display text-sky-300">
                        {filteredDriversClientsCount}
                      </p>
                      <p className="type-meta text-slate-300">Clientes</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="type-meta font-semibold uppercase tracking-wider text-slate-400">
                      Status dos Motoristas
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'all', label: 'Todos' },
                          { id: 'active', label: 'Ativos' },
                          { id: 'inactive', label: 'Inativos' },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setDriverStatusFilter(item.id)}
                          className={`h-10 rounded-2xl type-meta font-semibold border transition cursor-pointer ${
                            driverStatusFilter === item.id
                              ? 'bg-sky-600 border-sky-400/50 text-white'
                              : 'bg-white/6 border-white/12 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        generateDriversReportPdf({
                          drivers: filteredDrivers,
                          clients,
                          statusFilter: driverStatusFilter,
                        })
                      }
                      className="h-12 px-4 rounded-2xl bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-500 hover:to-cyan-500 text-white font-semibold type-body shadow-lg shadow-sky-600/25 flex items-center justify-center gap-2 cursor-pointer transition"
                    >
                      <FileDown className="w-4 h-4" />
                      <span>Gerar PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportDriversCsv}
                      className="h-12 px-4 rounded-2xl bg-white/8 hover:bg-white/15 border border-white/15 text-slate-100 font-semibold type-body flex items-center justify-center gap-2 cursor-pointer transition"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                      <span>Excel (.csv)</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Rodapé do Pop-up com botão Fechar */}
            <div className="p-4 border-t border-white/10 bg-white/4">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-full h-10 rounded-2xl bg-white/10 hover:bg-white/15 text-slate-200 font-semibold type-meta transition cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
