import { useEffect, useState, type FormEvent } from 'react';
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
  Gift,
  Users as UsersIcon,
  Smartphone,
} from 'lucide-react';
import type { AppUser, AppUserInput, UserPermissions, UserRole } from '../types';
import {
  ALL_PERMISSIONS_TRUE,
  DEFAULT_NON_ADMIN_PERMISSIONS,
  getRoleLabel,
} from '../services/userService';
import {
  changeAdminPasswordWithTotp,
  getAdminTotpStatus,
} from '../services/totpService';
import { AdminTotpModal } from './AdminTotpModal';
import { formatPhoneBR } from '../utils/maps';

interface UsersTabProps {
  users: AppUser[];
  currentUserId: string;
  canCreateUser: boolean;
  canEditUser: boolean;
  canDeleteUser: boolean;
  onCreateUser: (input: AppUserInput) => Promise<void>;
  onUpdateUser: (id: string, input: AppUserInput) => Promise<void>;
  onDeleteUser: (id: string) => Promise<void>;
}

type UserModalTab = 'details' | 'permissions';

const ROLE_STYLES: Record<UserRole, string> = {
  admin: 'bg-blue-500/20 text-blue-200 border-blue-400/30',
  driver: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/30',
  salesperson: 'bg-violet-500/20 text-violet-200 border-violet-400/30',
};

function RoleIcon({ role }: { role: UserRole }) {
  if (role === 'admin') return <ShieldCheck className="w-3.5 h-3.5" />;
  if (role === 'driver') return <Truck className="w-3.5 h-3.5" />;
  return <Briefcase className="w-3.5 h-3.5" />;
}

export function UsersTab({
  users,
  currentUserId,
  canCreateUser,
  canEditUser,
  canDeleteUser,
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
  const [permissions, setPermissions] = useState<UserPermissions>({
    ...DEFAULT_NON_ADMIN_PERMISSIONS,
  });

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [listError, setListError] = useState('');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [adminTotpEnabled, setAdminTotpEnabled] = useState(false);
  const [isTotpModalOpen, setIsTotpModalOpen] = useState(false);
  const [adminTotpCode, setAdminTotpCode] = useState('');

  useEffect(() => {
    getAdminTotpStatus()
      .then((res) => setAdminTotpEnabled(res.enabled))
      .catch(() => {
        // ignore if offline/local
      });
  }, []);

  const currentUser = users.find((u) => u.id === currentUserId);
  const isCurrentMasterAdmin =
    currentUser?.username.toLowerCase() === 'admin';
  const isEditingMasterAdmin =
    editingUser?.username.toLowerCase() === 'admin';
  const needsAdminTotpForPassword =
    isEditingMasterAdmin && adminTotpEnabled && password.trim().length > 0;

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
    setPermissions({ ...DEFAULT_NON_ADMIN_PERMISSIONS });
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
    setPermissions({ ...user.permissions });
    setAdminTotpCode('');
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
    setPermissions({ ...user.permissions });
    setAdminTotpCode('');
    setFormError('');
    setIsFormOpen(true);
  }

  function togglePerm(key: keyof UserPermissions) {
    setPermissions((prev) => {
      const nextVal = !prev[key];
      const next = { ...prev, [key]: nextVal };

      // Se desmarcar a permissão pai (Visualizar), desmarca automaticamente as subpermissões
      if (key === 'canAccessRoutes' && !nextVal) {
        next.canCreateRoute = false;
        next.canEditRoute = false;
        next.canDeleteRoute = false;
      }
      if (key === 'canAccessDrivers' && !nextVal) {
        next.canCreateDriver = false;
        next.canEditDriver = false;
        next.canDeleteDriver = false;
      }
      if (key === 'canAccessUsers' && !nextVal) {
        next.canCreateUser = false;
        next.canEditUser = false;
        next.canDeleteUser = false;
      }

      // Se marcar qualquer subpermissão, ativa automaticamente a permissão pai (Visualizar)
      if (
        (key === 'canCreateRoute' ||
          key === 'canEditRoute' ||
          key === 'canDeleteRoute') &&
        nextVal
      ) {
        next.canAccessRoutes = true;
      }
      if (
        (key === 'canCreateDriver' ||
          key === 'canEditDriver' ||
          key === 'canDeleteDriver') &&
        nextVal
      ) {
        next.canAccessDrivers = true;
      }
      if (
        (key === 'canCreateUser' ||
          key === 'canEditUser' ||
          key === 'canDeleteUser') &&
        nextVal
      ) {
        next.canAccessUsers = true;
      }

      return next;
    });
  }

  function handleRoleSelect(nextRole: UserRole) {
    setRole(nextRole);
    if (nextRole === 'admin' && !editingUser) {
      setPermissions({ ...ALL_PERMISSIONS_TRUE });
    }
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

    if (needsAdminTotpForPassword && adminTotpCode.trim().length !== 6) {
      setModalTab('details');
      setFormError(
        'Digite o código de 6 dígitos do Google Authenticator para alterar a senha do admin.',
      );
      return;
    }

    setSaving(true);
    try {
      const isMasterAdmin = username.trim().toLowerCase() === 'admin';

      if (needsAdminTotpForPassword) {
        await changeAdminPasswordWithTotp(password.trim(), adminTotpCode.trim());
      }

      const payload: AppUserInput = {
        name,
        username,
        email,
        phone,
        password: needsAdminTotpForPassword
          ? undefined
          : password.trim() || undefined,
        role,
        active,
        permissions: isMasterAdmin ? { ...ALL_PERMISSIONS_TRUE } : permissions,
      };
      if (editingUser) {
        await onUpdateUser(editingUser.id, payload);
      } else {
        await onCreateUser(payload);
      }
      setAdminTotpCode('');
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
    <div className="space-y-4">
      {/* Cabeçalho da Aba Usuários */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h2 className="type-heading text-white">Gerenciar Usuários</h2>
          <p className="type-meta text-slate-400">
            Senhas protegidas com criptografia bcrypt (LGPD)
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isCurrentMasterAdmin && (
            <button
              type="button"
              onClick={() => setIsTotpModalOpen(true)}
              className={`shrink-0 h-10 px-3.5 rounded-2xl border type-meta font-semibold inline-flex items-center gap-1.5 cursor-pointer transition ${
                adminTotpEnabled
                  ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/35 text-emerald-200'
                  : 'bg-white/8 hover:bg-white/15 border-white/15 text-slate-200'
              }`}
              title="Configurar Google Authenticator para proteger a senha do admin"
            >
              <Smartphone className="w-4 h-4" />
              <span>{adminTotpEnabled ? '2FA Ativo' : 'Authenticator'}</span>
            </button>
          )}
          {canCreateUser && (
            <button
              type="button"
              onClick={openNewModal}
              className="shrink-0 h-10 px-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white type-meta font-semibold shadow-lg shadow-blue-600/25 inline-flex items-center gap-2 cursor-pointer transition"
            >
              <UserPlus className="w-4 h-4" />
              <span>Novo usuário</span>
            </button>
          )}
        </div>
      </div>

      {listError && (
        <div className="rounded-2xl bg-red-500/15 border border-red-400/30 p-4 type-body text-red-200 font-medium">
          {listError}
        </div>
      )}

      {/* Lista de Usuários */}
      <div className="space-y-4">
        {users.map((user) => {
          const isCurrent = user.id === currentUserId;

          return (
            <article
              key={user.id}
              className={`glass-card rounded-3xl p-4 space-y-4 transition ${
                user.active ? '' : 'opacity-65'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="type-heading text-white truncate">
                      {user.name}
                    </h3>
                    {isCurrent && (
                      <span className="type-meta font-bold uppercase px-2 py-0.5 rounded-full bg-white/15 text-white border border-white/20">
                        Você
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 type-meta font-semibold px-2.5 py-0.5 rounded-full border ${ROLE_STYLES[user.role]}`}
                    >
                      <RoleIcon role={user.role} />
                      {getRoleLabel(user.role)}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 type-meta font-medium px-2 py-0.5 rounded-full ${
                        user.active
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                          : 'bg-white/10 text-slate-400'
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
                  {canEditUser && (
                    <button
                      type="button"
                      onClick={() => openEditModal(user, 'permissions')}
                      title="Configurar permissões"
                      aria-label={`Permissões de ${user.name}`}
                      className="w-10 h-10 rounded-2xl text-slate-400 hover:text-amber-300 hover:bg-amber-500/15 flex items-center justify-center transition cursor-pointer"
                    >
                      <KeyRound className="w-4 h-4" />
                    </button>
                  )}
                  {canCreateUser && (
                    <button
                      type="button"
                      onClick={() => openReplicateModal(user)}
                      title={`Replicar ${user.name}`}
                      aria-label={`Replicar ${user.name}`}
                      className="w-10 h-10 rounded-2xl text-slate-400 hover:text-indigo-300 hover:bg-indigo-500/15 flex items-center justify-center transition cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  )}
                  {canEditUser && (
                    <button
                      type="button"
                      onClick={() => openEditModal(user, 'details')}
                      title={`Editar ${user.name}`}
                      aria-label={`Editar ${user.name}`}
                      className="w-10 h-10 rounded-2xl text-slate-400 hover:text-blue-300 hover:bg-blue-500/15 flex items-center justify-center transition cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  )}
                  {canDeleteUser && !isCurrent && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDeleteId((prev) =>
                          prev === user.id ? null : user.id,
                        )
                      }
                      aria-label={`Excluir ${user.name}`}
                      className="w-10 h-10 rounded-2xl text-slate-400 hover:text-red-300 hover:bg-red-500/15 flex items-center justify-center transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Resumo de permissões */}
              <div className="flex items-center gap-2 flex-wrap type-meta">
                <span className="font-semibold text-slate-400">Permissões:</span>
                {user.username.toLowerCase() === 'admin' ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-200 border border-blue-400/30 font-semibold">
                    Acesso total (Master)
                  </span>
                ) : (
                  <>
                    {user.permissions.canAddBonus && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/30 font-semibold">
                        <Gift className="w-3 h-3" />
                        Bonificação
                      </span>
                    )}
                    {(user.permissions.canAccessRoutes ||
                      user.permissions.canCreateRoute ||
                      user.permissions.canEditRoute) && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 font-semibold">
                        <Route className="w-3 h-3" />
                        Rotas
                      </span>
                    )}
                    {(user.permissions.canAccessDrivers ||
                      user.permissions.canCreateDriver) && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-200 border border-sky-400/30 font-semibold">
                        <Truck className="w-3 h-3" />
                        Motoristas
                      </span>
                    )}
                    {user.permissions.canCreateUser && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-200 border border-violet-400/30 font-semibold">
                        <UsersIcon className="w-3 h-3" />
                        Criar Usuários
                      </span>
                    )}
                    {(user.permissions.canDeleteClient ||
                      user.permissions.canDeleteRoute ||
                      user.permissions.canDeleteDriver ||
                      user.permissions.canDeleteUser) && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/20 text-red-200 border border-red-400/30 font-semibold">
                        <Trash2 className="w-3 h-3" />
                        Exclusões
                      </span>
                    )}
                  </>
                )}
              </div>

              {/* Login, Recuperação e Status de Criptografia */}
              <div className="grid grid-cols-2 gap-2 type-meta bg-white/6 rounded-2xl p-3 border border-white/10">
                <div>
                  <span className="text-slate-400 block">Login</span>
                  <span className="font-mono font-semibold text-white">
                    {user.username}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Senha</span>
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-300">
                    <Lock className="w-3 h-3" />
                    Criptografada
                  </span>
                </div>
                {(user.email || user.phone) && (
                  <div className="col-span-2 pt-2 border-t border-white/10 flex flex-wrap gap-x-4 gap-y-1 type-meta text-slate-300">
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
              {canEditUser && !isCurrent && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(user)}
                    className="type-meta font-semibold text-slate-300 hover:text-white underline cursor-pointer"
                  >
                    {user.active ? 'Desativar acesso' : 'Reativar acesso'}
                  </button>
                </div>
              )}

              {/* Confirmação de exclusão */}
              {confirmDeleteId === user.id && (
                <div className="rounded-2xl bg-red-500/15 border border-red-400/30 p-3 flex items-center justify-between gap-2">
                  <span className="type-body font-medium text-red-100">
                    Excluir este usuário?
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
                      disabled={deletingId === user.id}
                      onClick={() => handleConfirmDelete(user.id)}
                      className="h-8 px-3 rounded-xl type-meta font-semibold text-white bg-red-600 hover:bg-red-500 disabled:opacity-60 cursor-pointer"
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
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-3 pb-20 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full sm:max-w-md rounded-3xl shadow-2xl max-h-[84dvh] flex flex-col overflow-hidden">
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

                  {/* Código do Google Authenticator obrigatório ao alterar senha do admin */}
                  {needsAdminTotpForPassword && (
                    <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-2">
                      <label
                        htmlFor="admin-totp-code"
                        className="flex items-center gap-1.5 text-xs font-bold text-emerald-900"
                      >
                        <Smartphone className="w-4 h-4 text-emerald-600" />
                        <span>
                          Código do Google Authenticator (obrigatório)
                        </span>
                      </label>
                      <input
                        id="admin-totp-code"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        required
                        value={adminTotpCode}
                        onChange={(e) =>
                          setAdminTotpCode(
                            e.target.value.replace(/\D/g, '').slice(0, 6),
                          )
                        }
                        placeholder="000000"
                        className="w-full px-4 py-3 rounded-xl border border-emerald-300 bg-white text-slate-900 text-center text-xl font-mono font-bold tracking-[0.35em] focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>
                  )}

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
                          onClick={() => handleRoleSelect(item.id)}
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
                  {username.trim().toLowerCase() === 'admin' ? (
                    <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4 text-sm text-blue-900 space-y-1">
                      <p className="font-bold flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-blue-600" />
                        Administrador Principal (Master)
                      </p>
                      <p className="text-xs text-blue-800 leading-relaxed">
                        O login <strong>admin</strong> principal mantém todas as
                        permissões sempre ativas para garantir controle total do
                        sistema. Nos demais usuários (inclusive outros admins),
                        você pode marcar ou desmarcar cada permissão abaixo.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-slate-500">
                          Marque exatamente o que este usuário pode fazer:
                        </p>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setPermissions({ ...ALL_PERMISSIONS_TRUE })
                            }
                            className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                          >
                            Marcar todas
                          </button>
                          <span className="text-slate-300">|</span>
                          <button
                            type="button"
                            onClick={() =>
                              setPermissions({ ...DEFAULT_NON_ADMIN_PERMISSIONS })
                            }
                            className="text-[11px] font-semibold text-slate-500 hover:underline cursor-pointer"
                          >
                            Padrão
                          </button>
                        </div>
                      </div>

                      {/* Grupo 1: Clientes e Bonificação */}
                      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Clientes e Bonificação
                        </p>
                        {(
                          [
                            ['canCreateClient', 'Cadastrar clientes'],
                            ['canEditClient', 'Editar clientes'],
                            ['canDeleteClient', 'Excluir clientes'],
                            ['canAddBonus', 'Adicionar bonificação'],
                          ] as const
                        ).map(([key, label]) => (
                          <label
                            key={key}
                            className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={permissions[key]}
                              onChange={() => togglePerm(key)}
                              className="w-4 h-4 rounded accent-blue-600"
                            />
                            <span>{label}</span>
                          </label>
                        ))}
                      </div>

                      {/* Grupo 2: Rotas (Pai + Subpermissões) */}
                      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                          Rotas
                        </p>
                        <label className="flex items-center gap-2.5 text-xs font-bold text-slate-900 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={permissions.canAccessRoutes}
                            onChange={() => togglePerm('canAccessRoutes')}
                            className="w-4 h-4 rounded accent-indigo-600"
                          />
                          <span>Visualizar aba Rotas</span>
                        </label>
                        <div className="ml-2 pl-3 border-l-2 border-indigo-200 grid grid-cols-3 gap-2 pt-1">
                          {(
                            [
                              ['canCreateRoute', 'Criar'],
                              ['canEditRoute', 'Editar'],
                              ['canDeleteRoute', 'Excluir'],
                            ] as const
                          ).map(([key, label]) => (
                            <label
                              key={key}
                              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={permissions[key]}
                                onChange={() => togglePerm(key)}
                                className="w-3.5 h-3.5 rounded accent-indigo-600"
                              />
                              <span>{label}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Grupo 3: Motoristas (Pai + Subpermissões) */}
                      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-sky-600">
                          Motoristas
                        </p>
                        <label className="flex items-center gap-2.5 text-xs font-bold text-slate-900 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={permissions.canAccessDrivers}
                            onChange={() => togglePerm('canAccessDrivers')}
                            className="w-4 h-4 rounded accent-sky-600"
                          />
                          <span>Visualizar aba Motoristas</span>
                        </label>
                        <div className="ml-2 pl-3 border-l-2 border-sky-200 grid grid-cols-3 gap-2 pt-1">
                          {(
                            [
                              ['canCreateDriver', 'Criar'],
                              ['canEditDriver', 'Editar'],
                              ['canDeleteDriver', 'Excluir'],
                            ] as const
                          ).map(([key, label]) => (
                            <label
                              key={key}
                              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={permissions[key]}
                                onChange={() => togglePerm(key)}
                                className="w-3.5 h-3.5 rounded accent-sky-600"
                              />
                              <span>{label}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Grupo 4: Usuários (Pai + Subpermissões) */}
                      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-violet-600">
                          Usuários
                        </p>
                        <label className="flex items-center gap-2.5 text-xs font-bold text-slate-900 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={permissions.canAccessUsers}
                            onChange={() => togglePerm('canAccessUsers')}
                            className="w-4 h-4 rounded accent-violet-600"
                          />
                          <span>Visualizar aba Usuários</span>
                        </label>
                        <div className="ml-2 pl-3 border-l-2 border-violet-200 grid grid-cols-3 gap-2 pt-1">
                          {(
                            [
                              ['canCreateUser', 'Criar'],
                              ['canEditUser', 'Editar'],
                              ['canDeleteUser', 'Excluir'],
                            ] as const
                          ).map(([key, label]) => (
                            <label
                              key={key}
                              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={permissions[key]}
                                onChange={() => togglePerm(key)}
                                className="w-3.5 h-3.5 rounded accent-violet-600"
                              />
                              <span>{label}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {formError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700 font-medium">
                  {formError}
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
                <div className="flex gap-2 sm:contents">
                  {editingUser && (
                    <button
                      type="button"
                      onClick={() => openReplicateModal(editingUser)}
                      className="flex-1 sm:flex-none py-3 px-3.5 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 font-semibold text-sm hover:bg-indigo-100 flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                      <span>Replicar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="flex-1 py-3 px-4 rounded-xl border border-slate-200 text-slate-700 font-semibold text-sm sm:text-base hover:bg-slate-50 transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:flex-[2] py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base shadow-md shadow-blue-600/20 disabled:opacity-60 transition cursor-pointer"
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
      <AdminTotpModal
        isOpen={isTotpModalOpen}
        enabled={adminTotpEnabled}
        onStatusChange={setAdminTotpEnabled}
        onClose={() => setIsTotpModalOpen(false)}
      />
    </div>
  );
}
