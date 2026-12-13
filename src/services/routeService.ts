import { supabase } from '../lib/supabase';
import type { DeliveryRoute } from '../types';

const ROUTES_STORAGE_KEY = 'rotaclientes_routes_v1';

interface SupabaseRouteRow {
  id: string;
  name: string;
  created_at: string;
}

function getDefaultRoutes(): DeliveryRoute[] {
  const now = new Date().toISOString();
  return [
    { id: 'route-1', name: 'Rota Centro', createdAt: now },
    { id: 'route-2', name: 'Rota Jardins', createdAt: now },
  ];
}

function mapRowToRoute(row: SupabaseRouteRow): DeliveryRoute {
  return {
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
  };
}

function readLocalRoutes(): DeliveryRoute[] {
  const raw = localStorage.getItem(ROUTES_STORAGE_KEY);
  if (!raw) {
    const defaults = getDefaultRoutes();
    localStorage.setItem(ROUTES_STORAGE_KEY, JSON.stringify(defaults));
    return defaults;
  }
  try {
    const parsed = JSON.parse(raw) as DeliveryRoute[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalRoutes(routes: DeliveryRoute[]): void {
  localStorage.setItem(ROUTES_STORAGE_KEY, JSON.stringify(routes));
}

export async function listRoutes(): Promise<DeliveryRoute[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('routes')
      .select('*')
      .order('name', { ascending: true });

    if (!error && data) {
      return (data as SupabaseRouteRow[]).map(mapRowToRoute);
    }
  }

  return readLocalRoutes().sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export async function createRouteRecord(name: string): Promise<DeliveryRoute> {
  const cleanName = name.trim();
  if (!cleanName) {
    throw new Error('Informe o nome da rota.');
  }

  if (supabase) {
    const { data, error } = await supabase
      .from('routes')
      .insert({ name: cleanName })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Esta rota já está cadastrada.');
      }
      throw new Error(`Erro ao cadastrar rota: ${error.message}`);
    }
    return mapRowToRoute(data as SupabaseRouteRow);
  }

  const current = readLocalRoutes();
  if (current.some((r) => r.name.toLowerCase() === cleanName.toLowerCase())) {
    throw new Error('Esta rota já está cadastrada.');
  }

  const newRoute: DeliveryRoute = {
    id: crypto.randomUUID ? crypto.randomUUID() : `route-${Date.now()}`,
    name: cleanName,
    createdAt: new Date().toISOString(),
  };

  writeLocalRoutes([...current, newRoute]);
  return newRoute;
}

export async function updateRouteRecord(
  id: string,
  name: string,
): Promise<DeliveryRoute> {
  const cleanName = name.trim();
  if (!cleanName) {
    throw new Error('Informe o nome da rota.');
  }

  if (supabase) {
    const { data, error } = await supabase
      .from('routes')
      .update({ name: cleanName })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Já existe outra rota com este nome.');
      }
      throw new Error(`Erro ao atualizar rota: ${error.message}`);
    }
    return mapRowToRoute(data as SupabaseRouteRow);
  }

  const current = readLocalRoutes();
  if (
    current.some(
      (r) => r.id !== id && r.name.toLowerCase() === cleanName.toLowerCase(),
    )
  ) {
    throw new Error('Já existe outra rota com este nome.');
  }

  let updated: DeliveryRoute | null = null;
  const next = current.map((r) => {
    if (r.id !== id) return r;
    updated = { ...r, name: cleanName };
    return updated;
  });

  if (!updated) throw new Error('Rota não encontrada.');
  writeLocalRoutes(next);
  return updated;
}

export async function deleteRouteRecord(id: string): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('routes').delete().eq('id', id);
    if (error) {
      throw new Error(`Erro ao excluir rota: ${error.message}`);
    }
    return;
  }

  const current = readLocalRoutes();
  writeLocalRoutes(current.filter((r) => r.id !== id));
}
