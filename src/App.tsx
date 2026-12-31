import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  LogOut,
  MapPin,
  RefreshCw,
  X,
  Info,
  ChevronLeft,
  ChevronRight,
  PanelLeftOpen,
  PanelLeftClose,
  Route,
  Truck,
} from 'lucide-react';
import type {
  AppUser,
  AppUserInput,
  AuthSession,
  Client,
  ClientInput,
  DeliveryRoute,
} from './types';
import {
  consumeSessionExpiredFlag,
  isSessionExpired,
  restoreSession,
  signOut,
} from './services/authService';
import {
  createClientRecord,
  deleteClientRecord,
  getStorageMode,
  listClients,
  updateClientRecord,
} from './services/clientService';
import {
  createUserRecord,
  deleteUserRecord,
  getRoleLabel,
  listUsers,
  updateUserRecord,
} from './services/userService';
import {
  createRouteRecord,
  deleteRouteRecord,
  listRoutes,
  updateRouteRecord,
} from './services/routeService';
import { MAX_ROUTE_STOPS, normalizeText } from './utils/maps';
import { LoginScreen } from './components/LoginScreen';
import { ClientCard } from './components/ClientCard';
import { ClientFormModal } from './components/ClientFormModal';
import { UsersTab } from './components/UsersTab';
import { RouteBuilderBar } from './components/RouteBuilderBar';
import { LeftSidebar, type AppTab } from './components/LeftSidebar';
import { BottomNavPill } from './components/BottomNavPill';
import { RoutesModal } from './components/RoutesModal';
import { RoutesTab } from './components/RoutesTab';
import { DriversTab } from './components/DriversTab';
import { LgpdModal } from './components/LgpdModal';
import { ExchangesTab } from './components/ExchangesTab';
import { BackupModal } from './components/BackupModal';
import { LogsTab } from './components/LogsTab';
import { ReportsTab } from './components/ReportsTab';
import { recordCompletedExchanges } from './services/exchangeHistoryService';

interface LightboxState {
  photos: string[];
  index: number;
  clientName: string;
}

function uniqueSorted(values: string[]): string[] {
  return Array.from(
    new Set(values.map((v) => v.trim()).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

export function App() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState('');
  const [activeTab, setActiveTab] = useState<AppTab>('clients');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );

  const [clients, setClients] = useState<Client[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [routes, setRoutes] = useState<DeliveryRoute[]>([]);
  const [loadingClients, setLoadingClients] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [search, setSearch] = useState('');

  const [routeFilter, setRouteFilter] = useState('');
  const [driverFilter, setDriverFilter] = useState('');
  const [pageSize, setPageSize] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isRoutesModalOpen, setIsRoutesModalOpen] = useState(false);
  const [isLgpdOpen, setIsLgpdOpen] = useState(false);
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [routeStopIds, setRouteStopIds] = useState<string[]>([]);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const [showLocalBanner, setShowLocalBanner] = useState(true);
  const [toast, setToast] = useState('');

  const storageMode = getStorageMode();
  const isAdmin = session?.role === 'admin';
  const isSalesperson = session?.role === 'salesperson';
  const perms = session?.permissions;
  const canCreateClient = Boolean(perms?.canCreateClient);
  const canEditClient = Boolean(perms?.canEditClient);
  const canDeleteClient = Boolean(perms?.canDeleteClient);
  const canAddBonus = Boolean(perms?.canAddBonus);
  const canAccessRoutes = Boolean(
    perms?.canAccessRoutes ||
      perms?.canCreateRoute ||
      perms?.canEditRoute ||
      perms?.canDeleteRoute,
  );
  const canCreateRoute = Boolean(perms?.canCreateRoute);
  const canEditRoute = Boolean(perms?.canEditRoute);
  const canDeleteRoute = Boolean(perms?.canDeleteRoute);
  const canAccessDrivers = Boolean(
    perms?.canAccessDrivers ||
      perms?.canCreateDriver ||
      perms?.canEditDriver ||
      perms?.canDeleteDriver,
  );
  const canCreateDriver = Boolean(perms?.canCreateDriver);
  const canEditDriver = Boolean(perms?.canEditDriver);
  const canDeleteDriver = Boolean(perms?.canDeleteDriver);
  const canCreateUser = Boolean(perms?.canCreateUser);
  const canEditUser = Boolean(perms?.canEditUser);
  const canDeleteUser = Boolean(perms?.canDeleteUser);
  const canAccessUsers = Boolean(
    perms?.canAccessUsers ||
      canCreateUser ||
      canEditUser ||
      canDeleteUser ||
      canCreateDriver ||
      canEditDriver,
  );

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? '' : current));
    }, 3000);
  }

  const loadData = useCallback(async () => {
    setLoadingClients(true);
    setErrorMessage('');
    try {
      const [clientsData, usersData, routesData] = await Promise.all([
        listClients(),
        listUsers(),
        listRoutes(),
      ]);
      setClients(clientsData);
      setUsers(usersData);
      setRoutes(routesData);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Erro ao carregar dados.',
      );
    } finally {
      setLoadingClients(false);
    }
  }, []);

  useEffect(() => {
    restoreSession()
      .then((restored) => {
        setSession(restored);
        if (!restored && consumeSessionExpiredFlag()) {
          setSessionExpiredNotice(
            'Sua sessão expirou após 60 minutos. Faça login novamente por segurança.',
          );
        }
      })
      .finally(() => {
        setCheckingAuth(false);
      });
  }, []);

  useEffect(() => {
    if (session) {
      loadData();
    }
  }, [session, loadData]);

  // Expiração automática de sessão após 60 minutos (funciona também ao retomar do celular em segundo plano)
  useEffect(() => {
    if (!session) return;

    const expireNow = () => {
      void signOut();
      setSession(null);
      setClients([]);
      setUsers([]);
      setRouteStopIds([]);
      setActiveTab('clients');
      setSessionExpiredNotice(
        'Sua sessão expirou após 60 minutos. Faça login novamente por segurança.',
      );
    };

    const checkExpiration = () => {
      if (isSessionExpired(session.expiresAt)) {
        expireNow();
      }
    };

    const remainingMs = session.expiresAt - Date.now();
    if (remainingMs <= 0) {
      expireNow();
      return;
    }

    const timerId = window.setTimeout(expireNow, remainingMs);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkExpiration();
      }
    };

    window.addEventListener('focus', checkExpiration);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener('focus', checkExpiration);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [session]);

  function handleLoginSuccess(newSession: AuthSession) {
    setSessionExpiredNotice('');
    setSession(newSession);
    setActiveTab('clients');
  }

  function closeSidebarOnMobile() {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }

  const driverUsers = useMemo(
    () =>
      users
        .filter((u) => u.role === 'driver')
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    [users],
  );

  const driverOptions = useMemo(
    () =>
      uniqueSorted([
        ...driverUsers.filter((u) => u.active).map((u) => u.name),
        ...clients.map((c) => c.driver),
      ]),
    [driverUsers, clients],
  );

  const routeOptions = useMemo(
    () =>
      uniqueSorted([
        ...routes.map((r) => r.name),
        ...clients.map((c) => c.route),
      ]),
    [routes, clients],
  );

  const salespersonOptions = useMemo(
    () =>
      uniqueSorted([
        ...clients.map((c) => c.salesperson),
        ...users.filter((u) => u.role === 'salesperson').map((u) => u.name),
      ]),
    [clients, users],
  );

  const activeFiltersCount = (routeFilter ? 1 : 0) + (driverFilter ? 1 : 0);

  const filteredClients = useMemo(() => {
    const query = normalizeText(search);
    return clients.filter((client) => {
      if (routeFilter && client.route !== routeFilter) return false;
      if (driverFilter && client.driver !== driverFilter) return false;
      if (!query) return true;

      const exchangesText = (client.exchanges ?? [])
        .map((e) => e.product)
        .join(' ');
      const haystack = normalizeText(
        `${client.name} ${client.location} ${client.phone} ${client.notes} ${client.driver} ${client.route} ${client.salesperson} ${exchangesText}`,
      );
      return haystack.includes(query);
    });
  }, [clients, search, routeFilter, driverFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, routeFilter, driverFilter, pageSize]);

  const totalPages =
    pageSize > 0 ? Math.max(1, Math.ceil(filteredClients.length / pageSize)) : 1;

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedClients = useMemo(() => {
    if (pageSize <= 0) return filteredClients;
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredClients.slice(start, start + pageSize);
  }, [filteredClients, pageSize, safeCurrentPage]);

  function clearAllFilters() {
    setSearch('');
    setRouteFilter('');
    setDriverFilter('');
  }

  async function handleSaveClient(input: ClientInput, editingId?: string) {
    if (editingId) {
      const updated = await updateClientRecord(editingId, input);
      setClients((prev) =>
        prev
          .map((item) => (item.id === editingId ? updated : item))
          .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
      );
      showToast('Cadastro atualizado com sucesso!');
    } else {
      const created = await createClientRecord(input);
      setClients((prev) =>
        [created, ...prev].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
      );
      showToast(
        isAdmin
          ? 'Cliente cadastrado com sucesso!'
          : 'Nova rota cadastrada com sucesso!',
      );
    }
  }

  const routeStops = useMemo(() => {
    const byId = new Map(clients.map((c) => [c.id, c]));
    return routeStopIds
      .map((id) => byId.get(id))
      .filter((item): item is Client => Boolean(item));
  }, [clients, routeStopIds]);

  function handleToggleStop(client: Client) {
    setRouteStopIds((prev) => {
      if (prev.includes(client.id)) {
        showToast(`"${client.name}" removida da rota.`);
        return prev.filter((id) => id !== client.id);
      }
      if (prev.length >= MAX_ROUTE_STOPS) {
        showToast(`Limite máximo de ${MAX_ROUTE_STOPS} paradas atingido.`);
        return prev;
      }
      const nextOrder = prev.length + 1;
      showToast(`${nextOrder}ª parada adicionada: ${client.name}`);
      return [...prev, client.id];
    });
  }

  function handleMoveStop(index: number, direction: 'up' | 'down') {
    setRouteStopIds((prev) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  }

  function handleRemoveStop(clientId: string) {
    setRouteStopIds((prev) => prev.filter((id) => id !== clientId));
  }

  function handleClearStops() {
    setRouteStopIds([]);
    showToast('Rota limpa.');
  }

  async function handleDeleteClient(client: Client) {
    if (!canDeleteClient) return;
    await deleteClientRecord(client.id);
    setClients((prev) => prev.filter((item) => item.id !== client.id));
    setRouteStopIds((prev) => prev.filter((id) => id !== client.id));
    showToast('Cliente excluído.');
  }

  async function handleClearExchanges(client: Client) {
    await recordCompletedExchanges(client, session?.driverName || 'Equipe');
    const updated = await updateClientRecord(client.id, {
      name: client.name,
      location: client.location,
      latitude: client.latitude,
      longitude: client.longitude,
      phone: client.phone,
      notes: client.notes,
      driver: client.driver,
      route: client.route,
      salesperson: client.salesperson,
      exchanges: [],
      bonus: client.bonus,
    });
    setClients((prev) =>
      prev.map((item) => (item.id === client.id ? updated : item)),
    );
    showToast(`Trocas de ${client.name} registradas e concluídas!`);
  }

  async function handleCreateUser(input: AppUserInput) {
    const created = await createUserRecord(input);
    setUsers((prev) => [...prev, created]);
    showToast(
      created.role === 'driver'
        ? `Motorista "${created.name}" adicionado aos Usuários e Motoristas!`
        : 'Usuário criado com sucesso!',
    );
  }

  async function handleUpdateUser(id: string, input: AppUserInput) {
    const updated = await updateUserRecord(id, input);
    setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
    showToast('Usuário atualizado!');
  }

  async function handleDeleteUser(id: string) {
    await deleteUserRecord(id);
    setUsers((prev) => prev.filter((u) => u.id !== id));
    showToast('Usuário excluído.');
  }

  async function handleCreateRoute(name: string) {
    const created = await createRouteRecord(name);
    setRoutes((prev) =>
      [...prev, created].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    );
    showToast(`Rota "${created.name}" cadastrada!`);
  }

  async function handleUpdateRoute(id: string, name: string) {
    const updated = await updateRouteRecord(id, name);
    setRoutes((prev) =>
      prev
        .map((r) => (r.id === id ? updated : r))
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    );
    showToast('Rota atualizada!');
  }

  async function handleDeleteRoute(id: string) {
    const target = routes.find((r) => r.id === id);
    await deleteRouteRecord(id);
    setRoutes((prev) => prev.filter((r) => r.id !== id));
    if (target && routeFilter === target.name) {
      setRouteFilter('');
    }
    showToast('Rota excluída.');
  }

  async function handleLogout() {
    await signOut();
    setSessionExpiredNotice('');
    setSession(null);
    setClients([]);
    setUsers([]);
    setRouteStopIds([]);
    setActiveTab('clients');
    clearAllFilters();
  }

  function openNewClientModal() {
    setEditingClient(null);
    setIsModalOpen(true);
    closeSidebarOnMobile();
  }

  function openEditClientModal(client: Client) {
    setEditingClient(client);
    setIsModalOpen(true);
  }

  function handleOpenPhoto(
    photos: string[],
    index: number,
    clientName: string,
  ) {
    setLightbox({ photos, index, clientName });
  }

  if (checkingAuth) {
    return (
      <div className="relative min-h-dvh flex items-center justify-center text-white">
        <div className="ambient-bg" aria-hidden="true" />
        <div className="relative z-10 flex items-center gap-4 text-slate-200">
          <MapPin className="w-6 h-6 text-blue-400 animate-pulse" />
          <span className="type-body font-medium">Carregando...</span>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <LoginScreen
        onLoginSuccess={handleLoginSuccess}
        notice={sessionExpiredNotice}
      />
    );
  }

  const effectiveTab: AppTab =
    activeTab === 'users' && canAccessUsers
      ? 'users'
      : activeTab === 'logs' && isAdmin
        ? 'logs'
        : activeTab === 'reports' && isAdmin
          ? 'reports'
          : activeTab === 'exchanges'
            ? 'exchanges'
            : activeTab === 'routes' && canAccessRoutes
              ? 'routes'
              : activeTab === 'drivers' && canAccessDrivers
                ? 'drivers'
                : 'clients';

  const exchangesCount = clients.filter(
    (c) => c.exchanges && c.exchanges.length > 0,
  ).length;

  const showClientsView = effectiveTab === 'clients';
  const showBottomRouteBar = showClientsView && routeStops.length > 0 && !sidebarOpen;

  const roleBadgeClass = isAdmin
    ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30'
    : isSalesperson
      ? 'bg-violet-500/20 text-violet-200 border border-violet-400/30'
      : 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/30';

  const fabClass = isAdmin
    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-blue-600/35'
    : isSalesperson
      ? 'bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 shadow-violet-600/35'
      : 'bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 shadow-indigo-600/35';

  return (
    <div className="relative min-h-dvh text-slate-100">
      {/* Camada de Luz Ambiente */}
      <div className="ambient-bg" aria-hidden="true" />
      {/* Barra Lateral Esquerda (com opção de esconder) */}
      <LeftSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        session={session}
        storageMode={storageMode}
        activeTab={effectiveTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          closeSidebarOnMobile();
        }}
        clientsCount={clients.length}
        exchangesCount={exchangesCount}
        routesCount={routes.length}
        driversCount={driverUsers.length}
        usersCount={users.length}
        stops={routeStops}
        onMoveStop={handleMoveStop}
        onRemoveStop={handleRemoveStop}
        onClearStops={handleClearStops}
        onNewClient={openNewClientModal}
        onOpenBackup={() => {
          setIsBackupOpen(true);
          closeSidebarOnMobile();
        }}
        onOpenLgpd={() => {
          setIsLgpdOpen(true);
          closeSidebarOnMobile();
        }}
        onLogout={handleLogout}
      />

      {/* Área Principal (grade de 8 pontos + vidro) */}
      <div
        className={`relative z-10 min-h-dvh transition-[padding] duration-200 ease-out ${
          sidebarOpen ? 'lg:pl-80' : 'lg:pl-0'
        } ${showBottomRouteBar ? 'pb-52 lg:pb-40' : 'pb-36 lg:pb-24'}`}
      >
        {/* Cabeçalho de vidro fixo */}
        <header className="sticky top-0 z-30 glass-header text-white">
          <div className="max-w-2xl mx-auto p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-4 min-w-0">
                <button
                  type="button"
                  onClick={() => setSidebarOpen((prev) => !prev)}
                  title={sidebarOpen ? 'Esconder menu lateral' : 'Mostrar menu lateral'}
                  aria-label={sidebarOpen ? 'Esconder menu lateral' : 'Mostrar menu lateral'}
                  className="relative w-10 h-10 rounded-2xl bg-white/8 hover:bg-white/15 border border-white/12 text-slate-200 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
                >
                  {sidebarOpen ? (
                    <PanelLeftClose className="w-5 h-5" />
                  ) : (
                    <PanelLeftOpen className="w-5 h-5" />
                  )}
                  {!sidebarOpen && routeStops.length > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-emerald-500 type-meta font-bold text-white flex items-center justify-center">
                      {routeStops.length}
                    </span>
                  )}
                </button>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="type-heading text-white truncate">
                      {effectiveTab === 'users'
                        ? 'Usuários'
                        : effectiveTab === 'logs'
                          ? 'Logs de Acesso'
                          : effectiveTab === 'reports'
                            ? 'Relatórios'
                            : effectiveTab === 'exchanges'
                              ? 'Lista de Trocas'
                              : effectiveTab === 'routes'
                                ? 'Cadastro de Rotas'
                                : effectiveTab === 'drivers'
                                  ? 'Motoristas'
                                  : 'RotaClientes'}
                    </h1>
                    <span
                      className={`type-meta font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${roleBadgeClass}`}
                    >
                      {getRoleLabel(session.role)}
                    </span>
                  </div>
                  <p className="type-meta text-slate-400 truncate">
                    Olá, {session.driverName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={loadData}
                  disabled={loadingClients}
                  aria-label="Atualizar dados"
                  className="w-10 h-10 rounded-2xl bg-white/6 hover:bg-white/12 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${loadingClients ? 'animate-spin' : ''}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sair"
                  className="w-10 h-10 rounded-2xl bg-white/6 hover:bg-red-500/20 border border-white/10 text-slate-300 hover:text-red-300 flex items-center justify-center transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Barra de busca + Filtros de Rota e Motorista */}
            {showClientsView && (
              <div className="space-y-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={
                      isAdmin
                        ? 'Buscar cliente, rota, motorista ou vendedor...'
                        : 'Pesquisar rota ou cliente...'
                    }
                    className="glass-input w-full h-12 pl-10 pr-10 rounded-2xl type-body transition"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      aria-label="Limpar busca"
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Filtros: Rota e Motorista */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="relative">
                    <Route className="w-4 h-4 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={routeFilter}
                      onChange={(e) => setRouteFilter(e.target.value)}
                      aria-label="Filtrar por rota"
                      className={`w-full h-10 pl-9 pr-3 rounded-2xl border type-meta font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 transition cursor-pointer ${
                        routeFilter
                          ? 'bg-indigo-500/25 border-indigo-400/60 text-white'
                          : 'bg-white/6 border-white/12 text-slate-200'
                      }`}
                    >
                      <option value="" className="bg-slate-900 text-white">
                        Todas as rotas
                      </option>
                      {routeOptions.map((opt) => (
                        <option
                          key={opt}
                          value={opt}
                          className="bg-slate-900 text-white"
                        >
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="relative">
                    <Truck className="w-4 h-4 text-sky-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={driverFilter}
                      onChange={(e) => setDriverFilter(e.target.value)}
                      aria-label="Filtrar por motorista"
                      className={`w-full h-10 pl-9 pr-3 rounded-2xl border type-meta font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 transition cursor-pointer ${
                        driverFilter
                          ? 'bg-sky-500/25 border-sky-400/60 text-white'
                          : 'bg-white/6 border-white/12 text-slate-200'
                      }`}
                    >
                      <option value="" className="bg-slate-900 text-white">
                        Todos os motoristas
                      </option>
                      {driverOptions.map((opt) => (
                        <option
                          key={opt}
                          value={opt}
                          className="bg-slate-900 text-white"
                        >
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Conteúdo Principal (grade 8pt: p-4, space-y-4) */}
        <main className="max-w-2xl mx-auto p-4 space-y-4">
          {effectiveTab === 'users' ? (
            <UsersTab
              users={users}
              currentUserId={session.userId}
              canCreateUser={canCreateUser || canCreateDriver}
              canEditUser={canEditUser || canEditDriver}
              canDeleteUser={canDeleteUser}
              onCreateUser={handleCreateUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={handleDeleteUser}
            />
          ) : effectiveTab === 'logs' ? (
            <LogsTab />
          ) : effectiveTab === 'reports' ? (
            <ReportsTab
              clients={clients}
              users={users}
              routeOptions={routeOptions}
            />
          ) : effectiveTab === 'exchanges' ? (
            <ExchangesTab
              clients={clients}
              routeOptions={routeOptions}
              driverOptions={driverOptions}
              onEditClient={openEditClientModal}
              onClearExchanges={handleClearExchanges}
            />
          ) : effectiveTab === 'routes' ? (
            <RoutesTab
              routes={routes}
              clients={clients}
              canCreate={canCreateRoute}
              canEdit={canEditRoute}
              canDelete={canDeleteRoute}
              onCreateRoute={handleCreateRoute}
              onUpdateRoute={handleUpdateRoute}
              onDeleteRoute={handleDeleteRoute}
              onFilterByRoute={(routeName) => {
                setRouteFilter(routeName);
                setActiveTab('clients');
              }}
            />
          ) : effectiveTab === 'drivers' ? (
            <DriversTab
              driverUsers={driverUsers}
              clients={clients}
              canCreateDriver={canCreateDriver}
              canEditDriver={canEditDriver}
              canDeleteDriver={canDeleteDriver}
              onManageUsers={() => setActiveTab('users')}
              onDeleteDriver={handleDeleteUser}
              onFilterByDriver={(driverName) => {
                setDriverFilter(driverName);
                setActiveTab('clients');
              }}
            />
          ) : (
            <>
              {/* Aviso discreto do modo local (apenas no Painel Admin) */}
              {isAdmin && storageMode === 'local' && showLocalBanner && (
                <div className="glass-card rounded-2xl p-4 flex items-start gap-2 type-meta text-blue-100">
                  <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <p className="flex-1">
                    <strong>Modo demonstração local:</strong> os dados ficam salvos
                    neste aparelho.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowLocalBanner(false)}
                    aria-label="Fechar aviso"
                    className="text-slate-400 hover:text-white p-1 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Erro de carregamento */}
              {errorMessage && (
                <div className="rounded-2xl bg-red-500/15 border border-red-400/30 p-4 type-body text-red-200 font-medium">
                  {errorMessage}
                </div>
              )}

              {/* Filtros ativos */}
              {activeFiltersCount > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  {routeFilter && (
                    <span className="inline-flex items-center gap-2 type-meta font-semibold bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 px-3 py-1 rounded-full">
                      Rota: {routeFilter}
                      <button
                        type="button"
                        onClick={() => setRouteFilter('')}
                        aria-label="Remover filtro de rota"
                        className="hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  )}
                  {driverFilter && (
                    <span className="inline-flex items-center gap-2 type-meta font-semibold bg-sky-500/20 border border-sky-400/30 text-sky-200 px-3 py-1 rounded-full">
                      Motorista: {driverFilter}
                      <button
                        type="button"
                        onClick={() => setDriverFilter('')}
                        aria-label="Remover filtro de motorista"
                        className="hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  )}
                </div>
              )}

              {/* Contador + Seletor de quantidade por página */}
              <div className="flex items-center justify-between gap-2 flex-wrap px-1">
                <div className="flex items-center gap-2">
                  <span className="type-meta font-semibold uppercase tracking-wider text-slate-400">
                    {filteredClients.length}{' '}
                    {filteredClients.length === 1
                      ? 'cadastro'
                      : 'cadastros'}
                  </span>
                  {(search || activeFiltersCount > 0) && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="type-meta font-semibold text-blue-400 hover:text-blue-300 hover:underline cursor-pointer"
                    >
                      Limpar filtros
                    </button>
                  )}
                </div>

                <label className="flex items-center gap-2 type-meta font-medium text-slate-400">
                  <span>Exibir:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    aria-label="Quantidade de clientes por página"
                    className="px-2 py-1 rounded-xl border border-white/15 bg-white/8 text-slate-100 type-meta font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value={10} className="bg-slate-900">10</option>
                    <option value={20} className="bg-slate-900">20</option>
                    <option value={50} className="bg-slate-900">50</option>
                    <option value={100} className="bg-slate-900">100</option>
                    <option value={0} className="bg-slate-900">Todos</option>
                  </select>
                </label>
              </div>

              {/* Lista de Clientes / Rotas */}
              {loadingClients && clients.length === 0 ? (
                <div className="py-12 text-center text-slate-400 type-body">
                  Carregando cadastros...
                </div>
              ) : filteredClients.length === 0 ? (
                <div className="glass-card rounded-3xl p-8 text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-white/8 border border-white/12 text-slate-400 flex items-center justify-center mx-auto">
                    <MapPin className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h2 className="type-heading text-white">
                      {search || activeFiltersCount > 0
                        ? 'Nenhum resultado encontrado'
                        : 'Nenhum cadastro ainda'}
                    </h2>
                    <p className="type-body text-slate-400">
                      {search || activeFiltersCount > 0
                        ? 'Tente ajustar a pesquisa ou limpar os filtros.'
                        : 'Toque no botão abaixo para fazer o primeiro cadastro.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openNewClientModal}
                    className="inline-flex items-center gap-2 h-12 px-6 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-semibold type-body shadow-lg shadow-blue-600/25 cursor-pointer transition"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isAdmin ? 'Cadastrar cliente' : 'Nova rota'}</span>
                  </button>
                </div>
              ) : (
                <>
                  <div className="space-y-4">
                    {paginatedClients.map((client) => {
                      const stopIdx = routeStopIds.indexOf(client.id);
                      return (
                        <ClientCard
                          key={client.id}
                          client={client}
                          canEdit={canEditClient}
                          canDelete={canDeleteClient}
                          stopOrder={stopIdx >= 0 ? stopIdx + 1 : null}
                          onToggleStop={handleToggleStop}
                          onEdit={openEditClientModal}
                          onDelete={handleDeleteClient}
                        />
                      );
                    })}
                  </div>

                  {/* Paginação */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between gap-2 pt-2">
                      <button
                        type="button"
                        disabled={safeCurrentPage <= 1}
                        onClick={() => {
                          setCurrentPage((p) => Math.max(1, p - 1));
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="h-10 px-4 rounded-2xl glass-card text-slate-200 font-semibold type-meta flex items-center gap-1 hover:bg-white/12 disabled:opacity-35 cursor-pointer transition"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Anterior</span>
                      </button>

                      <span className="type-meta font-semibold text-slate-300">
                        Página {safeCurrentPage} de {totalPages}
                      </span>

                      <button
                        type="button"
                        disabled={safeCurrentPage >= totalPages}
                        onClick={() => {
                          setCurrentPage((p) => Math.min(totalPages, p + 1));
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="h-10 px-4 rounded-2xl glass-card text-slate-200 font-semibold type-meta flex items-center gap-1 hover:bg-white/12 disabled:opacity-35 cursor-pointer transition"
                      >
                        <span>Próxima</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </main>
      </div>

      {/* Botão Flutuante: Novo Cliente (respeitando permissão canCreateClient) */}
      {showClientsView && canCreateClient && (
        <button
          type="button"
          onClick={openNewClientModal}
          className={`fixed right-4 lg:right-5 z-30 h-12 lg:h-14 px-4 lg:px-5 rounded-full active:scale-95 text-white font-semibold type-body lg:text-base shadow-xl flex items-center gap-2 transition-all cursor-pointer ${
            showBottomRouteBar
              ? 'bottom-40 lg:bottom-20'
              : 'bottom-24 lg:bottom-5'
          } ${fabClass}`}
        >
          <Plus className="w-5 h-5" />
          <span>{isAdmin ? 'Novo cliente' : 'Nova rota'}</span>
        </button>
      )}

      {/* Barra inferior rápida de paradas quando o menu lateral estiver escondido */}
      {showBottomRouteBar && (
        <RouteBuilderBar
          stops={routeStops}
          onMoveStop={handleMoveStop}
          onRemoveStop={handleRemoveStop}
          onClearStops={handleClearStops}
        />
      )}

      {/* Pílula flutuante inferior (somente ícones, foco no polegar no celular) */}
      <BottomNavPill
        activeTab={effectiveTab}
        onSelectTab={setActiveTab}
        exchangesCount={exchangesCount}
        canAccessRoutes={canAccessRoutes}
        canAccessDrivers={canAccessDrivers}
        canAccessUsers={canAccessUsers}
        isAdmin={isAdmin}
      />

      {/* Modal de Cadastro / Edição */}
      <ClientFormModal
        isOpen={isModalOpen}
        panelMode={session.role}
        defaultDriverName={session.role === 'driver' ? session.driverName : ''}
        defaultSalespersonName={
          session.role === 'salesperson' ? session.driverName : ''
        }
        editingClient={editingClient}
        driverSuggestions={driverOptions}
        routeSuggestions={routeOptions}
        salespersonSuggestions={salespersonOptions}
        canManageRoutes={canCreateRoute}
        canAddBonus={canAddBonus}
        onOpenManageRoutes={() => setIsRoutesModalOpen(true)}
        onOpenPhoto={handleOpenPhoto}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveClient}
      />

      {/* Modal dedicado de Cadastro / Gerenciamento de Rotas */}
      {canCreateRoute && (
        <RoutesModal
          isOpen={isRoutesModalOpen}
          routes={routes}
          canDelete={canDeleteRoute}
          onClose={() => setIsRoutesModalOpen(false)}
          onCreateRoute={handleCreateRoute}
          onUpdateRoute={handleUpdateRoute}
          onDeleteRoute={handleDeleteRoute}
        />
      )}

      {/* Lightbox para visualizar fotos ampliadas */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="w-full max-w-lg flex items-center justify-between text-white mb-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">
                {lightbox.clientName}
              </p>
              <p className="text-xs text-slate-400">
                Foto {lightbox.index + 1} de {lightbox.photos.length}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Fechar foto"
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            className="relative w-full max-w-lg flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightbox.photos[lightbox.index]}
              alt={`Foto ${lightbox.index + 1} de ${lightbox.clientName}`}
              className="max-h-[75dvh] w-auto max-w-full rounded-2xl object-contain shadow-2xl"
            />

            {lightbox.photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setLightbox((prev) =>
                      prev
                        ? {
                            ...prev,
                            index:
                              (prev.index - 1 + prev.photos.length) %
                              prev.photos.length,
                          }
                        : null,
                    )
                  }
                  aria-label="Foto anterior"
                  className="absolute left-2 p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLightbox((prev) =>
                      prev
                        ? {
                            ...prev,
                            index: (prev.index + 1) % prev.photos.length,
                          }
                        : null,
                    )
                  }
                  aria-label="Próxima foto"
                  className="absolute right-2 p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal de Privacidade e LGPD */}
      <LgpdModal isOpen={isLgpdOpen} onClose={() => setIsLgpdOpen(false)} />

      {/* Modal de Backup Manual (exclusivo do Administrador) */}
      {isAdmin && (
        <BackupModal
          isOpen={isBackupOpen}
          clients={clients}
          routes={routes}
          users={users}
          onClose={() => setIsBackupOpen(false)}
          onRestoreComplete={async () => {
            await loadData();
            showToast('Backup restaurado com sucesso!');
          }}
        />
      )}

      {/* Toast de feedback */}
      {toast && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-sm font-medium px-4 py-2.5 rounded-full shadow-lg whitespace-nowrap ${
            showBottomRouteBar ? 'bottom-36' : 'bottom-22'
          }`}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
