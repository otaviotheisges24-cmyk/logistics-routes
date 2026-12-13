import { useState, type FormEvent } from 'react';
import { X, Plus, Route, Pencil, Trash2, Check } from 'lucide-react';
import type { DeliveryRoute } from '../types';

interface RoutesModalProps {
  isOpen: boolean;
  routes: DeliveryRoute[];
  canDelete: boolean;
  onClose: () => void;
  onCreateRoute: (name: string) => Promise<void>;
  onUpdateRoute: (id: string, name: string) => Promise<void>;
  onDeleteRoute: (id: string) => Promise<void>;
}

export function RoutesModal({
  isOpen,
  routes,
  canDelete,
  onClose,
  onCreateRoute,
  onUpdateRoute,
  onDeleteRoute,
}: RoutesModalProps) {
  const [newRouteName, setNewRouteName] = useState('');
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  async function handleAddRoute(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (!newRouteName.trim()) {
      setError('Digite o nome da rota.');
      return;
    }

    setCreating(true);
    try {
      await onCreateRoute(newRouteName);
      setNewRouteName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao cadastrar rota.');
    } finally {
      setCreating(false);
    }
  }

  async function handleSaveEdit(id: string) {
    setError('');
    setSavingEdit(true);
    try {
      await onUpdateRoute(id, editingName);
      setEditingId(null);
      setEditingName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao editar rota.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(id: string) {
    setError('');
    setDeletingId(id);
    try {
      await onDeleteRoute(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir rota.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="routes-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[88dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Topo */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <Route className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="routes-modal-title"
                className="text-lg font-bold text-slate-900 leading-tight"
              >
                Cadastro de Rotas
              </h2>
              <p className="text-xs text-slate-500">
                Cadastre rotas para selecionar nos clientes
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 -mr-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulário rápido para adicionar rota */}
        <form
          onSubmit={handleAddRoute}
          className="p-4 border-b border-slate-100 bg-slate-50/70 space-y-2.5"
        >
          <div className="flex gap-2">
            <input
              type="text"
              value={newRouteName}
              onChange={(e) => setNewRouteName(e.target.value)}
              placeholder="Ex: Rota Zona Sul, Interior - Terça..."
              className="flex-1 px-3.5 py-3 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
            <button
              type="submit"
              disabled={creating}
              className="shrink-0 px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm flex items-center gap-1.5 shadow-sm disabled:opacity-60 cursor-pointer transition"
            >
              <Plus className="w-4 h-4" />
              <span>{creating ? '...' : 'Adicionar'}</span>
            </button>
          </div>

          {error && (
            <p className="text-xs text-red-600 font-medium">{error}</p>
          )}
        </form>

        {/* Lista de Rotas Cadastradas */}
        <div className="p-4 space-y-2 overflow-y-auto flex-1">
          {routes.length === 0 ? (
            <p className="text-center text-sm text-slate-500 py-8">
              Nenhuma rota cadastrada ainda.
            </p>
          ) : (
            routes.map((route) => {
              const isEditing = editingId === route.id;
              return (
                <div
                  key={route.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-2xl border border-slate-200 bg-white"
                >
                  {isEditing ? (
                    <div className="flex-1 flex items-center gap-1.5">
                      <input
                        type="text"
                        autoFocus
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSaveEdit(route.id);
                          } else if (e.key === 'Escape') {
                            setEditingId(null);
                          }
                        }}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-indigo-400 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        type="button"
                        disabled={savingEdit}
                        onClick={() => handleSaveEdit(route.id)}
                        aria-label="Salvar nome da rota"
                        className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancelar edição"
                        className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Route className="w-4 h-4 text-indigo-500 shrink-0" />
                        <span className="text-sm font-semibold text-slate-800 truncate">
                          {route.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(route.id);
                            setEditingName(route.name);
                            setError('');
                          }}
                          aria-label={`Editar ${route.name}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            disabled={deletingId === route.id}
                            onClick={() => handleDelete(route.id)}
                            aria-label={`Excluir ${route.name}`}
                            className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
