import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Search,
  X,
  Route,
  Truck,
  Pencil,
  CheckCircle2,
  Navigation,
  Package,
  ClipboardCopy,
  Check,
  FileDown,
} from 'lucide-react';
import type { Client } from '../types';
import {
  buildGoogleMapsUrl,
  buildWazeUrl,
  normalizeText,
} from '../utils/maps';
import { generateExchangesPdf } from '../utils/exchangesPdf';

interface ExchangesTabProps {
  clients: Client[];
  routeOptions: string[];
  driverOptions: string[];
  onEditClient: (client: Client) => void;
  onClearExchanges: (client: Client) => Promise<void>;
}

export function ExchangesTab({
  clients,
  routeOptions,
  driverOptions,
  onEditClient,
  onClearExchanges,
}: ExchangesTabProps) {
  const [search, setSearch] = useState('');
  const [routeFilter, setRouteFilter] = useState('');
  const [driverFilter, setDriverFilter] = useState('');
  const [confirmClearId, setConfirmClearId] = useState<string | null>(null);
  const [clearingId, setClearingId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const clientsWithExchanges = useMemo(
    () => clients.filter((c) => c.exchanges && c.exchanges.length > 0),
    [clients],
  );

  const filtered = useMemo(() => {
    const query = normalizeText(search);
    return clientsWithExchanges.filter((client) => {
      if (routeFilter && client.route !== routeFilter) return false;
      if (driverFilter && client.driver !== driverFilter) return false;
      if (!query) return true;
      const productsText = client.exchanges.map((e) => e.product).join(' ');
      const haystack = normalizeText(
        `${client.name} ${client.route} ${client.driver} ${productsText}`,
      );
      return haystack.includes(query);
    });
  }, [clientsWithExchanges, search, routeFilter, driverFilter]);

  const totalUnits = useMemo(
    () =>
      filtered.reduce(
        (sum, client) =>
          sum + client.exchanges.reduce((acc, item) => acc + item.quantity, 0),
        0,
      ),
    [filtered],
  );

  // Soma consolidada por produto para facilitar o carregamento do caminhão
  const consolidatedProducts = useMemo(() => {
    const map = new Map<string, { label: string; quantity: number }>();
    for (const client of filtered) {
      for (const item of client.exchanges) {
        const key = normalizeText(item.product);
        const existing = map.get(key);
        if (existing) {
          existing.quantity += item.quantity;
        } else {
          map.set(key, { label: item.product, quantity: item.quantity });
        }
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.label.localeCompare(b.label, 'pt-BR'),
    );
  }, [filtered]);

  const hasActiveFilters = Boolean(search || routeFilter || driverFilter);

  function clearFilters() {
    setSearch('');
    setRouteFilter('');
    setDriverFilter('');
  }

  async function handleConfirmClear(client: Client) {
    setClearingId(client.id);
    try {
      await onClearExchanges(client);
      setConfirmClearId(null);
    } finally {
      setClearingId(null);
    }
  }

  async function handleCopyLoadingList() {
    const title = routeFilter
      ? `CARREGAMENTO DE TROCAS — ${routeFilter.toUpperCase()}`
      : 'CARREGAMENTO DE TROCAS — TODAS AS ROTAS';

    const lines: string[] = [
      title,
      `Total: ${totalUnits} ${totalUnits === 1 ? 'unidade' : 'unidades'} (${filtered.length} ${filtered.length === 1 ? 'cliente' : 'clientes'})`,
      '',
      'RESUMO POR PRODUTO:',
      ...consolidatedProducts.map((p) => `- ${p.quantity}x ${p.label}`),
      '',
      'POR CLIENTE:',
      ...filtered.flatMap((c) => [
        `* ${c.name}${c.route ? ` (${c.route})` : ''}`,
        ...c.exchanges.map((e) => `  - ${e.quantity}x ${e.product}`),
      ]),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard errors on restricted contexts
    }
  }

  return (
    <div className="space-y-4">
      {/* Cabeçalho e Resumo */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Lista de Trocas / Faltas
          </h2>
          <p className="text-xs text-slate-500">
            {filtered.length}{' '}
            {filtered.length === 1 ? 'cliente' : 'clientes'} • {totalUnits}{' '}
            {totalUnits === 1 ? 'unidade' : 'unidades'}
            {routeFilter ? ` em ${routeFilter}` : ''}
          </p>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer shrink-0"
          >
            Limpar filtros
          </button>
        )}
      </div>

      {/* Busca + Filtros de Rota e Motorista */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por cliente ou produto..."
            className="w-full pl-10 pr-9 py-3 rounded-2xl bg-white border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Limpar busca"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="relative">
            <Route className="w-4 h-4 text-indigo-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={routeFilter}
              onChange={(e) => setRouteFilter(e.target.value)}
              aria-label="Filtrar trocas por rota"
              className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500 transition cursor-pointer ${
                routeFilter
                  ? 'bg-indigo-50 border-indigo-400 text-indigo-900'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              <option value="">Todas as rotas</option>
              {routeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Truck className="w-4 h-4 text-sky-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={driverFilter}
              onChange={(e) => setDriverFilter(e.target.value)}
              aria-label="Filtrar trocas por motorista"
              className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500 transition cursor-pointer ${
                driverFilter
                  ? 'bg-sky-50 border-sky-400 text-sky-900'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              <option value="">Todos os motoristas</option>
              {driverOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Resumo consolidado para carregamento do caminhão */}
      {consolidatedProducts.length > 0 && (
        <div className="bg-slate-900 text-white rounded-2xl p-4 space-y-2.5 shadow-sm">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <Package className="w-4 h-4 text-orange-400 shrink-0" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-200 truncate">
                Resumo para Carregamento
                {routeFilter ? ` • ${routeFilter}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleCopyLoadingList}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Copiado!</span>
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="w-3.5 h-3.5" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  generateExchangesPdf({
                    clients: filtered,
                    consolidatedProducts,
                    routeFilter,
                    driverFilter,
                    totalUnits,
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-xs font-semibold text-white shadow-sm transition cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Gerar PDF</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {consolidatedProducts.map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-1.5 text-xs bg-slate-800 border border-slate-700 px-2.5 py-1 rounded-lg"
              >
                <strong className="text-orange-400">{item.quantity}x</strong>
                <span className="text-slate-100">{item.label}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Lista de Trocas por Cliente */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mx-auto">
            <ArrowLeftRight className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">
            {hasActiveFilters
              ? 'Nenhuma troca encontrada nesse filtro'
              : 'Nenhuma troca pendente'}
          </h3>
          <p className="text-sm text-slate-500">
            {hasActiveFilters
              ? 'Tente selecionar outra rota/motorista ou limpar os filtros.'
              : 'Quando você adicionar produtos de troca dentro do cadastro de um cliente, eles aparecerão listados aqui.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((client) => {
            const clientTotalQty = client.exchanges.reduce(
              (sum, item) => sum + item.quantity,
              0,
            );

            return (
              <article
                key={client.id}
                className="bg-white rounded-2xl border border-orange-200/90 shadow-sm p-4 space-y-3"
              >
                {/* Topo do Card */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-900 leading-snug break-words">
                      {client.name}
                    </h3>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {client.route && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-2 py-0.5 rounded-full">
                          <Route className="w-3 h-3" />
                          {client.route}
                        </span>
                      )}
                      {client.driver && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-800 bg-sky-50 border border-sky-200/80 px-2 py-0.5 rounded-full">
                          <Truck className="w-3 h-3" />
                          {client.driver}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-800 bg-orange-100 px-2 py-0.5 rounded-full">
                        <Package className="w-3 h-3" />
                        {clientTotalQty}{' '}
                        {clientTotalQty === 1 ? 'un.' : 'uns.'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEditClient(client)}
                    title="Editar cadastro e trocas"
                    aria-label={`Editar ${client.name}`}
                    className="p-2 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer shrink-0"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>

                {/* Lista de Produtos de Troca */}
                <div className="rounded-xl bg-orange-50/70 border border-orange-200/70 divide-y divide-orange-200/50">
                  {client.exchanges.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                    >
                      <span className="font-medium text-slate-800 break-words">
                        {item.product}
                      </span>
                      <span className="shrink-0 font-bold text-orange-700 bg-white border border-orange-200 px-2.5 py-0.5 rounded-lg text-xs">
                        {item.quantity}x
                      </span>
                    </div>
                  ))}
                </div>

                {/* Confirmação de concluir/limpar trocas */}
                {confirmClearId === client.id && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-emerald-900">
                      Marcar troca como concluída e limpar lista deste cliente?
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmClearId(null)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={clearingId === client.id}
                        onClick={() => handleConfirmClear(client)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                      >
                        {clearingId === client.id ? '...' : 'Concluir'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Ações rápidas */}
                <div className="grid grid-cols-3 gap-2">
                  <a
                    href={buildGoogleMapsUrl(client)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <Navigation className="w-3.5 h-3.5 shrink-0" />
                    <span>Maps</span>
                  </a>
                  <a
                    href={buildWazeUrl(client)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <Navigation className="w-3.5 h-3.5 shrink-0" />
                    <span>Waze</span>
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmClearId((prev) =>
                        prev === client.id ? null : client.id,
                      )
                    }
                    className="py-2.5 px-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Concluir</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
