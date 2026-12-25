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
  Image as ImageIcon,
  PlusCircle,
  CheckCircle2,
  ArrowLeftRight,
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
  canDelete?: boolean;
  stopOrder?: number | null;
  onToggleStop: (client: Client) => void;
  onEdit: (client: Client) => void;
  onDelete: (client: Client) => Promise<void>;
  onOpenPhoto: (photos: string[], index: number, clientName: string) => void;
}

export function ClientCard({
  client,
  canDelete = true,
  stopOrder = null,
  onToggleStop,
  onEdit,
  onDelete,
  onOpenPhoto,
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
      className={`bg-white rounded-2xl border shadow-sm p-4 space-y-3 transition ${
        isInRoute
          ? 'border-emerald-400 ring-2 ring-emerald-500/20'
          : 'border-slate-200/90'
      }`}
    >
      {/* Cabeçalho do Card */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-slate-900 leading-snug break-words">
            {client.name}
          </h2>
          <div className="flex items-start gap-1.5 mt-1 text-sm text-slate-600">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <span className="break-words line-clamp-2">{client.location}</span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(client)}
            aria-label={`Editar ${client.name}`}
            className="p-2 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={() => setConfirmDelete((prev) => !prev)}
              aria-label={`Excluir ${client.name}`}
              className="p-2 rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Tags: GPS, Rota, Motorista, Vendedor */}
      {(hasGps || hasMetadata) && (
        <div className="flex flex-wrap gap-1.5">
          {client.route && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-2.5 py-1 rounded-full">
              <Route className="w-3.5 h-3.5 shrink-0" />
              <span>{client.route}</span>
            </span>
          )}
          {client.driver && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200/80 px-2.5 py-1 rounded-full">
              <Truck className="w-3.5 h-3.5 shrink-0" />
              <span>Mot: {client.driver}</span>
            </span>
          )}
          {client.salesperson && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-violet-800 bg-violet-50 border border-violet-200/80 px-2.5 py-1 rounded-full">
              <Briefcase className="w-3.5 h-3.5 shrink-0" />
              <span>Vend: {client.salesperson}</span>
            </span>
          )}
          {hasGps && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-full">
              <LocateFixed className="w-3.5 h-3.5 shrink-0" />
              <span>GPS exato</span>
            </span>
          )}
        </div>
      )}

      {/* Fotos anexadas (até 3) */}
      {client.photos.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <ImageIcon className="w-3.5 h-3.5" />
            <span>
              {client.photos.length}{' '}
              {client.photos.length === 1 ? 'foto anexada' : 'fotos anexadas'}{' '}
              (toque para ampliar)
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {client.photos.map((photo, index) => (
              <button
                key={`${client.id}-photo-${index}`}
                type="button"
                onClick={() => onOpenPhoto(client.photos, index, client.name)}
                className="aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 hover:opacity-90 active:scale-[0.98] transition cursor-pointer"
              >
                <img
                  src={photo}
                  alt={`Foto ${index + 1} de ${client.name}`}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Produtos de Troca */}
      {client.exchanges.length > 0 && (
        <div className="rounded-xl bg-orange-50/90 border border-orange-200/80 px-3 py-2.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-orange-800">
            <ArrowLeftRight className="w-3.5 h-3.5 text-orange-600 shrink-0" />
            <span>
              Produtos de troca ({client.exchanges.length}{' '}
              {client.exchanges.length === 1 ? 'item' : 'itens'})
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {client.exchanges.map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center gap-1 text-xs font-medium bg-white text-slate-800 border border-orange-200/80 px-2 py-0.5 rounded-lg"
              >
                <strong className="text-orange-700">{item.quantity}x</strong>
                <span>{item.product}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Observação */}
      {client.notes && (
        <div className="flex items-start gap-2 rounded-xl bg-amber-50/90 border border-amber-200/70 px-3 py-2.5 text-sm text-amber-950">
          <FileText className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="leading-snug whitespace-pre-line break-words">
            {client.notes}
          </p>
        </div>
      )}

      {/* Confirmação de exclusão */}
      {canDelete && confirmDelete && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-red-800">
            Excluir este cliente?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 cursor-pointer"
            >
              {deleting ? 'Excluindo...' : 'Excluir'}
            </button>
          </div>
        </div>
      )}

      {/* Botões Principais: Google Maps + Waze + Adicionar Parada */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="py-3.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-semibold text-sm shadow-sm shadow-blue-600/20 flex items-center justify-center gap-2 transition"
        >
          <Navigation className="w-4 h-4 shrink-0" />
          <span className="truncate">Google Maps</span>
        </a>

        <a
          href={wazeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="py-3.5 px-3 rounded-xl bg-sky-500 hover:bg-sky-600 active:scale-[0.99] text-white font-semibold text-sm shadow-sm shadow-sky-500/25 flex items-center justify-center gap-2 transition"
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
          className={`col-span-2 sm:col-span-1 py-3.5 px-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-1.5 border transition active:scale-[0.98] cursor-pointer ${
            isInRoute
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-sm shadow-emerald-600/20'
              : 'bg-slate-900 hover:bg-slate-800 text-white border-slate-900'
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

      {/* Ações rápidas de telefone (se cadastrado) */}
      {hasPhone && (
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <a
            href={buildPhoneCallUrl(client.phone)}
            className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 font-medium text-sm flex items-center justify-center gap-1.5 transition"
          >
            <Phone className="w-4 h-4 text-slate-600" />
            <span className="truncate">{client.phone}</span>
          </a>
          <a
            href={buildWhatsAppUrl(client.phone, client.name)}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-medium text-sm flex items-center justify-center gap-1.5 border border-emerald-200/70 transition"
          >
            <MessageCircle className="w-4 h-4 text-emerald-600" />
            <span>WhatsApp</span>
          </a>
        </div>
      )}
    </article>
  );
}
