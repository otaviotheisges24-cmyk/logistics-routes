export interface ExchangeItem {
  id: string;
  product: string;
  quantity: number;
}

export interface Client {
  id: string;
  name: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  phone: string;
  notes: string;
  driver: string;
  route: string;
  salesperson: string;
  photos: string[];
  exchanges: ExchangeItem[];
  bonus: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientInput {
  name: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  phone: string;
  notes: string;
  driver: string;
  route: string;
  salesperson: string;
  photos?: string[];
  exchanges: ExchangeItem[];
  bonus: string;
}

export interface DeliveryRoute {
  id: string;
  name: string;
  createdAt: string;
}

export interface DeliveryDriver {
  id: string;
  name: string;
  createdAt: string;
}

export type StorageMode = 'supabase' | 'local';

export type UserRole = 'admin' | 'driver' | 'salesperson';

export interface UserPermissions {
  // Clientes e Bonificação
  canCreateClient: boolean;
  canEditClient: boolean;
  canDeleteClient: boolean;
  canAddBonus: boolean;
  // Rotas
  canAccessRoutes: boolean;
  canCreateRoute: boolean;
  canEditRoute: boolean;
  canDeleteRoute: boolean;
  // Motoristas
  canAccessDrivers: boolean;
  canCreateDriver: boolean;
  canEditDriver: boolean;
  canDeleteDriver: boolean;
  // Usuários
  canAccessUsers: boolean;
  canCreateUser: boolean;
  canEditUser: boolean;
  canDeleteUser: boolean;
}

export interface AppUser {
  id: string;
  name: string;
  username: string;
  email: string;
  phone: string;
  role: UserRole;
  active: boolean;
  permissions: UserPermissions;
  createdAt: string;
}

export interface AppUserInput {
  name: string;
  username: string;
  email: string;
  phone: string;
  password?: string;
  role: UserRole;
  active: boolean;
  permissions: UserPermissions;
}

export interface AuthSession {
  mode: StorageMode;
  userId: string;
  role: UserRole;
  driverName: string;
  username: string;
  permissions: UserPermissions;
  email?: string;
  expiresAt: number;
}

export interface LoginLog {
  id: string;
  userId: string | null;
  username: string;
  userName: string;
  role: string;
  ipAddress: string;
  userAgent: string;
  success: boolean;
  failureReason: string;
  loggedAt: string;
}

export interface ExchangeHistoryRecord {
  id: string;
  clientId: string | null;
  clientName: string;
  route: string;
  driver: string;
  product: string;
  quantity: number;
  completedBy: string;
  completedAt: string;
}
