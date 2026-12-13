import { useState, type FormEvent } from 'react';
import {
  Plus,
  Route,
  Pencil,
  Trash2,
  Check,
  X,
  ArrowRight,
} from 'lucide-react';
import type { Client, DeliveryRoute } from '../types';

interface RoutesTabProps {
  routes: DeliveryRoute[];
  clients: Client[];
  canDelete: boolean;
  onCreateRoute: (name: string) => Promise<void>;
  onUpdateRoute: (id: string, name: string) => Promise<void>;
  onDeleteRoute: (id: string) => Promise<void>;
  onFilterByRoute: (routeName: string) => void;
}

export function RoutesTab({
  routes,
  clients,
  canDelete,
  onCreateRoute,
  onUpdateRoute,
  onDeleteRoute,
  onFilterByRoute,
}: RoutesTabProps) {
  const [newRouteName, setNewRouteName] = useState('');
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState('');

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

  async function handleConfirmDelete(id: string) {
    setError('');
    setDeletingId(id);
    try {
      await onDeleteRoute(id);
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir rota.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Cabeçalho da Tela de Rotas */}
      <div>
        <h2 className="text-base font-bold text-slate-900">
          Cadastro de Rotas
        </h2>
        <p className="text-xs text-slate-500">
          Cadastre as rotas para depois selecionar nos cadastros de clientes
        </p>
      </div>

      {/* Formulário rápido para criar nova rota */}
      <form
        onSubmit={handleAddRoute}
        className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 space-y-2.5"
      >
        <label
          htmlFor="new-route-input"
          className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
        >
          Nova rota
        </label>
        <div className="flex gap-2">
          <input
            id="new-route-input"
            type="text"
            value={newRouteName}
            onChange={(e) => setNewRouteName(e.target.value)}
            placeholder="Ex: Rota Centro, Zona Sul, Interior - Terça..."
            className="flex-1 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:bg-white transition"
          />
          <button
            type="submit"
            disabled={creating}
            className="shrink-0 px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm flex items-center gap-1.5 shadow-sm disabled:opacity-60 cursor-pointer transition"
          >
            <Plus className="w-4 h-4" />
            <span>{creating ? 'Salvando...' : 'Cadastrar'}</span>
          </button>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 font-medium">
            {error}
          </div>
        )}
      </form>

      {/* Lista de Rotas */}
      <div className="space-y-2.5">
        {routes.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto">
              <Route className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-800">
              Nenhuma rota cadastrada
            </h3>
            <p className="text-sm text-slate-500">
              Use o campo acima para cadastrar a primeira rota.
            </p>
          </div>
        ) : (
          routes.map((route) => {
            const isEditing = editingId === route.id;
            const clientsInRoute = clients.filter(
              (c) => c.route === route.name,
            ).length;

            return (
              <article
                key={route.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 space-y-3"
              >
                {isEditing ? (
                  <div className="flex items-center gap-2">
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
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-indigo-400 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      disabled={savingEdit}
                      onClick={() => handleSaveEdit(route.id)}
                      aria-label="Salvar rota"
                      className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      aria-label="Cancelar"
                      className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                        <Route className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-slate-900 truncate">
                          {route.name}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {clientsInRoute}{' '}
                          {clientsInRoute === 1
                            ? 'cliente vinculado'
                            : 'clientes vinculados'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onFilterByRoute(route.name)}
                        title="Ver clientes desta rota"
                        className="px-2.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                      >
                        <span>Ver</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(route.id);
                          setEditingName(route.name);
                          setError('');
                        }}
                        aria-label={`Editar ${route.name}`}
                        className="p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteId((prev) =>
                              prev === route.id ? null : route.id,
                            )
                          }
                          aria-label={`Excluir ${route.name}`}
                          className="p-2 rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {canDelete && confirmDeleteId === route.id && (
                  <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-red-800">
                      Excluir esta rota?
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === route.id}
                        onClick={() => handleConfirmDelete(route.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                      >
                        {deletingId === route.id ? 'Excluindo...' : 'Excluir'}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
