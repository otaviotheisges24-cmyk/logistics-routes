import { useState, type FormEvent } from 'react';
import {
  UserPlus,
  Pencil,
  Trash2,
  ShieldCheck,
  Truck,
  Briefcase,
  X,
  CheckCircle2,
  Ban,
  Copy,
  KeyRound,
  Route,
  User,
  Lock,
  Mail,
  Phone,
} from 'lucide-react';
import type { AppUser, AppUserInput, UserRole } from '../types';
import { getRoleLabel } from '../services/userService';
import { formatPhoneBR } from '../utils/maps';

interface UsersTabProps {
  users: AppUser[];
  currentUserId: string;
  onCreateUser: (input: AppUserInput) => Promise<void>;
  onUpdateUser: (id: string, input: AppUserInput) => Promise<void>;
  onDeleteUser: (id: string) => Promise<void>;
}

type UserModalTab = 'details' | 'permissions';

const ROLE_STYLES: Record<UserRole, string> = {
  admin: 'bg-blue-50 text-blue-700 border-blue-200',
  driver: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  salesperson: 'bg-violet-50 text-violet-700 border-violet-200',
};

function RoleIcon({ role }: { role: UserRole }) {
  if (role === 'admin') return <ShieldCheck className="w-3.5 h-3.5" />;
  if (role === 'driver') return <Truck className="w-3.5 h-3.5" />;
  return <Briefcase className="w-3.5 h-3.5" />;
}

export function UsersTab({
  users,
  currentUserId,
  onCreateUser,
  onUpdateUser,
  onDeleteUser,
}: UsersTabProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [modalTab, setModalTab] = useState<UserModalTab>('details');
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('driver');
  const [active, setActive] = useState(true);
  const [canAccessRoutes, setCanAccessRoutes] = useState(false);
  const [canAccessDrivers, setCanAccessDrivers] = useState(false);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [listError, setListError] = useState('');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function openNewModal() {
    setEditingUser(null);
    setModalTab('details');
    setName('');
    setUsername('');
    setEmail('');
    setPhone('');
    setPassword('');
    setRole('driver');
    setActive(true);
    setCanAccessRoutes(false);
    setCanAccessDrivers(false);
    setFormError('');
    setIsFormOpen(true);
  }

  function openEditModal(user: AppUser, initialTab: UserModalTab = 'details') {
    setEditingUser(user);
    setModalTab(initialTab);
    setName(user.name);
    setUsername(user.username);
    setEmail(user.email);
    setPhone(user.phone);
    setPassword('');
    setRole(user.role);
    setActive(user.active);
    setCanAccessRoutes(user.permissions.canAccessRoutes);
    setCanAccessDrivers(user.permissions.canAccessDrivers);
    setFormError('');
    setIsFormOpen(true);
  }

  function openReplicateModal(user: AppUser) {
    setEditingUser(null);
    setModalTab('details');
    setName(`${user.name} (Cópia)`);
    let suffix = 2;
    let candidate = `${user.username}${suffix}`;
    while (
      users.some((u) => u.username.toLowerCase() === candidate.toLowerCase())
    ) {
      suffix += 1;
      candidate = `${user.username}${suffix}`;
    }
    setUsername(candidate);
    setEmail('');
    setPhone('');
    setPassword('');
    setRole(user.role);
    setActive(user.active);
    setCanAccessRoutes(user.permissions.canAccessRoutes);
    setCanAccessDrivers(user.permissions.canAccessDrivers);
    setFormError('');
    setIsFormOpen(true);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError('');

    if (!name.trim() || !username.trim()) {
      setModalTab('details');
      setFormError('Preencha nome e login na aba Dados.');
      return;
    }

    if (!editingUser && password.trim().length < 4) {
      setModalTab('details');
      setFormError('Defina uma senha com pelo menos 4 caracteres.');
      return;
    }

    if (editingUser && password.trim() && password.trim().length < 4) {
      setModalTab('details');
      setFormError('A nova senha deve ter pelo menos 4 caracteres.');
      return;
    }

    setSaving(true);
    try {
      const payload: AppUserInput = {
        name,
        username,
        email,
        phone,
        password: password.trim() || undefined,
        role,
        active,
        permissions:
          role === 'admin'
            ? { canAccessRoutes: true, canAccessDrivers: true }
            : { canAccessRoutes, canAccessDrivers },
      };
      if (editingUser) {
        await onUpdateUser(editingUser.id, payload);
      } else {
        await onCreateUser(payload);
      }
      setIsFormOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Erro ao salvar usuário.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(user: AppUser) {
    setListError('');
    if (user.id === currentUserId && user.active) {
      setListError('Você não pode desativar o seu próprio login.');
      return;
    }
    try {
      await onUpdateUser(user.id, {
        name: user.name,
        username: user.username,
        email: user.email,
        phone: user.phone,
        role: user.role,
        active: !user.active,
        permissions: user.permissions,
      });
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'Erro ao alterar status.',
      );
    }
  }

  async function handleConfirmDelete(id: string) {
    setListError('');
    setDeletingId(id);
    try {
      await onDeleteUser(id);
      setConfirmDeleteId(null);
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'Erro ao excluir usuário.',
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-3.5">
      {/* Cabeçalho da Aba Usuários */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Gerenciar Usuários
          </h2>
          <p className="text-xs text-slate-500">
            Senhas protegidas com criptografia bcrypt (LGPD)
          </p>
        </div>
        <button
          type="button"
          onClick={openNewModal}
          className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm cursor-pointer transition"
        >
          <UserPlus className="w-4 h-4" />
          <span>Novo usuário</span>
        </button>
      </div>

      {listError && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700 font-medium">
          {listError}
        </div>
      )}

      {/* Lista de Usuários */}
      <div className="space-y-2.5">
        {users.map((user) => {
          const isCurrent = user.id === currentUserId;

          return (
            <article
              key={user.id}
              className={`bg-white rounded-2xl border shadow-sm p-4 space-y-3 transition ${
                user.active
                  ? 'border-slate-200/90'
                  : 'border-slate-200 bg-slate-50/70 opacity-80'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-slate-900 truncate">
                      {user.name}
                    </h3>
                    {isCurrent && (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-900 text-white">
                        Você
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${ROLE_STYLES[user.role]}`}
                    >
                      <RoleIcon role={user.role} />
                      {getRoleLabel(user.role)}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                        user.active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {user.active ? (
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
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(user, 'permissions')}
                    title="Configurar permissões"
                    aria-label={`Permissões de ${user.name}`}
                    className="p-2 rounded-xl text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openReplicateModal(user)}
                    title={`Replicar ${user.name}`}
                    aria-label={`Replicar ${user.name}`}
                    className="p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(user, 'details')}
                    title={`Editar ${user.name}`}
                    aria-label={`Editar ${user.name}`}
                    className="p-2 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDeleteId((prev) =>
                          prev === user.id ? null : user.id,
                        )
                      }
                      aria-label={`Excluir ${user.name}`}
                      className="p-2 rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Resumo de permissões */}
              <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                <span className="font-semibold text-slate-400">Permissões:</span>
                {user.role === 'admin' ? (
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold">
                    Acesso total
                  </span>
                ) : (
                  <>
                    {user.permissions.canAccessRoutes && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
                        <Route className="w-3 h-3" />
                        Rotas
                      </span>
                    )}
                    {user.permissions.canAccessDrivers && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 font-semibold">
                        <Truck className="w-3 h-3" />
                        Motoristas
                      </span>
                    )}
                    {!user.permissions.canAccessRoutes &&
                      !user.permissions.canAccessDrivers && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium">
                          Somente clientes
                        </span>
                      )}
                  </>
                )}
              </div>

              {/* Login, Recuperação e Status de Criptografia */}
              <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-xl p-2.5 border border-slate-200/70">
                <div>
                  <span className="text-slate-400 block">Login</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {user.username}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Senha</span>
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                    <Lock className="w-3 h-3" />
                    Criptografada
                  </span>
                </div>
                {(user.email || user.phone) && (
                  <div className="col-span-2 pt-1.5 border-t border-slate-200/70 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600">
                    {user.email && (
                      <span className="inline-flex items-center gap-1 truncate">
                        <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                        {user.email}
                      </span>
                    )}
                    {user.phone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                        {user.phone}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Ação rápida ativar/desativar */}
              {!isCurrent && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(user)}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline cursor-pointer"
                  >
                    {user.active ? 'Desativar acesso' : 'Reativar acesso'}
                  </button>
                </div>
              )}

              {/* Confirmação de exclusão */}
              {confirmDeleteId === user.id && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-red-800">
                    Excluir este usuário?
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
                      disabled={deletingId === user.id}
                      onClick={() => handleConfirmDelete(user.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                    >
                      {deletingId === user.id ? 'Excluindo...' : 'Excluir'}
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Modal de Criar / Editar Usuário com Aba de Dados e Aba de Permissões */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden">
            {/* Topo */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">
                {editingUser ? 'Editar Usuário' : 'Novo Usuário'}
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                aria-label="Fechar"
                className="p-2 -mr-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Abas do Modal: Dados | Permissões */}
            <div className="px-5 pt-3 pb-1 border-b border-slate-100 bg-slate-50/70">
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-200/70 rounded-xl">
                <button
                  type="button"
                  onClick={() => setModalTab('details')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    modalTab === 'details'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Dados</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalTab('permissions')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    modalTab === 'permissions'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Permissões</span>
                </button>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-5 space-y-4 overflow-y-auto"
            >
              {modalTab === 'details' ? (
                <>
                  <div>
                    <label
                      htmlFor="user-name"
                      className="block text-sm font-semibold text-slate-700 mb-1.5"
                    >
                      Nome completo <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="user-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex: Carlos Motorista"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-base focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="user-username"
                        className="block text-sm font-semibold text-slate-700 mb-1.5"
                      >
                        Login <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="user-username"
                        type="text"
                        required
                        value={username}
                        onChange={(e) =>
                          setUsername(e.target.value.replace(/\s+/g, ''))
                        }
                        placeholder="Ex: carlos"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-base focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="user-password"
                        className="block text-sm font-semibold text-slate-700 mb-1.5"
                      >
                        {editingUser ? 'Nova senha' : 'Senha'}{' '}
                        {!editingUser && (
                          <span className="text-red-500">*</span>
                        )}
                      </label>
                      <input
                        id="user-password"
                        type="password"
                        required={!editingUser}
                        minLength={editingUser ? undefined : 4}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                          editingUser
                            ? 'Vazio para manter'
                            : 'Mín. 4 caracteres'
                        }
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-base focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                      />
                    </div>
                  </div>

                  {/* E-mail e Telefone para recuperação de senha */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="user-email"
                        className="block text-sm font-semibold text-slate-700 mb-1.5"
                      >
                        E-mail{' '}
                        <span className="text-slate-400 font-normal text-xs">
                          (recuperação)
                        </span>
                      </label>
                      <input
                        id="user-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="email@empresa.com"
                        className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="user-phone"
                        className="block text-sm font-semibold text-slate-700 mb-1.5"
                      >
                        Telefone{' '}
                        <span className="text-slate-400 font-normal text-xs">
                          (recuperação)
                        </span>
                      </label>
                      <input
                        id="user-phone"
                        type="tel"
                        inputMode="tel"
                        value={phone}
                        onChange={(e) =>
                          setPhone(formatPhoneBR(e.target.value))
                        }
                        placeholder="(11) 99999-9999"
                        className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                      Perfil / Tela de acesso
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'driver', label: 'Motorista' },
                          { id: 'salesperson', label: 'Vendedor' },
                          { id: 'admin', label: 'Admin' },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setRole(item.id)}
                          className={`py-2.5 px-2 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition cursor-pointer ${
                            role === item.id
                              ? 'bg-blue-50 border-blue-600 text-blue-700'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <RoleIcon role={item.id} />
                          <span>{item.label}</span>
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1.5">
                      {role === 'admin'
                        ? 'Acesso total: cadastros, rotas, motoristas e usuários.'
                        : 'Use a aba Permissões acima para liberar acesso às telas de Rotas e Motoristas.'}
                    </p>
                  </div>

                  <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={active}
                      disabled={editingUser?.id === currentUserId}
                      onChange={(e) => setActive(e.target.checked)}
                      className="w-4 h-4 rounded accent-blue-600"
                    />
                    <span>Usuário ativo (pode fazer login)</span>
                  </label>
                </>
              ) : (
                <div className="space-y-3">
                  {role === 'admin' ? (
                    <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4 text-sm text-blue-900 space-y-1">
                      <p className="font-bold flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-blue-600" />
                        Permissão total de Administrador
                      </p>
                      <p className="text-xs text-blue-800 leading-relaxed">
                        Usuários com perfil <strong>Administrador</strong> já
                        possuem acesso liberado automaticamente a Rotas,
                        Motoristas, Usuários e exclusão de cadastros.
                      </p>
                    </div>
                  ) : (
                    <>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Escolha quais áreas extras este usuário pode acessar no
                        menu lateral:
                      </p>

                      {/* Permissão: Rotas */}
                      <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 cursor-pointer transition">
                        <input
                          type="checkbox"
                          checked={canAccessRoutes}
                          onChange={(e) => setCanAccessRoutes(e.target.checked)}
                          className="mt-1 w-4 h-4 rounded accent-indigo-600"
                        />
                        <div className="min-w-0">
                          <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                            <Route className="w-4 h-4 text-indigo-600" />
                            Acessar Rotas
                          </span>
                          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                            Permite abrir a tela de Rotas, cadastrar novas rotas
                            e editar nomes de rotas.
                          </p>
                        </div>
                      </label>

                      {/* Permissão: Motoristas */}
                      <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 cursor-pointer transition">
                        <input
                          type="checkbox"
                          checked={canAccessDrivers}
                          onChange={(e) =>
                            setCanAccessDrivers(e.target.checked)
                          }
                          className="mt-1 w-4 h-4 rounded accent-sky-600"
                        />
                        <div className="min-w-0">
                          <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                            <Truck className="w-4 h-4 text-sky-600" />
                            Acessar Motoristas
                          </span>
                          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                            Permite abrir a tela de Motoristas para visualizar
                            motoristas e filtrar clientes por motorista.
                          </p>
                        </div>
                      </label>
                    </>
                  )}
                </div>
              )}

              {formError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700 font-medium">
                  {formError}
                </div>
              )}

              <div className="flex gap-2.5 pt-2">
                {editingUser && (
                  <button
                    type="button"
                    onClick={() => openReplicateModal(editingUser)}
                    className="py-3.5 px-3.5 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 font-semibold text-sm hover:bg-indigo-100 flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                    <span>Replicar</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="flex-1 py-3.5 px-4 rounded-xl border border-slate-200 text-slate-700 font-semibold text-base hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-[2] py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base shadow-md shadow-blue-600/20 disabled:opacity-60 transition cursor-pointer"
                >
                  {saving
                    ? 'Salvando...'
                    : editingUser
                      ? 'Salvar alterações'
                      : 'Criar usuário'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
