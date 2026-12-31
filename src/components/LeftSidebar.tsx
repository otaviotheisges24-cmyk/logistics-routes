import {
  PanelLeftClose,
  ClipboardList,
  Users,
  Route,
  Truck,
  Navigation,
  ChevronUp,
  ChevronDown,
  X,
  Trash2,
  Plus,
  LogOut,
  ShieldCheck,
  Briefcase,
  Cloud,
  HardDrive,
  ArrowLeftRight,
  HardDriveDownload,
  History,
  FileBarChart2,
} from 'lucide-react';
import type { AuthSession, Client, StorageMode } from '../types';
import {
  buildMultiStopGoogleMapsUrl,
  MAX_ROUTE_STOPS,
} from '../utils/maps';
import { getRoleLabel } from '../services/userService';

export type AppTab =
  | 'clients'
  | 'exchanges'
  | 'routes'
  | 'drivers'
  | 'users'
  | 'logs'
  | 'reports';

interface LeftSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  session: AuthSession;
  storageMode: StorageMode;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  clientsCount: number;
  exchangesCount: number;
  routesCount: number;
  driversCount: number;
  usersCount: number;
  stops: Client[];
  onMoveStop: (index: number, direction: 'up' | 'down') => void;
  onRemoveStop: (clientId: string) => void;
  onClearStops: () => void;
  onNewClient: () => void;
  onOpenBackup: () => void;
  onOpenLgpd: () => void;
  onLogout: () => void;
}

export function LeftSidebar({
  isOpen,
  onClose,
  session,
  storageMode,
  activeTab,
  onSelectTab,
  clientsCount,
  exchangesCount,
  routesCount,
  driversCount,
  usersCount,
  stops,
  onMoveStop,
  onRemoveStop,
  onClearStops,
  onNewClient,
  onOpenBackup,
  onOpenLgpd,
  onLogout,
}: LeftSidebarProps) {
  const isAdmin = session.role === 'admin';
  const isSalesperson = session.role === 'salesperson';
  const perms = session.permissions;
  const canAccessRoutes =
    perms.canAccessRoutes ||
    perms.canCreateRoute ||
    perms.canEditRoute ||
    perms.canDeleteRoute;
  const canAccessDrivers =
    perms.canAccessDrivers ||
    perms.canCreateDriver ||
    perms.canEditDriver ||
    perms.canDeleteDriver;
  const canAccessUsers =
    perms.canAccessUsers ||
    perms.canCreateUser ||
    perms.canEditUser ||
    perms.canDeleteUser ||
    perms.canCreateDriver ||
    perms.canEditDriver;
  const canCreateClient = perms.canCreateClient;

  const multiMapsUrl = buildMultiStopGoogleMapsUrl(stops);

  const roleIconBg = isAdmin
    ? 'bg-gradient-to-br from-blue-500 to-indigo-600'
    : isSalesperson
      ? 'bg-gradient-to-br from-violet-500 to-purple-600'
      : 'bg-gradient-to-br from-indigo-500 to-sky-600';

  const roleBadgeClass = isAdmin
    ? 'bg-blue-500/20 text-blue-200 border border-blue-400/30'
    : isSalesperson
      ? 'bg-violet-500/20 text-violet-200 border border-violet-400/30'
      : 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/30';

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        aria-label="Menu lateral"
        className={`glass-sidebar fixed top-0 left-0 z-50 h-dvh w-80 max-w-[86vw] text-white flex flex-col transition-transform duration-200 ease-out shadow-2xl lg:shadow-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Cabeçalho da Sidebar (grade 8pt: p-4, gap-2) */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ring-1 ring-white/20 shadow-md ${roleIconBg}`}
            >
              {isAdmin ? (
                <ShieldCheck className="w-5 h-5 text-white" />
              ) : isSalesperson ? (
                <Briefcase className="w-5 h-5 text-white" />
              ) : (
                <Truck className="w-5 h-5 text-white" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="type-body font-bold text-white truncate">
                  RotaClientes
                </span>
                <span
                  className={`type-meta font-semibold px-2 py-0.5 rounded-full ${roleBadgeClass}`}
                >
                  {getRoleLabel(session.role)}
                </span>
              </div>
              <div className="flex items-center gap-1 type-meta text-slate-400 truncate">
                <span className="truncate">{session.driverName}</span>
                <span>•</span>
                {storageMode === 'supabase' ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <Cloud className="w-3 h-3" />
                    Nuvem
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-400">
                    <HardDrive className="w-3 h-3" />
                    Local
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            title="Esconder menu lateral"
            aria-label="Esconder menu lateral"
            className="w-10 h-10 rounded-2xl text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <PanelLeftClose className="w-5 h-5" />
          </button>
        </div>

        {/* Conteúdo rolável (grade 8pt: p-4, space-y-6) */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* 1. Navegação Principal */}
          <section className="space-y-2">
            <p className="px-2 type-meta font-semibold uppercase tracking-wider text-slate-400">
              Menu
            </p>

            <button
              type="button"
              onClick={() => onSelectTab('clients')}
              className={`w-full h-12 flex items-center justify-between gap-2 px-4 rounded-2xl type-body font-semibold transition cursor-pointer ${
                activeTab === 'clients'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/25 ring-1 ring-white/15'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <ClipboardList className="w-4 h-4" />
                <span>{isAdmin ? 'Cadastros' : 'Clientes'}</span>
              </span>
              <span className="type-meta px-2 py-0.5 rounded-full bg-black/25">
                {clientsCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('exchanges')}
              className={`w-full h-12 flex items-center justify-between gap-2 px-4 rounded-2xl type-body font-semibold transition cursor-pointer ${
                activeTab === 'exchanges'
                  ? 'bg-gradient-to-r from-orange-600 to-amber-600 text-white shadow-lg shadow-orange-600/25 ring-1 ring-white/15'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4" />
                <span>Trocas</span>
              </span>
              <span
                className={`type-meta px-2 py-0.5 rounded-full ${
                  exchangesCount > 0 && activeTab !== 'exchanges'
                    ? 'bg-orange-500/25 text-orange-300 border border-orange-400/30'
                    : 'bg-black/25'
                }`}
              >
                {exchangesCount}
              </span>
            </button>

            {canAccessRoutes && (
              <button
                type="button"
                onClick={() => onSelectTab('routes')}
                className={`w-full h-12 flex items-center justify-between gap-2 px-4 rounded-2xl type-body font-semibold transition cursor-pointer ${
                  activeTab === 'routes'
                    ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-600/25 ring-1 ring-white/15'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Route className="w-4 h-4" />
                  <span>Rotas</span>
                </span>
                <span className="type-meta px-2 py-0.5 rounded-full bg-black/25">
                  {routesCount}
                </span>
              </button>
            )}

            {canAccessDrivers && (
              <button
                type="button"
                onClick={() => onSelectTab('drivers')}
                className={`w-full h-12 flex items-center justify-between gap-2 px-4 rounded-2xl type-body font-semibold transition cursor-pointer ${
                  activeTab === 'drivers'
                    ? 'bg-gradient-to-r from-sky-600 to-cyan-600 text-white shadow-lg shadow-sky-600/25 ring-1 ring-white/15'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Truck className="w-4 h-4" />
                  <span>Motoristas</span>
                </span>
                <span className="type-meta px-2 py-0.5 rounded-full bg-black/25">
                  {driversCount}
                </span>
              </button>
            )}

            {canAccessUsers && (
              <button
                type="button"
                onClick={() => onSelectTab('users')}
                className={`w-full h-12 flex items-center justify-between gap-2 px-4 rounded-2xl type-body font-semibold transition cursor-pointer ${
                  activeTab === 'users'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/25 ring-1 ring-white/15'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  <span>Usuários</span>
                </span>
                <span className="type-meta px-2 py-0.5 rounded-full bg-black/25">
                  {usersCount}
                </span>
              </button>
            )}

            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => onSelectTab('logs')}
                  className={`w-full h-12 flex items-center justify-between gap-2 px-4 rounded-2xl type-body font-semibold transition cursor-pointer ${
                    activeTab === 'logs'
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/25 ring-1 ring-white/15'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <History className="w-4 h-4" />
                    <span>Logs de Acesso</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectTab('reports')}
                  className={`w-full h-12 flex items-center justify-between gap-2 px-4 rounded-2xl type-body font-semibold transition cursor-pointer ${
                    activeTab === 'reports'
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg shadow-blue-600/25 ring-1 ring-white/15'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <FileBarChart2 className="w-4 h-4" />
                    <span>Relatórios</span>
                  </span>
                </button>
              </>
            )}

            {canCreateClient && (
              <button
                type="button"
                onClick={onNewClient}
                className="w-full h-12 flex items-center gap-2 px-4 rounded-2xl type-body font-semibold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-400/25 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isAdmin ? 'Novo cadastro' : 'Cadastrar cliente'}</span>
              </button>
            )}
          </section>

          {/* 2. Paradas da Rota */}
          <section className="space-y-2">
            <div className="flex items-center justify-between px-2">
              <p className="type-meta font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <Navigation className="w-4 h-4 text-emerald-400" />
                <span>
                  Paradas ({stops.length}/{MAX_ROUTE_STOPS})
                </span>
              </p>
              {stops.length > 0 && (
                <button
                  type="button"
                  onClick={onClearStops}
                  className="type-meta font-semibold text-red-400 hover:text-red-300 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Limpar
                </button>
              )}
            </div>

            {stops.length === 0 ? (
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4 type-meta text-slate-400">
                Toque em <strong className="text-slate-200">+ Parada</strong>{' '}
                nos cards para montar sua rota na ordem escolhida.
              </div>
            ) : (
              <div className="space-y-2">
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {stops.map((stop, index) => (
                    <div
                      key={stop.id}
                      className="flex items-center gap-2 p-2 rounded-2xl bg-white/6 border border-white/10"
                    >
                      <span className="w-6 h-6 rounded-full bg-emerald-500 text-white font-bold type-meta flex items-center justify-center shrink-0">
                        {index + 1}º
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="type-meta font-semibold text-white truncate">
                          {stop.name}
                        </p>
                        <p className="type-meta text-slate-400 truncate">
                          {stop.route || stop.location}
                        </p>
                      </div>
                      <div className="flex items-center shrink-0">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => onMoveStop(index, 'up')}
                          aria-label={`Subir parada ${index + 1}`}
                          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 disabled:opacity-25 cursor-pointer"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={index === stops.length - 1}
                          onClick={() => onMoveStop(index, 'down')}
                          aria-label={`Descer parada ${index + 1}`}
                          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 disabled:opacity-25 cursor-pointer"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveStop(stop.id)}
                          aria-label={`Remover ${stop.name}`}
                          className="p-1 rounded-lg text-slate-400 hover:text-red-400 hover:bg-white/10 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <a
                  href={multiMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-10 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold type-meta flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 transition"
                >
                  <Navigation className="w-4 h-4" />
                  <span>
                    Abrir rota no Maps ({stops.length}{' '}
                    {stops.length === 1 ? 'parada' : 'paradas'})
                  </span>
                </a>
              </div>
            )}
          </section>
        </div>

        {/* Rodapé da Sidebar */}
        <div className="p-4 border-t border-white/10 space-y-2">
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenBackup}
              className="w-full h-10 px-4 rounded-2xl type-meta font-semibold text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-400/25 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <HardDriveDownload className="w-4 h-4 text-blue-400" />
              <span>Backup de Dados</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenLgpd}
            className="w-full h-10 px-4 rounded-2xl type-meta font-medium text-slate-400 hover:text-emerald-300 hover:bg-white/8 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Privacidade e LGPD</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full h-10 px-4 rounded-2xl type-meta font-semibold text-slate-300 hover:text-red-300 hover:bg-white/8 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair da conta</span>
          </button>
        </div>
      </aside>
    </>
  );
}
