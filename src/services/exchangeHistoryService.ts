import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Client, ExchangeHistoryRecord } from '../types';

const LOCAL_HISTORY_KEY = 'rotaclientes_exchange_history_v1';

interface SupabaseExchangeHistoryRow {
  id: string;
  client_id: string | null;
  client_name: string;
  route: string | null;
  driver: string | null;
  product: string;
  quantity: number;
  completed_by: string | null;
  completed_at: string;
}

function mapRow(row: SupabaseExchangeHistoryRow): ExchangeHistoryRecord {
  return {
    id: row.id,
    clientId: row.client_id,
    clientName: row.client_name.toUpperCase(),
    route: row.route ?? '',
    driver: row.driver ?? '',
    product: row.product.toUpperCase(),
    quantity: row.quantity,
    completedBy: row.completed_by ?? '',
    completedAt: row.completed_at,
  };
}

function readLocalHistory(): ExchangeHistoryRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_HISTORY_KEY);
    const parsed = raw ? (JSON.parse(raw) as ExchangeHistoryRecord[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function recordCompletedExchanges(
  client: Client,
  completedBy: string,
): Promise<void> {
  if (!client.exchanges || client.exchanges.length === 0) return;

  if (isSupabaseConfigured && supabase) {
    const rows = client.exchanges.map((item) => ({
      client_id: client.id,
      client_name: client.name.toUpperCase(),
      route: client.route || null,
      driver: client.driver || null,
      product: item.product.toUpperCase(),
      quantity: item.quantity,
      completed_by: completedBy || null,
    }));

    const { error } = await supabase.from('exchange_history').insert(rows);
    if (error) {
      throw new Error(`Erro ao registrar histórico de troca: ${error.message}`);
    }
    return;
  }

  const now = new Date().toISOString();
  const newEntries: ExchangeHistoryRecord[] = client.exchanges.map((item, i) => ({
    id: `hist-${Date.now()}-${i}`,
    clientId: client.id,
    clientName: client.name.toUpperCase(),
    route: client.route,
    driver: client.driver,
    product: item.product.toUpperCase(),
    quantity: item.quantity,
    completedBy,
    completedAt: now,
  }));

  const current = readLocalHistory();
  localStorage.setItem(
    LOCAL_HISTORY_KEY,
    JSON.stringify([...newEntries, ...current].slice(0, 500)),
  );
}

export async function listExchangeHistory(
  limit = 300,
): Promise<ExchangeHistoryRecord[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('exchange_history')
      .select('*')
      .order('completed_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Erro ao carregar histórico de trocas: ${error.message}`);
    }
    return ((data ?? []) as SupabaseExchangeHistoryRow[]).map(mapRow);
  }

  return readLocalHistory().slice(0, limit);
}
