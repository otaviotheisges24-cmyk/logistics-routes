import type { AppUser, Client, DeliveryRoute } from '../types';
import { createClientRecord, listClients, updateClientRecord } from './clientService';
import { createRouteRecord, listRoutes } from './routeService';

const LAST_BACKUP_KEY = 'rotaclientes_last_backup_at';

export interface BackupPayload {
  app: 'RotaClientes';
  version: number;
  exportedAt: string;
  routes: Array<{ name: string }>;
  clients: Client[];
  users: Array<{
    name: string;
    username: string;
    email: string;
    phone: string;
    role: AppUser['role'];
    active: boolean;
    permissions: AppUser['permissions'];
  }>;
}

export interface RestoreSummary {
  routesAdded: number;
  clientsAdded: number;
  clientsUpdated: number;
}

export function getLastBackupDate(): string | null {
  return localStorage.getItem(LAST_BACKUP_KEY);
}

function recordLastBackupDate(): string {
  const iso = new Date().toISOString();
  localStorage.setItem(LAST_BACKUP_KEY, iso);
  return iso;
}

function formatFilenameTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${pad(date.getHours())}h${pad(date.getMinutes())}`;
}

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadBackupJson(
  clients: Client[],
  routes: DeliveryRoute[],
  users: AppUser[],
): string {
  const now = new Date();
  const payload: BackupPayload = {
    app: 'RotaClientes',
    version: 1,
    exportedAt: now.toISOString(),
    routes: routes.map((r) => ({ name: r.name })),
    clients,
    users: users.map((u) => ({
      name: u.name,
      username: u.username,
      email: u.email,
      phone: u.phone,
      role: u.role,
      active: u.active,
      permissions: u.permissions,
    })),
  };

  const filename = `rotaclientes-backup-${formatFilenameTimestamp(now)}.json`;
  triggerDownload(
    JSON.stringify(payload, null, 2),
    filename,
    'application/json;charset=utf-8',
  );
  return recordLastBackupDate();
}

function escapeCsvCell(value: string): string {
  const cleaned = value.replace(/\r?\n/g, ' ').replace(/"/g, '""');
  return `"${cleaned}"`;
}

export function downloadClientsCsv(clients: Client[]): void {
  const now = new Date();
  const header = [
    'CLIENTE',
    'ROTA',
    'MOTORISTA',
    'VENDEDOR',
    'TELEFONE',
    'LOCALIZACAO',
    'TROCAS',
    'OBSERVACAO',
  ].join(';');

  const rows = clients.map((c) => {
    const exchangesStr = (c.exchanges ?? [])
      .map((e) => `${e.quantity}x ${e.product}`)
      .join(' | ');
    return [
      escapeCsvCell(c.name),
      escapeCsvCell(c.route),
      escapeCsvCell(c.driver),
      escapeCsvCell(c.salesperson),
      escapeCsvCell(c.phone),
      escapeCsvCell(c.location),
      escapeCsvCell(exchangesStr),
      escapeCsvCell(c.notes),
    ].join(';');
  });

  // BOM UTF-8 (\uFEFF) garante que o Excel no Windows abra acentos corretamente
  const csvContent = `\uFEFF${[header, ...rows].join('\n')}`;
  const filename = `rotaclientes-planilha-${formatFilenameTimestamp(now)}.csv`;
  triggerDownload(csvContent, filename, 'text/csv;charset=utf-8');
}

export async function restoreBackupJsonFile(
  file: File,
): Promise<RestoreSummary> {
  const text = await file.text();
  let parsed: Partial<BackupPayload>;
  try {
    parsed = JSON.parse(text) as Partial<BackupPayload>;
  } catch {
    throw new Error('Arquivo inválido. Selecione um arquivo .json de backup.');
  }

  if (!Array.isArray(parsed.clients) && !Array.isArray(parsed.routes)) {
    throw new Error(
      'Este arquivo não parece ser um backup válido do RotaClientes.',
    );
  }

  let routesAdded = 0;
  let clientsAdded = 0;
  let clientsUpdated = 0;

  // 1. Restaurar rotas que ainda não existem
  if (Array.isArray(parsed.routes) && parsed.routes.length > 0) {
    const existingRoutes = await listRoutes();
    const existingNames = new Set(
      existingRoutes.map((r) => r.name.trim().toLowerCase()),
    );

    for (const r of parsed.routes) {
      const cleanName = String(r?.name ?? '').trim();
      if (!cleanName || existingNames.has(cleanName.toLowerCase())) continue;
      try {
        await createRouteRecord(cleanName);
        existingNames.add(cleanName.toLowerCase());
        routesAdded += 1;
      } catch {
        // ignora duplicidade concorrente
      }
    }
  }

  // 2. Restaurar clientes (atualiza se já existir pelo ID ou nome, senão cria)
  if (Array.isArray(parsed.clients) && parsed.clients.length > 0) {
    const existingClients = await listClients();
    const byId = new Map(existingClients.map((c) => [c.id, c]));
    const byName = new Map(
      existingClients.map((c) => [c.name.trim().toUpperCase(), c]),
    );

    for (const item of parsed.clients) {
      const cleanName = String(item?.name ?? '').trim().toUpperCase();
      const cleanLocation = String(item?.location ?? '').trim();
      if (!cleanName || !cleanLocation) continue;

      const input = {
        name: cleanName,
        location: cleanLocation,
        latitude: typeof item.latitude === 'number' ? item.latitude : null,
        longitude: typeof item.longitude === 'number' ? item.longitude : null,
        phone: String(item.phone ?? ''),
        notes: String(item.notes ?? ''),
        driver: String(item.driver ?? ''),
        route: String(item.route ?? ''),
        salesperson: String(item.salesperson ?? ''),
        photos: Array.isArray(item.photos) ? item.photos : [],
        exchanges: Array.isArray(item.exchanges) ? item.exchanges : [],
        bonus: String(item.bonus ?? ''),
      };

      const matched =
        (item.id ? byId.get(item.id) : undefined) || byName.get(cleanName);

      if (matched) {
        await updateClientRecord(matched.id, input);
        clientsUpdated += 1;
      } else {
        const created = await createClientRecord(input);
        byId.set(created.id, created);
        byName.set(created.name.trim().toUpperCase(), created);
        clientsAdded += 1;
      }
    }
  }

  return { routesAdded, clientsAdded, clientsUpdated };
}
