import type {
  AppUser,
  Client,
  ExchangeHistoryRecord,
  LoginLog,
} from '../types';
import { getRoleLabel } from '../services/userService';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.toLocaleDateString('pt-BR')} ${d.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

function printHtmlAsPdf(html: string, docTitle: string): void {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const previousTitle = document.title;
  document.title = docTitle;

  const cleanup = () => {
    document.title = previousTitle;
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  };

  iframe.onload = () => {
    const win = iframe.contentWindow;
    if (!win) {
      cleanup();
      return;
    }
    win.focus();
    win.print();
    window.setTimeout(cleanup, 1500);
  };

  iframe.srcdoc = html;
}

const BASE_PDF_CSS = `
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
    color: #0f172a;
    margin: 0;
    padding: 0;
    font-size: 11px;
    line-height: 1.45;
  }
  .doc-header {
    border-bottom: 2px solid #0f172a;
    padding-bottom: 10px;
    margin-bottom: 14px;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
  }
  .brand {
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: #2563eb;
    font-weight: 700;
    margin-bottom: 4px;
  }
  h1 { margin: 0; font-size: 18px; color: #0f172a; }
  .subtitle { margin-top: 4px; font-size: 11px; color: #475569; }
  .date-box { text-align: right; font-size: 10px; color: #475569; white-space: nowrap; }
  .stats-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    margin-bottom: 16px;
  }
  .stat-card {
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 10px 12px;
  }
  .stat-label { font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; font-weight: 700; }
  .stat-value { font-size: 17px; font-weight: 800; color: #0f172a; margin-top: 2px; }
  .stat-value.ok { color: #059669; }
  .stat-value.warn { color: #d97706; }
  .stat-value.err { color: #dc2626; }
  .section-title {
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: #0f172a;
    background: #f1f5f9;
    border-left: 4px solid #2563eb;
    padding: 6px 10px;
    margin: 16px 0 8px;
  }
  .section-title.warn { background: #fff7ed; border-left-color: #ea580c; }
  .section-title.ok { background: #ecfdf5; border-left-color: #059669; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
  th {
    text-align: left;
    font-size: 9px;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    color: #475569;
    background: #f8fafc;
    padding: 6px 8px;
    border: 1px solid #cbd5e1;
  }
  td {
    padding: 6px 8px;
    border: 1px solid #e2e8f0;
    vertical-align: top;
  }
  .center { text-align: center; }
  .badge-ok { display: inline-block; padding: 2px 6px; border-radius: 999px; background: #dcfce7; color: #166534; font-weight: 700; font-size: 9px; }
  .badge-err { display: inline-block; padding: 2px 6px; border-radius: 999px; background: #fee2e2; color: #991b1b; font-weight: 700; font-size: 9px; }
  .empty { color: #64748b; font-style: italic; padding: 10px; text-align: center; border: 1px dashed #cbd5e1; border-radius: 8px; }
  .footer { margin-top: 20px; text-align: center; font-size: 9px; color: #94a3b8; }
`;

export interface ExchangesReportPdfParams {
  pendingClients: Client[];
  completedHistory: ExchangeHistoryRecord[];
  routeFilter: string;
  dateFrom: string;
  dateTo: string;
  mode: 'both' | 'pending' | 'completed';
}

export function generateExchangesReportPdf({
  pendingClients,
  completedHistory,
  routeFilter,
  dateFrom,
  dateTo,
  mode,
}: ExchangesReportPdfParams): void {
  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-BR');
  const timeStr = now.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const pendingRows = pendingClients.flatMap((c) =>
    c.exchanges.map((e) => ({
      clientName: c.name.toUpperCase(),
      route: c.route || '-',
      driver: c.driver || '-',
      product: e.product.toUpperCase(),
      quantity: e.quantity,
    })),
  );

  const pendingUnits = pendingRows.reduce((s, r) => s + r.quantity, 0);
  const completedUnits = completedHistory.reduce((s, r) => s + r.quantity, 0);

  const periodLabel =
    dateFrom || dateTo
      ? `Período: ${dateFrom ? dateFrom.split('-').reverse().join('/') : 'início'} até ${dateTo ? dateTo.split('-').reverse().join('/') : 'hoje'}`
      : 'Período: Todos os registros';

  const subtitle = `${routeFilter ? `Rota: ${routeFilter}` : 'Todas as rotas'} • ${periodLabel}`;

  const pendingSection =
    mode === 'both' || mode === 'pending'
      ? `
    <div class="section-title warn">O que falta trocar (Pendentes)</div>
    ${
      pendingRows.length === 0
        ? '<div class="empty">Nenhuma troca pendente neste filtro.</div>'
        : `<table>
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Rota</th>
                <th>Motorista</th>
                <th>Produto</th>
                <th class="center">Qtd</th>
              </tr>
            </thead>
            <tbody>
              ${pendingRows
                .map(
                  (r) => `
                <tr>
                  <td><strong>${escapeHtml(r.clientName)}</strong></td>
                  <td>${escapeHtml(r.route)}</td>
                  <td>${escapeHtml(r.driver)}</td>
                  <td>${escapeHtml(r.product)}</td>
                  <td class="center"><strong>${r.quantity}x</strong></td>
                </tr>`,
                )
                .join('')}
            </tbody>
          </table>`
    }`
      : '';

  const completedSection =
    mode === 'both' || mode === 'completed'
      ? `
    <div class="section-title ok">O que já foi trocado (Concluídas)</div>
    ${
      completedHistory.length === 0
        ? '<div class="empty">Nenhuma troca concluída registrada neste período.</div>'
        : `<table>
            <thead>
              <tr>
                <th>Data / Hora</th>
                <th>Cliente</th>
                <th>Rota</th>
                <th>Produto</th>
                <th class="center">Qtd</th>
                <th>Concluído por</th>
              </tr>
            </thead>
            <tbody>
              ${completedHistory
                .map(
                  (h) => `
                <tr>
                  <td>${escapeHtml(formatDateTime(h.completedAt))}</td>
                  <td><strong>${escapeHtml(h.clientName)}</strong></td>
                  <td>${escapeHtml(h.route || '-')}</td>
                  <td>${escapeHtml(h.product)}</td>
                  <td class="center"><strong>${h.quantity}x</strong></td>
                  <td>${escapeHtml(h.completedBy || '-')}</td>
                </tr>`,
                )
                .join('')}
            </tbody>
          </table>`
    }`
      : '';

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Relatório de Trocas — RotaClientes</title>
  <style>${BASE_PDF_CSS}</style>
</head>
<body>
  <div class="doc-header">
    <div>
      <div class="brand">RotaClientes • Relatório Administrativo</div>
      <h1>Relatório de Trocas (Realizadas e Pendentes)</h1>
      <div class="subtitle">${escapeHtml(subtitle)}</div>
    </div>
    <div class="date-box">
      <div><strong>Emitido em:</strong> ${dateStr}</div>
      <div>às ${timeStr}</div>
    </div>
  </div>

  <div class="stats-grid">
    <div class="stat-card">
      <div class="stat-label">Falta Trocar (Unidades)</div>
      <div class="stat-value warn">${pendingUnits}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Já Trocadas (Unidades)</div>
      <div class="stat-value ok">${completedUnits}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Clientes c/ Pendência</div>
      <div class="stat-value">${pendingClients.length}</div>
    </div>
  </div>

  ${pendingSection}
  ${completedSection}

  <div class="footer">
    Documento gerado pelo Painel Administrador RotaClientes em ${dateStr} às ${timeStr}
  </div>
</body>
</html>`;

  printHtmlAsPdf(html, 'Relatorio-Trocas-RotaClientes');
}

export interface AccessReportPdfParams {
  logs: LoginLog[];
  dateFrom: string;
  dateTo: string;
  statusFilter: 'all' | 'success' | 'fail';
}

export function generateAccessReportPdf({
  logs,
  dateFrom,
  dateTo,
  statusFilter,
}: AccessReportPdfParams): void {
  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-BR');
  const timeStr = now.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const successCount = logs.filter((l) => l.success).length;
  const failCount = logs.length - successCount;

  const statusText =
    statusFilter === 'success'
      ? 'Somente logins com sucesso'
      : statusFilter === 'fail'
        ? 'Somente tentativas com falha'
        : 'Todos os acessos (Sucesso e Falha)';

  const periodLabel =
    dateFrom || dateTo
      ? `Período: ${dateFrom ? dateFrom.split('-').reverse().join('/') : 'início'} até ${dateTo ? dateTo.split('-').reverse().join('/') : 'hoje'}`
      : 'Período: Todos os registros';

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Relatório de Acessos — RotaClientes</title>
  <style>${BASE_PDF_CSS}</style>
</head>
<body>
  <div class="doc-header">
    <div>
      <div class="brand">RotaClientes • Auditoria de Segurança (LGPD)</div>
      <h1>Relatório de Acessos ao Sistema</h1>
      <div class="subtitle">${escapeHtml(statusText)} • ${escapeHtml(periodLabel)}</div>
    </div>
    <div class="date-box">
      <div><strong>Emitido em:</strong> ${dateStr}</div>
      <div>às ${timeStr}</div>
    </div>
  </div>

  <div class="stats-grid">
    <div class="stat-card">
      <div class="stat-label">Total de Registros</div>
      <div class="stat-value">${logs.length}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Logins com Sucesso</div>
      <div class="stat-value ok">${successCount}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Tentativas com Falha</div>
      <div class="stat-value err">${failCount}</div>
    </div>
  </div>

  <div class="section-title">Histórico Detalhado de Acessos</div>
  ${
    logs.length === 0
      ? '<div class="empty">Nenhum acesso registrado neste filtro.</div>'
      : `<table>
          <thead>
            <tr>
              <th>Data / Hora</th>
              <th>Usuário</th>
              <th>Endereço IP</th>
              <th class="center">Status</th>
              <th>Observação / Motivo</th>
            </tr>
          </thead>
          <tbody>
            ${logs
              .map(
                (l) => `
              <tr>
                <td>${escapeHtml(formatDateTime(l.loggedAt))}</td>
                <td><strong>${escapeHtml(l.userName || l.username)}</strong> (@${escapeHtml(l.username)})</td>
                <td style="font-family: monospace;">${escapeHtml(l.ipAddress)}</td>
                <td class="center">
                  <span class="${l.success ? 'badge-ok' : 'badge-err'}">
                    ${l.success ? 'SUCESSO' : 'FALHA'}
                  </span>
                </td>
                <td>${escapeHtml(l.success ? 'Acesso autorizado' : l.failureReason || 'Credenciais inválidas')}</td>
              </tr>`,
              )
              .join('')}
          </tbody>
        </table>`
  }

  <div class="footer">
    Relatório de Auditoria LGPD gerado automaticamente pelo RotaClientes em ${dateStr} às ${timeStr}
  </div>
</body>
</html>`;

  printHtmlAsPdf(html, 'Relatorio-Acessos-RotaClientes');
}

export interface UsersReportPdfParams {
  users: AppUser[];
  roleFilter: 'all' | 'admin' | 'driver' | 'salesperson';
  statusFilter: 'all' | 'active' | 'inactive';
}

function formatPermissionsText(user: AppUser): string {
  if (user.role === 'admin') return 'Acesso total (Admin)';
  const perms: string[] = [];
  if (user.permissions.canAccessRoutes) perms.push('Rotas');
  if (user.permissions.canAccessDrivers) perms.push('Motoristas');
  return perms.length > 0 ? perms.join(', ') : 'Somente clientes';
}

export function generateUsersReportPdf({
  users,
  roleFilter,
  statusFilter,
}: UsersReportPdfParams): void {
  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-BR');
  const timeStr = now.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const activeCount = users.filter((u) => u.active).length;
  const inactiveCount = users.length - activeCount;

  const roleText =
    roleFilter === 'all' ? 'Todos os perfis' : `Perfil: ${getRoleLabel(roleFilter)}`;
  const statusText =
    statusFilter === 'active'
      ? 'Somente Ativos'
      : statusFilter === 'inactive'
        ? 'Somente Inativos'
        : 'Ativos e Inativos';

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Relatório de Usuários — RotaClientes</title>
  <style>${BASE_PDF_CSS}</style>
</head>
<body>
  <div class="doc-header">
    <div>
      <div class="brand">RotaClientes • Relatório Administrativo</div>
      <h1>Relatório de Usuários e Permissões</h1>
      <div class="subtitle">${escapeHtml(roleText)} • ${escapeHtml(statusText)}</div>
    </div>
    <div class="date-box">
      <div><strong>Emitido em:</strong> ${dateStr}</div>
      <div>às ${timeStr}</div>
    </div>
  </div>

  <div class="stats-grid">
    <div class="stat-card">
      <div class="stat-label">Total de Usuários</div>
      <div class="stat-value">${users.length}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Usuários Ativos</div>
      <div class="stat-value ok">${activeCount}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Usuários Inativos</div>
      <div class="stat-value err">${inactiveCount}</div>
    </div>
  </div>

  <div class="section-title">Lista Completa de Usuários</div>
  ${
    users.length === 0
      ? '<div class="empty">Nenhum usuário encontrado neste filtro.</div>'
      : `<table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Login</th>
              <th>Perfil</th>
              <th class="center">Status</th>
              <th>Permissões de Acesso</th>
              <th>Contato</th>
              <th>Data Cadastro</th>
            </tr>
          </thead>
          <tbody>
            ${users
              .map(
                (u) => `
              <tr>
                <td><strong>${escapeHtml(u.name)}</strong></td>
                <td style="font-family: monospace;">@${escapeHtml(u.username)}</td>
                <td>${escapeHtml(getRoleLabel(u.role))}</td>
                <td class="center">
                  <span class="${u.active ? 'badge-ok' : 'badge-err'}">
                    ${u.active ? 'ATIVO' : 'INATIVO'}
                  </span>
                </td>
                <td>${escapeHtml(formatPermissionsText(u))}</td>
                <td>${escapeHtml([u.email, u.phone].filter(Boolean).join(' • ') || '-')}</td>
                <td>${escapeHtml(formatDateTime(u.createdAt))}</td>
              </tr>`,
              )
              .join('')}
          </tbody>
        </table>`
  }

  <div class="footer">
    Documento gerado pelo Painel Administrador RotaClientes em ${dateStr} às ${timeStr}
  </div>
</body>
</html>`;

  printHtmlAsPdf(html, 'Relatorio-Usuarios-RotaClientes');
}

export interface DriversReportPdfParams {
  drivers: AppUser[];
  clients: Client[];
  statusFilter: 'all' | 'active' | 'inactive';
}

export function generateDriversReportPdf({
  drivers,
  clients,
  statusFilter,
}: DriversReportPdfParams): void {
  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-BR');
  const timeStr = now.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const rows = drivers.map((driver) => {
    const driverClients = clients.filter((c) => c.driver === driver.name);
    const routesList = Array.from(
      new Set(driverClients.map((c) => c.route).filter(Boolean)),
    );
    const pendingUnits = driverClients.reduce(
      (sum, c) =>
        sum + (c.exchanges ?? []).reduce((acc, e) => acc + e.quantity, 0),
      0,
    );
    return {
      driver,
      clientsCount: driverClients.length,
      routesText: routesList.join(', ') || '-',
      pendingUnits,
    };
  });

  const totalClients = rows.reduce((s, r) => s + r.clientsCount, 0);
  const totalPending = rows.reduce((s, r) => s + r.pendingUnits, 0);

  const statusText =
    statusFilter === 'active'
      ? 'Somente Ativos'
      : statusFilter === 'inactive'
        ? 'Somente Inativos'
        : 'Ativos e Inativos';

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Relatório de Motoristas — RotaClientes</title>
  <style>${BASE_PDF_CSS}</style>
</head>
<body>
  <div class="doc-header">
    <div>
      <div class="brand">RotaClientes • Relatório Administrativo</div>
      <h1>Relatório de Motoristas</h1>
      <div class="subtitle">${escapeHtml(statusText)}</div>
    </div>
    <div class="date-box">
      <div><strong>Emitido em:</strong> ${dateStr}</div>
      <div>às ${timeStr}</div>
    </div>
  </div>

  <div class="stats-grid">
    <div class="stat-card">
      <div class="stat-label">Total de Motoristas</div>
      <div class="stat-value">${drivers.length}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Clientes Vinculados</div>
      <div class="stat-value ok">${totalClients}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Trocas Pendentes (un.)</div>
      <div class="stat-value warn">${totalPending}</div>
    </div>
  </div>

  <div class="section-title">Detalhamento por Motorista</div>
  ${
    rows.length === 0
      ? '<div class="empty">Nenhum motorista encontrado neste filtro.</div>'
      : `<table>
          <thead>
            <tr>
              <th>Motorista</th>
              <th>Login</th>
              <th class="center">Status</th>
              <th>Permissões</th>
              <th>Rotas Atendidas</th>
              <th class="center">Clientes</th>
              <th class="center">Trocas Pend.</th>
              <th>Data Cadastro</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                ({ driver, clientsCount, routesText, pendingUnits }) => `
              <tr>
                <td><strong>${escapeHtml(driver.name)}</strong></td>
                <td style="font-family: monospace;">@${escapeHtml(driver.username)}</td>
                <td class="center">
                  <span class="${driver.active ? 'badge-ok' : 'badge-err'}">
                    ${driver.active ? 'ATIVO' : 'INATIVO'}
                  </span>
                </td>
                <td>${escapeHtml(formatPermissionsText(driver))}</td>
                <td>${escapeHtml(routesText)}</td>
                <td class="center"><strong>${clientsCount}</strong></td>
                <td class="center"><strong>${pendingUnits}</strong></td>
                <td>${escapeHtml(formatDateTime(driver.createdAt))}</td>
              </tr>`,
              )
              .join('')}
          </tbody>
        </table>`
  }

  <div class="footer">
    Documento gerado pelo Painel Administrador RotaClientes em ${dateStr} às ${timeStr}
  </div>
</body>
</html>`;

  printHtmlAsPdf(html, 'Relatorio-Motoristas-RotaClientes');
}
