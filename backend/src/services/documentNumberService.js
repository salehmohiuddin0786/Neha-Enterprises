const { newId } = require("../utils/crypto");

const DEFAULT_PREFIXES = {
  PO: "PO-",
  GRN: "GRN-",
  PR: "PR-",
  TRF: "TRF-",
  ADJ: "ADJ-",
  CNT: "CNT-",
  RSV: "RSV-",
};

/**
 * Concurrency-safe document numbering using SELECT ... FOR UPDATE inside a transaction.
 */
async function nextDocumentNumber(docType, transaction) {
  const key = String(docType).toUpperCase();
  const sequelize = transaction.sequelize;
  const prefix = DEFAULT_PREFIXES[key] || `${key}-`;

  const [rows] = await sequelize.query(
    "SELECT id, prefix, next_number, pad_length FROM document_sequences WHERE doc_type = ? FOR UPDATE",
    { replacements: [key], transaction }
  );

  if (rows.length === 0) {
    const id = newId();
    await sequelize.query(
      "INSERT INTO document_sequences (id, doc_type, prefix, next_number, pad_length, status, created_at, updated_at) VALUES (?, ?, ?, 2, 6, 'active', NOW(3), NOW(3))",
      { replacements: [id, key, prefix], transaction }
    );
    return `${prefix}${String(1).padStart(6, "0")}`;
  }

  const row = rows[0];
  const current = BigInt(row.next_number);
  const nextVal = current + 1n;
  await sequelize.query(
    "UPDATE document_sequences SET next_number = ?, updated_at = NOW(3) WHERE id = ?",
    { replacements: [nextVal.toString(), row.id], transaction }
  );
  return `${row.prefix}${String(current).padStart(Number(row.pad_length) || 6, "0")}`;
}

module.exports = { nextDocumentNumber };
