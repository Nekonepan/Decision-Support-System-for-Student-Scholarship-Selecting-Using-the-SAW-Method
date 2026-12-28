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
      error: "Kolom tidak cocok. Pilih file data.csv yang benar.",
    };
  }

  const lines = trimmed.split(/\r?\n/);
  const delimiter = lines[0].includes(";") ? ";" : ",";
  const splitLine = (line) =>
    line.split(delimiter).map((value) => value.replace(/"/g, "").trim());

  const headers = splitLine(lines[0]);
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
      values.map((value, colIndex) => [headers[colIndex], value])
    );
    return { id: index + 1, ...row };
  });

  return { ok: true, headers, data };
}

/**
 * Build CSV content from ranked SAW results.
 *
 * @param {Array<{ id: string | number, skor: number }>} rank
 * @param {number} quota
 * @returns {string}
 */
export function buildResultCSV(rank, quota) {
  const rows = rank.map(
    (item, index) =>
      `${index + 1},${item.id},${item.skor.toFixed(4)},${
        index < quota ? "Diterima" : "Tidak"
      }`
  );
  return `peringkat,no_data,skor,status\n${rows.join("\n")}`;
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
