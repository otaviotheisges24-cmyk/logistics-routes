import { useState } from 'react';
import {
  Navigation,
  ChevronUp,
  ChevronDown,
  X,
  Trash2,
  ListOrdered,
  Route,
} from 'lucide-react';
import type { Client } from '../types';
import {
  buildMultiStopGoogleMapsUrl,
  MAX_ROUTE_STOPS,
} from '../utils/maps';

interface RouteBuilderBarProps {
  stops: Client[];
  onMoveStop: (index: number, direction: 'up' | 'down') => void;
  onRemoveStop: (clientId: string) => void;
  onClearStops: () => void;
}

export function RouteBuilderBar({
  stops,
  onMoveStop,
  onRemoveStop,
  onClearStops,
}: RouteBuilderBarProps) {
  const [expanded, setExpanded] = useState(false);

  if (stops.length === 0) return null;

  const multiMapsUrl = buildMultiStopGoogleMapsUrl(stops);
  const routeOrderSummary = stops
    .map((stop, idx) => `${idx + 1}. ${stop.name}`)
    .join(' → ');

  return (
    <>
      {/* Barra inferior de vidro (acima da pílula flutuante no celular) */}
      <div className="fixed bottom-20 left-3 right-3 rounded-2xl lg:rounded-none lg:bottom-0 lg:inset-x-0 z-30 glass-header border border-white/15 lg:border-x-0 lg:border-b-0 text-white shadow-2xl">
        <div className="max-w-2xl mx-auto p-3 lg:p-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="flex items-center gap-2 min-w-0 text-left group cursor-pointer"
          >
            <div className="w-10 h-10 rounded-2xl bg-emerald-600 flex items-center justify-center shrink-0 shadow-lg shadow-emerald-600/30 ring-1 ring-white/20">
              <Route className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <span className="type-body font-bold text-white block">
                {stops.length} {stops.length === 1 ? 'parada' : 'paradas'} na ordem
              </span>
              <p className="type-meta text-emerald-300 group-hover:text-emerald-200 truncate">
                {routeOrderSummary}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="Organizar paradas"
              className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/12 text-slate-200 flex items-center justify-center transition cursor-pointer"
            >
              <ListOrdered className="w-4 h-4" />
            </button>
            <a
              href={multiMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-semibold type-body flex items-center gap-2 shadow-lg shadow-emerald-600/25 transition"
            >
              <Navigation className="w-4 h-4" />
              <span>Abrir rota</span>
            </a>
          </div>
        </div>
      </div>

      {/* Modal de vidro para organizar a ordem das paradas */}
      {expanded && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setExpanded(false)}
        >
          <div
            className="glass-modal w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl max-h-[88dvh] flex flex-col overflow-hidden text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <div>
                <h2 className="type-heading text-white">
                  Ordem das Paradas ({stops.length}/{MAX_ROUTE_STOPS})
                </h2>
                <p className="type-meta text-slate-400">
                  Seguindo a ordem selecionada (use as setas para ajustar)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Fechar"
                className="w-10 h-10 rounded-2xl text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-2 overflow-y-auto flex-1">
              {stops.map((stop, index) => (
                <div
                  key={stop.id}
                  className="flex items-center gap-3 p-3 rounded-2xl border border-white/12 bg-white/6"
                >
                  <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-bold type-meta flex items-center justify-center shrink-0">
                    {index + 1}º
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="type-body font-bold text-white truncate">
                      {stop.name}
                    </p>
                    <p className="type-meta text-slate-400 truncate">
                      {stop.location}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => onMoveStop(index, 'up')}
                      aria-label={`Subir parada ${index + 1}`}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 disabled:opacity-25 cursor-pointer"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={index === stops.length - 1}
                      onClick={() => onMoveStop(index, 'down')}
                      aria-label={`Descer parada ${index + 1}`}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 disabled:opacity-25 cursor-pointer"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveStop(stop.id)}
                      aria-label={`Remover ${stop.name} da rota`}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/15 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 border-t border-white/10 space-y-2">
              <a
                href={multiMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-12 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold type-body shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition"
              >
                <Navigation className="w-4 h-4" />
                <span>
                  Iniciar rota no Google Maps ({stops.length}{' '}
                  {stops.length === 1 ? 'parada' : 'paradas'})
                </span>
              </a>

              <button
                type="button"
                onClick={() => {
                  onClearStops();
                  setExpanded(false);
                }}
                className="w-full h-10 px-4 rounded-2xl type-meta font-semibold text-red-300 hover:bg-red-500/15 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Limpar todas as paradas</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
