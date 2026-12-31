import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Search,
  X,
  Route,
  Truck,
  Pencil,
  CheckCircle2,
  Package,
  ClipboardCopy,
  Check,
  FileDown,
} from 'lucide-react';
import type { Client } from '../types';
import { normalizeText } from '../utils/maps';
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

  const consolidatedProducts = useMemo(() => {
    const map = new Map<string, { label: string; quantity: number }>();
    for (const client of filtered) {
      for (const item of client.exchanges) {
        const key = normalizeText(item.product);
        const existing = map.get(key);
        if (existing) {
          existing.quantity += item.quantity;
        } else {
          map.set(key, {
            label: item.product.toUpperCase(),
            quantity: item.quantity,
          });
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
      // ignore clipboard errors
    }
  }

  return (
    <div className="space-y-4">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="type-heading text-white">Lista de Trocas / Faltas</h2>
          <p className="type-meta text-slate-400">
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
            className="type-meta font-semibold text-orange-400 hover:text-orange-300 hover:underline cursor-pointer shrink-0"
          >
            Limpar filtros
          </button>
        )}
      </div>

      {/* Busca + Filtros de Rota e Motorista */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por cliente ou produto..."
            className="glass-input w-full h-12 pl-10 pr-10 rounded-2xl type-body transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Limpar busca"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full text-slate-400 hover:text-white cursor-pointer flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="relative">
            <Route className="w-4 h-4 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={routeFilter}
              onChange={(e) => setRouteFilter(e.target.value)}
              aria-label="Filtrar trocas por rota"
              className={`w-full h-10 pl-9 pr-3 rounded-2xl border type-meta font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500 transition cursor-pointer ${
                routeFilter
                  ? 'bg-indigo-500/25 border-indigo-400/60 text-white'
                  : 'bg-white/6 border-white/12 text-slate-200'
              }`}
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

          <div className="relative">
            <Truck className="w-4 h-4 text-sky-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={driverFilter}
              onChange={(e) => setDriverFilter(e.target.value)}
              aria-label="Filtrar trocas por motorista"
              className={`w-full h-10 pl-9 pr-3 rounded-2xl border type-meta font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500 transition cursor-pointer ${
                driverFilter
                  ? 'bg-sky-500/25 border-sky-400/60 text-white'
                  : 'bg-white/6 border-white/12 text-slate-200'
              }`}
            >
              <option value="" className="bg-slate-900">
                Todos os motoristas
              </option>
              {driverOptions.map((opt) => (
                <option key={opt} value={opt} className="bg-slate-900">
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Resumo consolidado de vidro para carregamento */}
      {consolidatedProducts.length > 0 && (
        <div className="glass-card rounded-3xl p-4 space-y-4 border-orange-400/30">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <Package className="w-4 h-4 text-orange-400 shrink-0" />
              <span className="type-meta font-bold uppercase tracking-wider text-orange-200 truncate">
                Resumo para Carregamento
                {routeFilter ? ` • ${routeFilter}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyLoadingList}
                className="h-8 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/12 type-meta font-semibold text-slate-200 inline-flex items-center gap-1.5 transition cursor-pointer"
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
                className="h-8 px-3 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 type-meta font-semibold text-white shadow-md shadow-orange-600/25 inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Gerar PDF</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {consolidatedProducts.map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-1.5 type-meta bg-white/8 border border-white/12 px-3 py-1.5 rounded-xl"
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
        <div className="glass-card rounded-3xl p-8 text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-orange-500/15 border border-orange-400/25 text-orange-400 flex items-center justify-center mx-auto">
            <ArrowLeftRight className="w-6 h-6" />
          </div>
          <h3 className="type-heading text-white">
            {hasActiveFilters
              ? 'Nenhuma troca encontrada nesse filtro'
              : 'Nenhuma troca pendente'}
          </h3>
          <p className="type-body text-slate-400">
            {hasActiveFilters
              ? 'Tente selecionar outra rota/motorista ou limpar os filtros.'
              : 'Quando você adicionar produtos de troca dentro do cadastro de um cliente, eles aparecerão listados aqui.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((client) => {
            const clientTotalQty = client.exchanges.reduce(
              (sum, item) => sum + item.quantity,
              0,
            );

            return (
              <article
                key={client.id}
                className="glass-card rounded-3xl p-4 space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-2">
                    <h3 className="type-heading text-white break-words">
                      {client.name}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {client.route && (
                        <span className="inline-flex items-center gap-1 type-meta font-semibold text-indigo-200 bg-indigo-500/20 border border-indigo-400/30 px-2.5 py-0.5 rounded-full">
                          <Route className="w-3 h-3" />
                          {client.route}
                        </span>
                      )}
                      {client.driver && (
                        <span className="inline-flex items-center gap-1 type-meta font-medium text-sky-200 bg-sky-500/20 border border-sky-400/30 px-2.5 py-0.5 rounded-full">
                          <Truck className="w-3 h-3" />
                          {client.driver}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 type-meta font-bold text-orange-200 bg-orange-500/20 border border-orange-400/30 px-2.5 py-0.5 rounded-full">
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
                    className="w-10 h-10 rounded-2xl text-slate-400 hover:text-blue-300 hover:bg-white/10 flex items-center justify-center transition cursor-pointer shrink-0"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>

                {/* Lista de Produtos de Troca */}
                <div className="rounded-2xl bg-white/6 border border-white/10 divide-y divide-white/10">
                  {client.exchanges.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 px-4 py-2.5 type-body"
                    >
                      <span className="font-medium text-slate-100 break-words">
                        {item.product.toUpperCase()}
                      </span>
                      <span className="shrink-0 font-bold text-orange-300 bg-orange-500/20 border border-orange-400/30 px-2.5 py-0.5 rounded-xl type-meta">
                        {item.quantity}x
                      </span>
                    </div>
                  ))}
                </div>

                {confirmClearId === client.id && (
                  <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/30 p-3 flex items-center justify-between gap-2">
                    <span className="type-meta font-semibold text-emerald-100">
                      Marcar troca como concluída e limpar lista deste cliente?
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmClearId(null)}
                        className="h-8 px-3 rounded-xl type-meta font-semibold text-slate-200 bg-white/10 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={clearingId === client.id}
                        onClick={() => handleConfirmClear(client)}
                        className="h-8 px-3 rounded-xl type-meta font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 cursor-pointer"
                      >
                        {clearingId === client.id ? '...' : 'Concluir'}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setConfirmClearId((prev) =>
                      prev === client.id ? null : client.id,
                    )
                  }
                  className="w-full h-10 px-4 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-200 font-semibold type-meta flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Concluir troca</span>
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
