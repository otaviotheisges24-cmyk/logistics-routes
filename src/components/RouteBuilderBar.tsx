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
      {/* Barra fixa inferior mostrando a ordem exata da seleção */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-slate-900/95 backdrop-blur-md border-t border-slate-700/80 text-white shadow-2xl">
        <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center shrink-0 shadow-md shadow-emerald-600/30">
              <Route className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-white">
                  {stops.length}{' '}
                  {stops.length === 1 ? 'parada' : 'paradas'} na ordem selecionada
                </span>
              </div>
              <p className="text-xs text-emerald-300 group-hover:text-emerald-200 truncate">
                {routeOrderSummary}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="Organizar paradas"
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
            >
              <ListOrdered className="w-4 h-4" />
            </button>
            <a
              href={multiMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-semibold text-sm flex items-center gap-1.5 shadow-md shadow-emerald-600/25 transition"
            >
              <Navigation className="w-4 h-4" />
              <span>Abrir rota</span>
            </a>
          </div>
        </div>
      </div>

      {/* Modal / Drawer para ver e ajustar a ordem das paradas */}
      {expanded && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setExpanded(false)}
        >
          <div
            className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[88dvh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Topo */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Ordem das Paradas ({stops.length}/{MAX_ROUTE_STOPS})
                </h2>
                <p className="text-xs text-slate-500">
                  Seguindo exatamente a ordem em que você selecionou (use as setas se quiser ajustar)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Fechar"
                className="p-2 -mr-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Lista de Paradas na ordem selecionada */}
            <div className="p-4 space-y-2.5 overflow-y-auto flex-1">
              {stops.map((stop, index) => (
                <div
                  key={stop.id}
                  className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200 bg-slate-50"
                >
                  <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {index + 1}º
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {stop.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {stop.location}
                    </p>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => onMoveStop(index, 'up')}
                      aria-label={`Subir parada ${index + 1}`}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={index === stops.length - 1}
                      onClick={() => onMoveStop(index, 'down')}
                      aria-label={`Descer parada ${index + 1}`}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveStop(stop.id)}
                      aria-label={`Remover ${stop.name} da rota`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Rodapé com ações */}
            <div className="p-4 border-t border-slate-100 space-y-2.5 bg-white">
              <a
                href={multiMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-base shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition"
              >
                <Navigation className="w-5 h-5" />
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
                className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 flex items-center justify-center gap-1.5 transition cursor-pointer"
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
