import type { Client } from '../types';

export interface ConsolidatedProduct {
  label: string;
  quantity: number;
}

interface GenerateExchangesPdfParams {
  clients: Client[];
  consolidatedProducts: ConsolidatedProduct[];
  routeFilter: string;
  driverFilter: string;
  totalUnits: number;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getDriversSummary(clients: Client[], driverFilter: string): string {
  if (driverFilter.trim()) return driverFilter.trim();
  const uniqueDrivers = Array.from(
    new Set(clients.map((c) => c.driver.trim()).filter(Boolean)),
  );
  if (uniqueDrivers.length === 0) return 'Não definido';
  return uniqueDrivers.join(', ');
}

export function generateExchangesPdf({
  clients,
  consolidatedProducts,
  routeFilter,
  driverFilter,
  totalUnits,
}: GenerateExchangesPdfParams): void {
  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-BR');
  const timeStr = now.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const routeTitle = routeFilter
    ? `Trocas — ${routeFilter}`
    : 'Trocas — Todas as Rotas';
  const driverSummary = getDriversSummary(clients, driverFilter);

  const summaryRowsHtml = consolidatedProducts
    .map(
      (item) => `
      <tr>
        <td class="check-col"><span class="box"></span></td>
        <td class="prod-col">${escapeHtml(item.label)}</td>
        <td class="qty-col"><strong>${item.quantity}x</strong></td>
      </tr>
    `,
    )
    .join('');

  const clientsBlocksHtml = clients
    .map((client, idx) => {
      const clientQty = client.exchanges.reduce((s, e) => s + e.quantity, 0);
      const itemsHtml = client.exchanges
        .map(
          (item) => `
          <tr>
            <td class="check-col"><span class="box"></span></td>
            <td class="prod-col">${escapeHtml(item.product)}</td>
            <td class="qty-col"><strong>${item.quantity}x</strong></td>
          </tr>
        `,
        )
        .join('');

      const metaParts = [
        client.route ? `Rota: ${escapeHtml(client.route)}` : '',
        client.driver ? `Motorista: ${escapeHtml(client.driver)}` : '',
        client.salesperson ? `Vendedor: ${escapeHtml(client.salesperson)}` : '',
      ]
        .filter(Boolean)
        .join(' &bull; ');

      return `
        <div class="client-card">
          <div class="client-header">
            <div>
              <div class="client-name">${idx + 1}. ${escapeHtml(client.name)}</div>
              ${metaParts ? `<div class="client-meta">${metaParts}</div>` : ''}
              <div class="client-address">${escapeHtml(client.location)}</div>
            </div>
            <div class="client-badge">${clientQty} ${clientQty === 1 ? 'un.' : 'uns.'}</div>
          </div>
          <table class="mini-table">
            <thead>
              <tr>
                <th class="check-col">OK</th>
                <th>Produto para Troca / Falta</th>
                <th class="qty-col">Qtd</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>
          ${
            client.notes
              ? `<div class="client-notes"><strong>Obs.:</strong> ${escapeHtml(client.notes)}</div>`
              : ''
          }
        </div>
      `;
    })
    .join('');

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(routeTitle)}</title>
  <style>
    @page {
      size: A4;
      margin: 14mm;
    }
    * {
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 0;
      font-size: 12px;
      line-height: 1.45;
    }
    .doc-header {
      border-bottom: 2px solid #0f172a;
      padding-bottom: 12px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
    }
    .brand {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #ea580c;
      font-weight: 700;
      margin-bottom: 4px;
    }
    h1 {
      margin: 0;
      font-size: 20px;
      color: #0f172a;
      letter-spacing: -0.3px;
    }
    .header-meta {
      margin-top: 6px;
      font-size: 12px;
      color: #334155;
    }
    .header-meta strong {
      color: #0f172a;
    }
    .date-box {
      text-align: right;
      font-size: 11px;
      color: #475569;
      white-space: nowrap;
    }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-bottom: 18px;
    }
    .stat-card {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px 12px;
    }
    .stat-label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      color: #64748b;
      font-weight: 700;
    }
    .stat-value {
      font-size: 18px;
      font-weight: 800;
      color: #0f172a;
      margin-top: 2px;
    }
    .section-title {
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      color: #0f172a;
      background: #fff7ed;
      border-left: 4px solid #ea580c;
      padding: 6px 10px;
      margin: 18px 0 10px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th {
      text-align: left;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #475569;
      background: #f1f5f9;
      padding: 7px 8px;
      border: 1px solid #cbd5e1;
    }
    td {
      padding: 7px 8px;
      border: 1px solid #e2e8f0;
      vertical-align: middle;
    }
    .check-col {
      width: 34px;
      text-align: center;
    }
    .qty-col {
      width: 72px;
      text-align: center;
      color: #c2410c;
      font-size: 13px;
    }
    .box {
      display: inline-block;
      width: 13px;
      height: 13px;
      border: 1.5px solid #64748b;
      border-radius: 3px;
    }
    .client-card {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 12px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .client-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
      margin-bottom: 8px;
    }
    .client-name {
      font-size: 13px;
      font-weight: 800;
      color: #0f172a;
    }
    .client-meta {
      font-size: 11px;
      color: #334155;
      margin-top: 2px;
      font-weight: 600;
    }
    .client-address {
      font-size: 11px;
      color: #64748b;
      margin-top: 1px;
    }
    .client-badge {
      background: #ffedd5;
      color: #9a3412;
      font-weight: 800;
      font-size: 11px;
      padding: 3px 8px;
      border-radius: 999px;
      white-space: nowrap;
    }
    .mini-table th {
      padding: 5px 8px;
    }
    .mini-table td {
      padding: 5px 8px;
    }
    .client-notes {
      margin-top: 7px;
      font-size: 11px;
      color: #78350f;
      background: #fffbeb;
      border: 1px solid #fde68a;
      border-radius: 6px;
      padding: 5px 8px;
    }
    .signatures {
      margin-top: 28px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 28px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .sig-line {
      border-top: 1px solid #475569;
      padding-top: 5px;
      text-align: center;
      font-size: 11px;
      color: #475569;
    }
    .footer {
      margin-top: 18px;
      text-align: center;
      font-size: 10px;
      color: #94a3b8;
    }
  </style>
</head>
<body>
  <div class="doc-header">
    <div>
      <div class="brand">RotaClientes &bull; Relatório de Carregamento</div>
      <h1>${escapeHtml(routeTitle)}</h1>
      <div class="header-meta">
        <strong>Motorista:</strong> ${escapeHtml(driverSummary)}
      </div>
    </div>
    <div class="date-box">
      <div><strong>Emitido em:</strong> ${dateStr}</div>
      <div>às ${timeStr}</div>
    </div>
  </div>

  <div class="stats-grid">
    <div class="stat-card">
      <div class="stat-label">Clientes com Troca</div>
      <div class="stat-value">${clients.length}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Produtos Diferentes</div>
      <div class="stat-value">${consolidatedProducts.length}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Total de Unidades</div>
      <div class="stat-value">${totalUnits}</div>
    </div>
  </div>

  <div class="section-title">1. Resumo para Carregamento (Total por Produto)</div>
  <table>
    <thead>
      <tr>
        <th class="check-col">OK</th>
        <th>Produto</th>
        <th class="qty-col">Qtd Total</th>
      </tr>
    </thead>
    <tbody>
      ${summaryRowsHtml}
    </tbody>
  </table>

  <div class="section-title">2. Detalhamento por Cliente</div>
  ${clientsBlocksHtml}

  <div class="signatures">
    <div class="sig-line">Conferente / Expedição</div>
    <div class="sig-line">Motorista (${escapeHtml(driverSummary)})</div>
  </div>

  <div class="footer">
    Documento gerado automaticamente pelo sistema RotaClientes em ${dateStr} às ${timeStr}
  </div>
</body>
</html>`;

  // Usa iframe oculto para abrir o diálogo de Salvar como PDF sem ser bloqueado por bloqueador de pop-up
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const previousTitle = document.title;
  document.title = routeTitle;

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
