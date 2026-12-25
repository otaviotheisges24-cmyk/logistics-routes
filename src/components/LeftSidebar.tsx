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
} from 'lucide-react';
import type { AuthSession, Client, StorageMode } from '../types';
import {
  buildMultiStopGoogleMapsUrl,
  MAX_ROUTE_STOPS,
} from '../utils/maps';
import { getRoleLabel } from '../services/userService';

export type AppTab = 'clients' | 'exchanges' | 'routes' | 'drivers' | 'users';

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
  const canAccessRoutes = isAdmin || session.permissions.canAccessRoutes;
  const canAccessDrivers = isAdmin || session.permissions.canAccessDrivers;

  const multiMapsUrl = buildMultiStopGoogleMapsUrl(stops);

  const roleIconBg = isAdmin
    ? 'bg-blue-600'
    : isSalesperson
      ? 'bg-violet-600'
      : 'bg-indigo-600';

  const roleBadgeClass = isAdmin
    ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30'
    : isSalesperson
      ? 'bg-violet-500/20 text-violet-200 border border-violet-400/30'
      : 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/30';

  return (
    <>
      {/* Backdrop no mobile quando a sidebar estiver aberta */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Barra Lateral Esquerda */}
      <aside
        aria-label="Menu lateral"
        className={`fixed top-0 left-0 z-50 h-dvh w-80 max-w-[86vw] bg-slate-900 text-white border-r border-slate-800 flex flex-col transition-transform duration-200 ease-out shadow-2xl lg:shadow-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Cabeçalho da Sidebar + Botão Esconder */}
        <div className="px-4 py-4 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${roleIconBg}`}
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
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm truncate">RotaClientes</span>
                <span
                  className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full ${roleBadgeClass}`}
                >
                  {getRoleLabel(session.role)}
                </span>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-slate-400 truncate">
                <span className="truncate">{session.driverName}</span>
                <span>•</span>
                {storageMode === 'supabase' ? (
                  <span className="inline-flex items-center gap-0.5 text-emerald-400">
                    <Cloud className="w-3 h-3" />
                    Nuvem
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 text-amber-400">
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
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer shrink-0"
          >
            <PanelLeftClose className="w-5 h-5" />
          </button>
        </div>

        {/* Conteúdo rolável da Sidebar */}
        <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5">
          {/* 1. Navegação Principal (Cadastros, Rotas, Motoristas, Logins) */}
          <section className="space-y-1.5">
            <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Menu
            </p>

            <button
              type="button"
              onClick={() => onSelectTab('clients')}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                activeTab === 'clients'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <ClipboardList className="w-4 h-4" />
                <span>{isAdmin ? 'Cadastros' : 'Clientes'}</span>
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-black/20">
                {clientsCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('exchanges')}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                activeTab === 'exchanges'
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <ArrowLeftRight className="w-4 h-4" />
                <span>Trocas</span>
              </span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full ${
                  exchangesCount > 0 && activeTab !== 'exchanges'
                    ? 'bg-orange-500/25 text-orange-300'
                    : 'bg-black/20'
                }`}
              >
                {exchangesCount}
              </span>
            </button>

            {canAccessRoutes && (
              <button
                type="button"
                onClick={() => onSelectTab('routes')}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  activeTab === 'routes'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Route className="w-4 h-4" />
                  <span>Rotas</span>
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-black/20">
                  {routesCount}
                </span>
              </button>
            )}

            {canAccessDrivers && (
              <button
                type="button"
                onClick={() => onSelectTab('drivers')}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  activeTab === 'drivers'
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Truck className="w-4 h-4" />
                  <span>Motoristas</span>
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-black/20">
                  {driversCount}
                </span>
              </button>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => onSelectTab('users')}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  activeTab === 'users'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Users className="w-4 h-4" />
                  <span>Usuários</span>
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-black/20">
                  {usersCount}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onNewClient}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isAdmin ? 'Novo cadastro' : 'Cadastrar cliente'}</span>
            </button>
          </section>

          {/* 2. Paradas da Rota (na ordem selecionada) */}
          <section className="space-y-2">
            <div className="flex items-center justify-between px-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5 text-emerald-400" />
                <span>
                  Paradas ({stops.length}/{MAX_ROUTE_STOPS})
                </span>
              </p>
              {stops.length > 0 && (
                <button
                  type="button"
                  onClick={onClearStops}
                  className="text-[11px] font-semibold text-red-400 hover:text-red-300 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Limpar
                </button>
              )}
            </div>

            {stops.length === 0 ? (
              <div className="rounded-xl bg-slate-800/60 border border-slate-800 px-3 py-3 text-xs text-slate-400 leading-relaxed">
                Toque em <strong className="text-slate-200">+ Parada</strong>{' '}
                nos cards para montar sua rota na ordem escolhida.
              </div>
            ) : (
              <div className="space-y-2">
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
                  {stops.map((stop, index) => (
                    <div
                      key={stop.id}
                      className="flex items-center gap-2 p-2 rounded-xl bg-slate-800/90 border border-slate-700/80"
                    >
                      <span className="w-6 h-6 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {index + 1}º
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-white truncate">
                          {stop.name}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {stop.route || stop.location}
                        </p>
                      </div>
                      <div className="flex items-center shrink-0">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => onMoveStop(index, 'up')}
                          aria-label={`Subir parada ${index + 1}`}
                          className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-700 disabled:opacity-25 cursor-pointer"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={index === stops.length - 1}
                          onClick={() => onMoveStop(index, 'down')}
                          aria-label={`Descer parada ${index + 1}`}
                          className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-700 disabled:opacity-25 cursor-pointer"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveStop(stop.id)}
                          aria-label={`Remover ${stop.name}`}
                          className="p-1 rounded text-slate-400 hover:text-red-400 hover:bg-slate-700 cursor-pointer"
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
                  className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 transition"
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
        <div className="p-3 border-t border-slate-800 space-y-1">
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenBackup}
              className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/25 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <HardDriveDownload className="w-4 h-4 text-blue-400" />
              <span>Backup de Dados</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenLgpd}
            className="w-full py-2 px-3 rounded-xl text-xs font-medium text-slate-400 hover:text-emerald-300 hover:bg-slate-800 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Privacidade e LGPD</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold text-slate-300 hover:text-red-300 hover:bg-slate-800 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair da conta</span>
          </button>
        </div>
      </aside>
    </>
  );
}
