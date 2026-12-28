/**
 * Parse a CSV string into headers and row objects with 1-based `id`.
 * Supports comma or semicolon delimiters and strips BOM and surrounding quotes.
 *
 * @param {string} text
 * @param {string[]} [requiredColumns=[]]
 * @returns {{ ok: true, headers: string[], data: Array<Record<string, string | number>> } | { ok: false, error: string }}
 */
export function parseCSV(text, requiredColumns = []) {
  const trimmed = text.replace(/^\uFEFF/, "").trim();
  if (!trimmed) {
    return {
      ok: false,
      error: "File CSV kosong atau tidak dapat dibaca.",
    };
  }

  const lines = trimmed.split(/\r?\n/).filter((line) => line.trim() !== "");
  const delimiter = lines[0].includes(";") ? ";" : ",";
  const splitLine = (line) =>
    line.split(delimiter).map((value) => value.replace(/"/g, "").trim());

  const headers = splitLine(lines[0]).filter((header) => header !== "");
  if (!headers.length) {
    return {
      ok: false,
      error: "Header kolom CSV tidak ditemukan.",
    };
  }

  const hasRequiredColumns = requiredColumns.every((col) =>
    headers.includes(col)
  );
  if (!hasRequiredColumns) {
    return {
      ok: false,
      error: "Kolom tidak cocok. Pilih file data.csv yang benar.",
    };
  }

  const data = lines.slice(1).map((line, index) => {
    const values = splitLine(line);
    const row = Object.fromEntries(
      headers.map((header, colIndex) => [header, values[colIndex] ?? ""])
    );
    return { id: index + 1, ...row };
  });

  return { ok: true, headers, data };
}

/**
 * Escape a CSV field only when it contains commas, quotes, or newlines.
 *
 * @param {string | number} value
 * @returns {string}
 */
function escapeCSVField(value) {
  const text = String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * Build CSV content from ranked SAW results.
 *
 * @param {Array<{ id: string | number, skor: number }>} rank
 * @param {number} quota
 * @returns {string}
 */
export function buildResultCSV(rank, quota, criteria = [], identityLabel = "identitas") {
  const headers = ["peringkat", identityLabel, ...criteria.map((criterion) => criterion.label), "skor", "status"];
  const rows = rank.map((item, index) => [
    index + 1, item.id, ...criteria.map((criterion) => item.values[criterion.id]),
    item.skor.toFixed(4), index < quota ? "Diterima" : "Cadangan",
  ]);
  return [headers, ...rows].map((row) => row.map(escapeCSVField).join(",")).join("\n");
}

/**
 * Trigger a browser download for CSV text content.
 *
 * @param {string} content
 * @param {string} [filename="hasil_beasiswa.csv"]
 */
export function downloadCSV(content, filename = "hasil_beasiswa.csv") {
  const blob = new Blob([content], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
