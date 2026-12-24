import { exportToCSV } from "./export";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function exportableColumns(columns) {
  return (columns ?? []).filter(
    (column) => column.type !== "none" && column.label && column.key !== "select",
  );
}

function cellText(column, row) {
  const raw = column.getValue ? column.getValue(row) : row?.[column.key];
  if (raw === null || raw === undefined) return "";
  return String(raw);
}

export function mapRowsForExport(rows, columns) {
  const cols = exportableColumns(columns);
  const data = (rows ?? []).map((row) => {
    const record = {};
    for (const column of cols) {
      record[column.key] = cellText(column, row);
    }
    return record;
  });
  const csvColumns = cols.map((column) => ({ label: column.label, key: column.key }));
  return { data, csvColumns };
}

/**
 * When checkboxes are selected, export only those rows (still respecting current filters).
 * Otherwise export the full filtered list.
 */
export function resolveRowsForExport(rows, selectedIds, getRowId = (row) => row.id) {
  if (selectedIds && selectedIds.size > 0) {
    return (rows ?? []).filter((row) => selectedIds.has(getRowId(row)));
  }
  return rows ?? [];
}

export function exportRecordsToExcel({ rows, columns, filename, onEmpty }) {
  const { data, csvColumns } = mapRowsForExport(rows, columns);
  if (!data.length) {
    onEmpty?.();
    return false;
  }
  exportToCSV(data, filename.replace(/\s+/g, "_"), csvColumns);
  return true;
}

export function exportRecordsToPdf({ rows, columns, title, onEmpty }) {
  const cols = exportableColumns(columns);
  if (!rows?.length || !cols.length) {
    onEmpty?.();
    return false;
  }

  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    onEmpty?.("Allow pop-ups for this site to open the print preview.");
    return false;
  }

  const header = cols.map((column) => `<th>${escapeHtml(column.label)}</th>`).join("");
  const body = rows
    .map((row) => {
      const cells = cols
        .map((column) => `<td>${escapeHtml(cellText(column, row))}</td>`)
        .join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>${escapeHtml(title)}</title>
      <style>
        body { font-family: Inter, system-ui, sans-serif; padding: 20px; }
        h1 { font-size: 20px; margin-bottom: 8px; }
        p.meta { font-size: 12px; color: #64748b; margin-bottom: 16px; }
        table { width: 100%; border-collapse: collapse; font-size: 11px; }
        th, td { border: 1px solid #e2e8f0; padding: 6px 10px; text-align: left; vertical-align: top; }
        th { background: #f8fafc; font-weight: 600; text-transform: uppercase; font-size: 9px; letter-spacing: 0.4px; }
        @media print { button { display: none; } }
      </style>
    </head>
    <body>
      <h1>${escapeHtml(title)}</h1>
      <p class="meta">${rows.length} record(s) · ${new Date().toLocaleString()}</p>
      <table>
        <thead><tr>${header}</tr></thead>
        <tbody>${body}</tbody>
      </table>
      <script>window.onload = function() { window.print(); }</script>
    </body>
    </html>
  `);
  printWindow.document.close();
  return true;
}