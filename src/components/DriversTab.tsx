import {
  Truck,
  ArrowRight,
  UserPlus,
  CheckCircle2,
  Ban,
  Trash2,
  Pencil,
} from 'lucide-react';
import type { AppUser, Client } from '../types';

interface DriversTabProps {
  driverUsers: AppUser[];
  clients: Client[];
  canCreateDriver: boolean;
  canEditDriver: boolean;
  canDeleteDriver: boolean;
  onManageUsers: () => void;
  onDeleteDriver: (id: string) => Promise<void>;
  onFilterByDriver: (driverName: string) => void;
}

export function DriversTab({
  driverUsers,
  clients,
  canCreateDriver,
  canEditDriver,
  canDeleteDriver,
  onManageUsers,
  onDeleteDriver,
  onFilterByDriver,
}: DriversTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="type-heading text-white">Motoristas</h2>
          <p className="type-meta text-slate-400">
            Vinculados automaticamente aos usuários com perfil Motorista
          </p>
        </div>

        {canCreateDriver && (
          <button
            type="button"
            onClick={onManageUsers}
            className="shrink-0 h-10 px-4 rounded-2xl bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-500 hover:to-cyan-500 text-white type-meta font-semibold shadow-lg shadow-sky-600/25 inline-flex items-center gap-2 cursor-pointer transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>Novo motorista</span>
          </button>
        )}
      </div>

      <div className="space-y-4">
        {driverUsers.length === 0 ? (
          <div className="glass-card rounded-3xl p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/25 text-sky-400 flex items-center justify-center mx-auto">
              <Truck className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="type-heading text-white">
                Nenhum motorista cadastrado
              </h3>
              <p className="type-body text-slate-400">
                {canCreateDriver
                  ? 'Cadastre um usuário com perfil Motorista na aba Usuários para aparecer aqui automaticamente.'
                  : 'Peça ao administrador para cadastrar um usuário com perfil Motorista.'}
              </p>
            </div>
            {canCreateDriver && (
              <button
                type="button"
                onClick={onManageUsers}
                className="inline-flex items-center gap-2 h-12 px-6 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white font-semibold type-body shadow-lg shadow-sky-600/25 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Ir para Usuários</span>
              </button>
            )}
          </div>
        ) : (
          driverUsers.map((driver) => {
            const clientsCount = clients.filter(
              (c) => c.driver === driver.name,
            ).length;

            return (
              <article
                key={driver.id}
                className={`glass-card rounded-3xl p-4 transition ${
                  driver.active ? '' : 'opacity-65'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-sky-500/20 border border-sky-400/30 text-sky-300 flex items-center justify-center shrink-0">
                      <Truck className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="type-heading text-white truncate">
                          {driver.name}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 type-meta font-medium px-2 py-0.5 rounded-full ${
                            driver.active
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                              : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {driver.active ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" />
                              Ativo
                            </>
                          ) : (
                            <>
                              <Ban className="w-3 h-3" />
                              Desativado
                            </>
                          )}
                        </span>
                      </div>
                      <p className="type-meta text-slate-400">
                        @{driver.username} • {clientsCount}{' '}
                        {clientsCount === 1
                          ? 'cliente vinculado'
                          : 'clientes vinculados'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onFilterByDriver(driver.name)}
                      title="Ver clientes deste motorista"
                      className="h-8 px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/30 text-sky-200 type-meta font-semibold flex items-center gap-1 transition cursor-pointer"
                    >
                      <span>Ver</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    {canEditDriver && (
                      <button
                        type="button"
                        onClick={onManageUsers}
                        title={`Editar ${driver.name}`}
                        aria-label={`Editar ${driver.name}`}
                        className="w-8 h-8 rounded-xl text-slate-400 hover:text-blue-300 hover:bg-blue-500/15 flex items-center justify-center transition cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    )}
                    {canDeleteDriver && (
                      <button
                        type="button"
                        onClick={() => onDeleteDriver(driver.id)}
                        title={`Excluir ${driver.name}`}
                        aria-label={`Excluir ${driver.name}`}
                        className="w-8 h-8 rounded-xl text-slate-400 hover:text-red-300 hover:bg-red-500/15 flex items-center justify-center transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
