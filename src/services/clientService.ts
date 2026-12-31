import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Client, ClientInput, ExchangeItem, StorageMode } from '../types';
import { MAX_PHOTOS } from '../utils/photos';

const LOCAL_STORAGE_KEY = 'rotaclientes_clients_v1';

interface SupabaseClientRow {
  id: string;
  name: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  notes: string | null;
  driver: string | null;
  route: string | null;
  salesperson: string | null;
  photos: string[] | null;
  exchanges: ExchangeItem[] | null;
  bonus: string | null;
  created_at: string;
  updated_at: string;
}

const SAMPLE_CLIENTS: Client[] = [
  {
    id: 'demo-1',
    name: 'MERCADO BOM PREÇO (SR. CARLOS)',
    location: 'Av. Paulista, 1578 - Bela Vista, São Paulo - SP',
    latitude: -23.561414,
    longitude: -46.655881,
    phone: '(11) 98765-4321',
    notes: 'Entrada de carga pela rua lateral. Recebe até as 17h.',
    driver: 'João Silva',
    route: 'Rota Centro',
    salesperson: 'Marcos Oliveira',
    photos: [],
    exchanges: [],
    bonus: '',
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 'demo-2',
    name: 'PADARIA PÃO QUENTE',
    location: 'Rua Augusta, 2690 - Jardins, São Paulo - SP',
    latitude: -23.56321,
    longitude: -46.66835,
    phone: '(11) 91234-5678',
    notes: 'Tocar a campainha do portão branco nos fundos. Procurar Dona Maria.',
    driver: 'João Silva',
    route: 'Rota Jardins',
    salesperson: 'Ana Paula',
    photos: [],
    exchanges: [],
    bonus: '',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'demo-3',
    name: 'DEPÓSITO CENTRAL FERREIRA',
    location: 'https://maps.google.com/?q=-23.55052,-46.633308',
    latitude: -23.55052,
    longitude: -46.633308,
    phone: '(11) 99988-7766',
    notes: 'Doca 2. Ligar 10 minutos antes de chegar para abrir o portão.',
    driver: 'Pedro Santos',
    route: 'Rota Centro',
    salesperson: 'Marcos Oliveira',
    photos: [],
    exchanges: [],
    bonus: '',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

function sanitizePhotos(photos: unknown): string[] {
  if (!Array.isArray(photos)) return [];
  return photos
    .filter((item): item is string => typeof item === 'string' && item.length > 0)
    .slice(0, MAX_PHOTOS);
}

function sanitizeExchanges(exchanges: unknown): ExchangeItem[] {
  if (!Array.isArray(exchanges)) return [];
  return exchanges
    .filter(
      (item): item is Partial<ExchangeItem> =>
        Boolean(item) && typeof item === 'object',
    )
    .map((item, idx) => ({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id
          : `ex-${Date.now()}-${idx}`,
      product: String(item.product ?? '').trim().toUpperCase(),
      quantity: Math.max(1, Number(item.quantity) || 1),
    }))
    .filter((item) => item.product.length > 0);
}

function normalizeLocalClient(raw: Partial<Client>): Client {
  const now = new Date().toISOString();
  return {
    id: raw.id ?? `local-${Date.now()}`,
    name: (raw.name ?? '').toUpperCase(),
    location: raw.location ?? '',
    latitude: typeof raw.latitude === 'number' ? raw.latitude : null,
    longitude: typeof raw.longitude === 'number' ? raw.longitude : null,
    phone: raw.phone ?? '',
    notes: raw.notes ?? '',
    driver: raw.driver ?? '',
    route: raw.route ?? '',
    salesperson: raw.salesperson ?? '',
    photos: sanitizePhotos(raw.photos),
    exchanges: sanitizeExchanges(raw.exchanges),
    bonus: String(raw.bonus ?? ''),
    createdAt: raw.createdAt ?? now,
    updatedAt: raw.updatedAt ?? now,
  };
}

function mapRowToClient(row: SupabaseClientRow): Client {
  return {
    id: row.id,
    name: row.name.toUpperCase(),
    location: row.location,
    latitude: row.latitude,
    longitude: row.longitude,
    phone: row.phone ?? '',
    notes: row.notes ?? '',
    driver: row.driver ?? '',
    route: row.route ?? '',
    salesperson: row.salesperson ?? '',
    photos: sanitizePhotos(row.photos),
    exchanges: sanitizeExchanges(row.exchanges),
    bonus: row.bonus ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function readLocalClients(): Client[] {
  const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (!raw) {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(SAMPLE_CLIENTS));
    return SAMPLE_CLIENTS;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<Client>[];
    return Array.isArray(parsed) ? parsed.map(normalizeLocalClient) : [];
  } catch {
    return [];
  }
}

function writeLocalClients(clients: Client[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(clients));
  } catch {
    throw new Error(
      'Armazenamento local cheio. Remova algumas fotos antigas ou conecte o Supabase.',
    );
  }
}

export function getStorageMode(): StorageMode {
  return isSupabaseConfigured ? 'supabase' : 'local';
}

// Colunas leves para listagem rápida (sem trafegar fotos em base64 na listagem)
const LIGHT_CLIENT_COLUMNS =
  'id, name, location, latitude, longitude, phone, notes, driver, route, salesperson, exchanges, bonus, created_at, updated_at';

export async function listClients(): Promise<Client[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('clients')
      .select(LIGHT_CLIENT_COLUMNS)
      .order('name', { ascending: true });

    if (error) {
      throw new Error(`Erro ao carregar clientes: ${error.message}`);
    }
    return ((data ?? []) as SupabaseClientRow[]).map(mapRowToClient);
  }

  return readLocalClients().sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export async function listClientsWithPhotos(): Promise<Client[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      throw new Error(`Erro ao carregar clientes para backup: ${error.message}`);
    }
    return ((data ?? []) as SupabaseClientRow[]).map(mapRowToClient);
  }

  return readLocalClients().sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export async function getClientPhotos(id: string): Promise<string[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('clients')
      .select('photos')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`Erro ao carregar fotos do cliente: ${error.message}`);
    }
    return sanitizePhotos((data as { photos?: unknown } | null)?.photos);
  }

  const found = readLocalClients().find((c) => c.id === id);
  return found ? sanitizePhotos(found.photos) : [];
}

export async function createClientRecord(input: ClientInput): Promise<Client> {
  const cleanPhotos = sanitizePhotos(input.photos ?? []);
  const clean = {
    name: input.name.trim().toUpperCase(),
    location: input.location.trim(),
    latitude: input.latitude,
    longitude: input.longitude,
    phone: input.phone.trim(),
    notes: input.notes.trim(),
    driver: input.driver.trim(),
    route: input.route.trim(),
    salesperson: input.salesperson.trim(),
    photos: cleanPhotos,
    exchanges: sanitizeExchanges(input.exchanges),
    bonus: input.bonus.trim().toUpperCase(),
  };

  if (supabase) {
    const { data, error } = await supabase
      .from('clients')
      .insert({
        name: clean.name,
        location: clean.location,
        latitude: clean.latitude,
        longitude: clean.longitude,
        phone: clean.phone || null,
        notes: clean.notes || null,
        driver: clean.driver || null,
        route: clean.route || null,
        salesperson: clean.salesperson || null,
        photos: clean.photos,
        exchanges: clean.exchanges,
        bonus: clean.bonus || null,
      })
      .select(LIGHT_CLIENT_COLUMNS)
      .single();

    if (error) {
      throw new Error(`Erro ao cadastrar cliente: ${error.message}`);
    }
    return mapRowToClient(data as SupabaseClientRow);
  }

  const now = new Date().toISOString();
  const newClient: Client = {
    id: crypto.randomUUID ? crypto.randomUUID() : `local-${Date.now()}`,
    ...clean,
    createdAt: now,
    updatedAt: now,
  };

  const current = readLocalClients();
  writeLocalClients([newClient, ...current]);
  return newClient;
}

export async function updateClientRecord(id: string, input: ClientInput): Promise<Client> {
  const hasPhotosUpdate = input.photos !== undefined;
  const cleanPhotos = hasPhotosUpdate ? sanitizePhotos(input.photos) : undefined;
  const clean = {
    name: input.name.trim().toUpperCase(),
    location: input.location.trim(),
    latitude: input.latitude,
    longitude: input.longitude,
    phone: input.phone.trim(),
    notes: input.notes.trim(),
    driver: input.driver.trim(),
    route: input.route.trim(),
    salesperson: input.salesperson.trim(),
    exchanges: sanitizeExchanges(input.exchanges),
    bonus: input.bonus.trim().toUpperCase(),
  };

  if (supabase) {
    const updatePayload: Record<string, unknown> = {
      name: clean.name,
      location: clean.location,
      latitude: clean.latitude,
      longitude: clean.longitude,
      phone: clean.phone || null,
      notes: clean.notes || null,
      driver: clean.driver || null,
      route: clean.route || null,
      salesperson: clean.salesperson || null,
      exchanges: clean.exchanges,
      bonus: clean.bonus || null,
      updated_at: new Date().toISOString(),
    };
    if (hasPhotosUpdate) {
      updatePayload.photos = cleanPhotos;
    }

    const { data, error } = await supabase
      .from('clients')
      .update(updatePayload)
      .eq('id', id)
      .select(LIGHT_CLIENT_COLUMNS)
      .single();

    if (error) {
      throw new Error(`Erro ao atualizar cliente: ${error.message}`);
    }
    return mapRowToClient(data as SupabaseClientRow);
  }

  const current = readLocalClients();
  const now = new Date().toISOString();
  let updated: Client | null = null;

  const next = current.map((item) => {
    if (item.id !== id) return item;
    updated = {
      ...item,
      ...clean,
      photos: hasPhotosUpdate ? (cleanPhotos ?? []) : item.photos,
      updatedAt: now,
    };
    return updated;
  });

  if (!updated) {
    throw new Error('Cliente não encontrado.');
  }

  writeLocalClients(next);
  return updated;
}

export async function deleteClientRecord(id: string): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('clients').delete().eq('id', id);
    if (error) {
      throw new Error(`Erro ao excluir cliente: ${error.message}`);
    }
    return;
  }

  const current = readLocalClients();
  writeLocalClients(current.filter((item) => item.id !== id));
}
