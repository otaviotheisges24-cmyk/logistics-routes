import {
  Truck,
  ArrowRight,
  UserPlus,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import type { AppUser, Client } from '../types';

interface DriversTabProps {
  driverUsers: AppUser[];
  clients: Client[];
  isAdmin: boolean;
  onManageUsers: () => void;
  onFilterByDriver: (driverName: string) => void;
}

export function DriversTab({
  driverUsers,
  clients,
  isAdmin,
  onManageUsers,
  onFilterByDriver,
}: DriversTabProps) {
  return (
    <div className="space-y-4">
      {/* Cabeçalho da Tela de Motoristas */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Motoristas</h2>
          <p className="text-xs text-slate-500">
            Vinculados automaticamente aos usuários com perfil Motorista
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={onManageUsers}
            className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold shadow-sm cursor-pointer transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>Novo motorista</span>
          </button>
        )}
      </div>

      {/* Lista automática de Motoristas vindos de Usuários */}
      <div className="space-y-2.5">
        {driverUsers.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">
                Nenhum motorista cadastrado
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                {isAdmin
                  ? 'Cadastre um usuário com perfil Motorista na aba Usuários para aparecer aqui automaticamente.'
                  : 'Peça ao administrador para cadastrar um usuário com perfil Motorista.'}
              </p>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={onManageUsers}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm shadow-sm cursor-pointer"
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
                className={`bg-white rounded-2xl border shadow-sm p-4 transition ${
                  driver.active
                    ? 'border-slate-200/90'
                    : 'border-slate-200 bg-slate-50/70 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                      <Truck className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold text-slate-900 truncate">
                          {driver.name}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full ${
                            driver.active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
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
                      <p className="text-xs text-slate-500 mt-0.5">
                        @{driver.username} • {clientsCount}{' '}
                        {clientsCount === 1
                          ? 'cliente vinculado'
                          : 'clientes vinculados'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onFilterByDriver(driver.name)}
                    title="Ver clientes deste motorista"
                    className="shrink-0 px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                  >
                    <span>Ver</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
