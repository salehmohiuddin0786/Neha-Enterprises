const ExcelJS = require("exceljs");
const { toSafeCsv, neutralizeCsvCell } = require("./pricingCalcService");

const TEMPLATE_HEADERS = [
  "sku",
  "barcode",
  "title",
  "slug",
  "category_slug",
  "subcategory_slug",
  "brand_slug",
  "condition_type",
  "selling_price_rupees",
  "mrp_rupees",
  "purchase_cost_rupees",
  "short_desc",
];

async function generateTemplateXlsxBuffer() {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("ProductsTemplate");
  ws.addRow(TEMPLATE_HEADERS);
  ws.getRow(1).font = { bold: true };
  return wb.xlsx.writeBuffer();
}

function parseCsvBuffer(buffer) {
  const text = buffer.toString("utf8").replace(/^\uFEFF/, "");
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const parseLine = (line) => {
    const out = [];
    let cur = "";
    let inQ = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"' && line[i + 1] === '"' && inQ) { cur += '"'; i += 1; }
      else if (ch === '"') inQ = !inQ;
      else if (ch === "," && !inQ) { out.push(cur.trim()); cur = ""; }
      else cur += ch;
    }
    out.push(cur.trim());
    return out;
  };
  const headers = parseLine(lines[0]).map((h) => h.toLowerCase().trim());
  return lines.slice(1).map((line) => {
    const vals = parseLine(line);
    const row = {};
    headers.forEach((h, idx) => { row[h] = vals[idx] ?? ""; });
    return row;
  });
}

async function parseSpreadsheetBuffer(buffer, filename) {
  const ext = String(filename || "").toLowerCase();
  if (ext.endsWith(".csv")) return parseCsvBuffer(buffer);
  if (ext.endsWith(".xlsx")) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer);
    const ws = wb.worksheets[0];
    if (!ws) return [];
    const headers = [];
    const rows = [];
    ws.eachRow((row, rowNumber) => {
      if (rowNumber === 1) {
        row.eachCell((cell, col) => { headers[col] = String(cell.value || "").trim().toLowerCase(); });
      } else {
        const obj = {};
        headers.forEach((h, col) => {
          if (h) obj[h] = row.getCell(col).value === null || row.getCell(col).value === undefined ? "" : String(row.getCell(col).value).trim();
        });
        rows.push(obj);
      }
    });
    return rows;
  }
  throw new Error("Unsupported file format. Upload .csv or .xlsx.");
}

async function buildExportXlsxBuffer(headers, rows) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Export");
  ws.addRow(headers);
  ws.getRow(1).font = { bold: true };
  for (const r of rows) {
    // Also neutralize formula prefixes in XLSX cells (CWE-1236)
    ws.addRow(headers.map((h) => {
      const s = String(r[h] ?? "");
      return /^[=+\-@\t\r]/.test(s) ? `'${s}` : r[h] ?? "";
    }));
  }
  return wb.xlsx.writeBuffer();
}

module.exports = {
  TEMPLATE_HEADERS,
  generateTemplateXlsxBuffer,
  parseSpreadsheetBuffer,
  buildExportXlsxBuffer,
  toSafeCsv,
  neutralizeCsvCell,
};
