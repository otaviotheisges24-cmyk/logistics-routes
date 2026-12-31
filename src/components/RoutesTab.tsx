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
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onCreateRoute: (name: string) => Promise<void>;
  onUpdateRoute: (id: string, name: string) => Promise<void>;
  onDeleteRoute: (id: string) => Promise<void>;
  onFilterByRoute: (routeName: string) => void;
}

export function RoutesTab({
  routes,
  clients,
  canCreate,
  canEdit,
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
      <div>
        <h2 className="type-heading text-white">Cadastro de Rotas</h2>
        <p className="type-meta text-slate-400">
          Cadastre as rotas para depois selecionar nos cadastros de clientes
        </p>
      </div>

      {canCreate && (
        <form
          onSubmit={handleAddRoute}
          className="glass-card rounded-3xl p-4 space-y-2"
        >
          <label
            htmlFor="new-route-input"
            className="block type-meta font-semibold uppercase tracking-wider text-slate-400"
          >
            Nova rota
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="new-route-input"
              type="text"
              value={newRouteName}
              onChange={(e) => setNewRouteName(e.target.value)}
              placeholder="Ex: Rota Centro, Zona Sul, Sexta..."
              className="glass-input w-full sm:flex-1 min-w-0 h-12 px-4 rounded-2xl type-body transition"
            />
            <button
              type="submit"
              disabled={creating}
              className="w-full sm:w-auto shrink-0 h-12 px-5 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-semibold type-body flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 disabled:opacity-60 cursor-pointer transition"
            >
              <Plus className="w-4 h-4" />
              <span>{creating ? '...' : 'Cadastrar'}</span>
            </button>
          </div>

          {error && (
            <div className="rounded-2xl bg-red-500/15 border border-red-400/30 px-4 py-2 type-meta text-red-200 font-medium">
              {error}
            </div>
          )}
        </form>
      )}

      <div className="space-y-4">
        {routes.length === 0 ? (
          <div className="glass-card rounded-3xl p-8 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-400/25 text-indigo-400 flex items-center justify-center mx-auto">
              <Route className="w-6 h-6" />
            </div>
            <h3 className="type-heading text-white">Nenhuma rota cadastrada</h3>
            <p className="type-body text-slate-400">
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
                className="glass-card rounded-3xl p-4 space-y-4"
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
                      className="glass-input flex-1 min-w-0 h-10 px-4 rounded-2xl type-body"
                    />
                    <button
                      type="button"
                      disabled={savingEdit}
                      onClick={() => handleSaveEdit(route.id)}
                      aria-label="Salvar rota"
                      className="w-10 h-10 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      aria-label="Cancelar"
                      className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/15 text-slate-300 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 flex items-center justify-center shrink-0">
                        <Route className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="type-heading text-white truncate">
                          {route.name}
                        </h3>
                        <p className="type-meta text-slate-400">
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
                        className="h-8 px-3 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/30 text-indigo-200 type-meta font-semibold flex items-center gap-1 transition cursor-pointer"
                      >
                        <span>Ver</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(route.id);
                            setEditingName(route.name);
                            setError('');
                          }}
                          aria-label={`Editar ${route.name}`}
                          className="w-10 h-10 rounded-2xl text-slate-400 hover:text-indigo-300 hover:bg-white/10 flex items-center justify-center transition cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteId((prev) =>
                              prev === route.id ? null : route.id,
                            )
                          }
                          aria-label={`Excluir ${route.name}`}
                          className="w-10 h-10 rounded-2xl text-slate-400 hover:text-red-300 hover:bg-red-500/15 flex items-center justify-center transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {canDelete && confirmDeleteId === route.id && (
                  <div className="rounded-2xl bg-red-500/15 border border-red-400/30 p-3 flex items-center justify-between gap-2">
                    <span className="type-body font-medium text-red-100">
                      Excluir esta rota?
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-8 px-3 rounded-xl type-meta font-semibold text-slate-200 bg-white/10 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === route.id}
                        onClick={() => handleConfirmDelete(route.id)}
                        className="h-8 px-3 rounded-xl type-meta font-semibold text-white bg-red-600 hover:bg-red-500 disabled:opacity-60 cursor-pointer"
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
