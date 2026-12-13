import { supabase } from '../lib/supabase';
import type { DeliveryDriver } from '../types';

const DRIVERS_STORAGE_KEY = 'rotaclientes_drivers_v1';

interface SupabaseDriverRow {
  id: string;
  name: string;
  created_at: string;
}

function getDefaultDrivers(): DeliveryDriver[] {
  const now = new Date().toISOString();
  return [
    { id: 'driver-1', name: 'João Silva', createdAt: now },
    { id: 'driver-2', name: 'Pedro Santos', createdAt: now },
  ];
}

function mapRowToDriver(row: SupabaseDriverRow): DeliveryDriver {
  return {
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
  };
}

function readLocalDrivers(): DeliveryDriver[] {
  const raw = localStorage.getItem(DRIVERS_STORAGE_KEY);
  if (!raw) {
    const defaults = getDefaultDrivers();
    localStorage.setItem(DRIVERS_STORAGE_KEY, JSON.stringify(defaults));
    return defaults;
  }
  try {
    const parsed = JSON.parse(raw) as DeliveryDriver[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalDrivers(drivers: DeliveryDriver[]): void {
  localStorage.setItem(DRIVERS_STORAGE_KEY, JSON.stringify(drivers));
}

export async function listDrivers(): Promise<DeliveryDriver[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('drivers')
      .select('*')
      .order('name', { ascending: true });

    if (!error && data) {
      return (data as SupabaseDriverRow[]).map(mapRowToDriver);
    }
  }

  return readLocalDrivers().sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export async function createDriverRecord(name: string): Promise<DeliveryDriver> {
  const cleanName = name.trim();
  if (!cleanName) {
    throw new Error('Informe o nome do motorista.');
  }

  if (supabase) {
    const { data, error } = await supabase
      .from('drivers')
      .insert({ name: cleanName })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Este motorista já está cadastrado.');
      }
      throw new Error(`Erro ao cadastrar motorista: ${error.message}`);
    }
    return mapRowToDriver(data as SupabaseDriverRow);
  }

  const current = readLocalDrivers();
  if (current.some((d) => d.name.toLowerCase() === cleanName.toLowerCase())) {
    throw new Error('Este motorista já está cadastrado.');
  }

  const newDriver: DeliveryDriver = {
    id: crypto.randomUUID ? crypto.randomUUID() : `driver-${Date.now()}`,
    name: cleanName,
    createdAt: new Date().toISOString(),
  };

  writeLocalDrivers([...current, newDriver]);
  return newDriver;
}

export async function updateDriverRecord(
  id: string,
  name: string,
): Promise<DeliveryDriver> {
  const cleanName = name.trim();
  if (!cleanName) {
    throw new Error('Informe o nome do motorista.');
  }

  if (supabase) {
    const { data, error } = await supabase
      .from('drivers')
      .update({ name: cleanName })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Já existe outro motorista com este nome.');
      }
      throw new Error(`Erro ao atualizar motorista: ${error.message}`);
    }
    return mapRowToDriver(data as SupabaseDriverRow);
  }

  const current = readLocalDrivers();
  if (
    current.some(
      (d) => d.id !== id && d.name.toLowerCase() === cleanName.toLowerCase(),
    )
  ) {
    throw new Error('Já existe outro motorista com este nome.');
  }

  let updated: DeliveryDriver | null = null;
  const next = current.map((d) => {
    if (d.id !== id) return d;
    updated = { ...d, name: cleanName };
    return updated;
  });

  if (!updated) throw new Error('Motorista não encontrado.');
  writeLocalDrivers(next);
  return updated;
}

export async function deleteDriverRecord(id: string): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('drivers').delete().eq('id', id);
    if (error) {
      throw new Error(`Erro ao excluir motorista: ${error.message}`);
    }
    return;
  }

  const current = readLocalDrivers();
  writeLocalDrivers(current.filter((d) => d.id !== id));
}
