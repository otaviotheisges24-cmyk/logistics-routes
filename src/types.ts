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
  photos: string[];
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
  canAccessRoutes: boolean;
  canAccessDrivers: boolean;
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
}
