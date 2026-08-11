import { Transaction, FamilyVault } from '../types';

export function exportTransactionsToCSV(transactions: Transaction[], vaultName: string = 'Family_Hisaab') {
  if (!transactions.length) {
    alert('No transactions available to export.');
    return;
  }

  const headers = ['Date', 'Time', 'Type', 'Category', 'Amount (INR)', 'Recorded By', 'Description / Notes', 'Sync Status'];
  
  const rows = transactions.map((t) => [
    t.date,
    t.time,
    t.type.toUpperCase(),
    t.category.toUpperCase(),
    t.amount,
    `"${t.addedBy || 'Family Member'}"`,
    `"${(t.description + (t.notes ? ' - ' + t.notes : '')).replace(/"/g, '""')}"`,
    t.syncStatus || 'synced'
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const filename = `${vaultName.replace(/\s+/g, '_')}_Transactions_${new Date().toISOString().split('T')[0]}.csv`;
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function printMonthlyAuditSummary(transactions: Transaction[], vault: FamilyVault) {
  const totalExpenses = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalContributions = transactions
    .filter((t) => t.type === 'contribution')
    .reduce((sum, t) => sum + t.amount, 0);

  const netBalance = totalContributions - totalExpenses;

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Pop-up blocked. Please allow pop-ups to generate printable report.');
    return;
  }

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Family Hisaab Monthly Audit - ${vault.name}</title>
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; padding: 24px; color: #1e293b; line-height: 1.5; }
          .header { border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 20px; }
          .title { font-size: 22px; font-weight: bold; color: #0f172a; margin: 0; }
          .subtitle { font-size: 13px; color: #64748b; margin-top: 4px; }
          .grid { display: flex; gap: 16px; margin-bottom: 24px; }
          .card { flex: 1; background: #f8fafc; border: 1px solid #e2e8f0; padding: 12px; rounded: 8px; }
          .card-title { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: bold; }
          .card-value { font-size: 20px; font-weight: bold; margin-top: 4px; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 12px; }
          th { background: #f1f5f9; text-align: left; padding: 8px; border-bottom: 2px solid #cbd5e1; font-weight: bold; }
          td { padding: 8px; border-bottom: 1px solid #e2e8f0; }
          tr:nth-child(even) { background: #f8fafc; }
          .footer { margin-top: 30px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 12px; }
          @media print {
            body { padding: 0; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="no-print" style="margin-bottom: 16px; text-align: right;">
          <button onclick="window.print()" style="background: #0284c7; color: white; border: none; padding: 8px 16px; font-weight: bold; border-radius: 6px; cursor: pointer;">🖨️ Print / Save as PDF</button>
        </div>
        <div class="header">
          <h1 class="title">🏠 ${vault.name} - Family Audit Report</h1>
          <div class="subtitle">Join Code: <strong>${vault.joinCode}</strong> | Manager: <strong>${vault.managerName}</strong> | Generated on: ${new Date().toLocaleDateString()}</div>
        </div>

        <div class="grid">
          <div class="card" style="border-left: 4px solid #10b981;">
            <div class="card-title">Total Funds Received (Brothers)</div>
            <div class="card-value" style="color: #059669;">₹${totalContributions.toLocaleString('en-IN')}</div>
          </div>
          <div class="card" style="border-left: 4px solid #f43f5e;">
            <div class="card-title">Total Living Expenses</div>
            <div class="card-value" style="color: #e11d48;">₹${totalExpenses.toLocaleString('en-IN')}</div>
          </div>
          <div class="card" style="border-left: 4px solid #0284c7;">
            <div class="card-title">Remaining Cash Balance</div>
            <div class="card-value" style="color: #0284c7;">₹${netBalance.toLocaleString('en-IN')}</div>
          </div>
        </div>

        <h3 style="margin-bottom: 8px;">Detailed Ledger Entries (${transactions.length} items)</h3>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Category</th>
              <th>Recorded By</th>
              <th>Description / Notes</th>
              <th style="text-align: right;">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${transactions.map((t) => `
              <tr>
                <td>${t.date} ${t.time}</td>
                <td style="font-weight: bold; color: ${t.type === 'contribution' ? '#059669' : '#e11d48'};">${t.type.toUpperCase()}</td>
                <td>${t.category.toUpperCase()}</td>
                <td>${t.addedBy || 'Member'}</td>
                <td>${t.description} ${t.notes ? `(${t.notes})` : ''}</td>
                <td style="text-align: right; font-weight: bold; color: ${t.type === 'contribution' ? '#059669' : '#e11d48'};">
                  ${t.type === 'contribution' ? '+' : '-'}₹${t.amount.toLocaleString('en-IN')}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="footer">
          Generated automatically by Family Hisaab • Offline-First Joint Family Expense Tracker
        </div>
      </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}
