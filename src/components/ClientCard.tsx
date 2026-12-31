import { useState } from 'react';
import {
  Navigation,
  Phone,
  MessageCircle,
  MapPin,
  FileText,
  Pencil,
  Trash2,
  LocateFixed,
  Truck,
  Route,
  Briefcase,
  PlusCircle,
  CheckCircle2,
  ArrowLeftRight,
  Gift,
} from 'lucide-react';
import type { Client } from '../types';
import {
  buildGoogleMapsUrl,
  buildPhoneCallUrl,
  buildWazeUrl,
  buildWhatsAppUrl,
} from '../utils/maps';

interface ClientCardProps {
  client: Client;
  canEdit?: boolean;
  canDelete?: boolean;
  stopOrder?: number | null;
  onToggleStop: (client: Client) => void;
  onEdit: (client: Client) => void;
  onDelete: (client: Client) => Promise<void>;
}

export function ClientCard({
  client,
  canEdit = true,
  canDelete = true,
  stopOrder = null,
  onToggleStop,
  onEdit,
  onDelete,
}: ClientCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const mapsUrl = buildGoogleMapsUrl(client);
  const wazeUrl = buildWazeUrl(client);
  const hasGps = client.latitude !== null && client.longitude !== null;
  const hasPhone = client.phone.replace(/\D/g, '').length >= 8;
  const hasMetadata = Boolean(client.route || client.driver || client.salesperson);

  async function handleConfirmDelete() {
    setDeleting(true);
    try {
      await onDelete(client);
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  const isInRoute = stopOrder !== null && stopOrder > 0;

  return (
    <article
      className={`rounded-3xl p-4 space-y-4 transition ${
        isInRoute ? 'glass-card-active' : 'glass-card'
      }`}
    >
      {/* Hierarquia Nível 1 do Card: Nome em destaque + Ações secundárias discretas */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <h2 className="type-heading text-white break-words">{client.name}</h2>
          <div className="flex items-start gap-2 type-body text-slate-300">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <span className="break-words line-clamp-2">{client.location}</span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {canEdit && (
            <button
              type="button"
              onClick={() => onEdit(client)}
              aria-label={`Editar ${client.name}`}
              className="w-10 h-10 rounded-2xl text-slate-400 hover:text-blue-300 hover:bg-white/10 flex items-center justify-center transition cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={() => setConfirmDelete((prev) => !prev)}
              aria-label={`Excluir ${client.name}`}
              className="w-10 h-10 rounded-2xl text-slate-400 hover:text-red-300 hover:bg-red-500/15 flex items-center justify-center transition cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Hierarquia Nível 3: Metadados (Rota, Motorista, Vendedor, GPS) */}
      {(hasGps || hasMetadata) && (
        <div className="flex flex-wrap gap-2">
          {client.route && (
            <span className="inline-flex items-center gap-1 type-meta font-semibold text-indigo-200 bg-indigo-500/20 border border-indigo-400/30 px-2.5 py-1 rounded-full">
              <Route className="w-3.5 h-3.5 shrink-0" />
              <span>{client.route}</span>
            </span>
          )}
          {client.driver && (
            <span className="inline-flex items-center gap-1 type-meta font-medium text-sky-200 bg-sky-500/20 border border-sky-400/30 px-2.5 py-1 rounded-full">
              <Truck className="w-3.5 h-3.5 shrink-0" />
              <span>Mot: {client.driver}</span>
            </span>
          )}
          {client.salesperson && (
            <span className="inline-flex items-center gap-1 type-meta font-medium text-violet-200 bg-violet-500/20 border border-violet-400/30 px-2.5 py-1 rounded-full">
              <Briefcase className="w-3.5 h-3.5 shrink-0" />
              <span>Vend: {client.salesperson}</span>
            </span>
          )}
          {hasGps && (
            <span className="inline-flex items-center gap-1 type-meta font-medium text-emerald-200 bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-1 rounded-full">
              <LocateFixed className="w-3.5 h-3.5 shrink-0" />
              <span>GPS exato</span>
            </span>
          )}
        </div>
      )}

      {/* Produtos de Troca */}
      {client.exchanges.length > 0 && (
        <div className="rounded-2xl bg-orange-500/12 border border-orange-400/30 p-3 space-y-2">
          <div className="flex items-center gap-2 type-meta font-semibold text-orange-200">
            <ArrowLeftRight className="w-3.5 h-3.5 text-orange-400 shrink-0" />
            <span>
              Produtos de troca ({client.exchanges.length}{' '}
              {client.exchanges.length === 1 ? 'item' : 'itens'})
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {client.exchanges.map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center gap-1 type-meta font-medium bg-white/10 text-slate-100 border border-white/15 px-2.5 py-1 rounded-xl"
              >
                <strong className="text-orange-300">{item.quantity}x</strong>
                <span>{item.product}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Bonificação */}
      {client.bonus && (
        <div className="flex items-center gap-2 rounded-2xl bg-amber-500/15 border border-amber-400/35 px-3 py-2.5 type-body text-amber-100">
          <Gift className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="break-words">
            <strong className="text-amber-300">Bonificação:</strong>{' '}
            {client.bonus}
          </span>
        </div>
      )}

      {/* Observação */}
      {client.notes && (
        <div className="flex items-start gap-2 rounded-2xl bg-amber-500/12 border border-amber-400/25 p-3 type-body text-amber-100">
          <FileText className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="whitespace-pre-line break-words">{client.notes}</p>
        </div>
      )}

      {/* Confirmação de exclusão */}
      {canDelete && confirmDelete && (
        <div className="rounded-2xl bg-red-500/15 border border-red-400/35 p-3 flex items-center justify-between gap-2">
          <span className="type-body font-medium text-red-100">
            Excluir este cliente?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="h-8 px-3 rounded-xl type-meta font-semibold text-slate-200 bg-white/10 hover:bg-white/15 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="h-8 px-3 rounded-xl type-meta font-semibold text-white bg-red-600 hover:bg-red-500 disabled:opacity-60 cursor-pointer"
            >
              {deleting ? 'Excluindo...' : 'Excluir'}
            </button>
          </div>
        </div>
      )}

      {/* Hierarquia Nível 2: Ações Primárias de Navegação (grade 8pt: h-12, gap-2) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="h-12 px-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98] text-white font-semibold type-body shadow-lg shadow-blue-600/25 ring-1 ring-white/15 flex items-center justify-center gap-2 transition"
        >
          <Navigation className="w-4 h-4 shrink-0" />
          <span className="truncate">Google Maps</span>
        </a>

        <a
          href={wazeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="h-12 px-3 rounded-2xl bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 active:scale-[0.98] text-white font-semibold type-body shadow-lg shadow-sky-500/25 ring-1 ring-white/15 flex items-center justify-center gap-2 transition"
        >
          <Navigation className="w-4 h-4 shrink-0" />
          <span className="truncate">Waze</span>
        </a>

        <button
          type="button"
          onClick={() => onToggleStop(client)}
          title={
            isInRoute
              ? 'Remover esta parada da rota'
              : 'Adicionar como parada na rota de entregas'
          }
          className={`col-span-2 sm:col-span-1 h-12 px-3 rounded-2xl font-semibold type-body flex items-center justify-center gap-2 border transition active:scale-[0.98] cursor-pointer ${
            isInRoute
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400/50 shadow-lg shadow-emerald-600/25'
              : 'bg-white/8 hover:bg-white/15 text-slate-100 border-white/15'
          }`}
        >
          {isInRoute ? (
            <>
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{stopOrder}ª Parada</span>
            </>
          ) : (
            <>
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>+ Parada</span>
            </>
          )}
        </button>
      </div>

      {/* Ações secundárias de telefone */}
      {hasPhone && (
        <div className="grid grid-cols-2 gap-2">
          <a
            href={buildPhoneCallUrl(client.phone)}
            className="h-10 px-3 rounded-2xl bg-white/6 hover:bg-white/12 border border-white/10 text-slate-200 font-medium type-meta flex items-center justify-center gap-2 transition"
          >
            <Phone className="w-3.5 h-3.5 text-slate-400" />
            <span className="truncate">{client.phone}</span>
          </a>
          <a
            href={buildWhatsAppUrl(client.phone, client.name)}
            target="_blank"
            rel="noopener noreferrer"
            className="h-10 px-3 rounded-2xl bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-200 font-medium type-meta flex items-center justify-center gap-2 border border-emerald-400/25 transition"
          >
            <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
            <span>WhatsApp</span>
          </a>
        </div>
      )}
    </article>
  );
}
