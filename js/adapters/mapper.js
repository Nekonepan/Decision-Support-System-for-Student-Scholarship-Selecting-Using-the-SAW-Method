/**
 * Pure column mapping and dynamic filter adapter for arbitrary CSV datasets.
 */

const SAMPLE_SIZE = 10;
const MAX_AUTO_CRITERIA = 4;

const INDONESIAN_FILTER_FIELDS = [
  { label: "Program studi", aliases: ["program studi", "prodi", "jurusan"] },
  { label: "Semester", aliases: ["semester", "semester aktif"] },
  { label: "Status mahasiswa", aliases: ["status mahasiswa", "status kuliah", "status"] },
  { label: "IPK", aliases: ["ipk", "indeks prestasi kumulatif"] },
  { label: "Penghasilan orang tua", aliases: ["penghasilan orang tua", "pendapatan orang tua", "penghasilan ortu"] },
  { label: "Jumlah tanggungan", aliases: ["jumlah tanggungan", "tanggungan keluarga", "jumlah saudara tanggungan"] },
  { label: "Status KIP/KKS/bantuan", aliases: ["kip", "kip kuliah", "kks", "penerima bantuan", "status bantuan"] },
];

const INDONESIAN_CRITERIA = [
  { label: "IPK", aliases: ["ipk", "gpa", "grade point average"] },
  { label: "Rata-rata nilai akademik", aliases: ["rata-rata nilai", "nilai akademik", "academic grade", "curricular units 1st sem (grade)", "curricular units 2nd sem (grade)"] },
  { label: "Jumlah SKS lulus", aliases: ["sks lulus", "jumlah sks lulus", "curricular units 1st sem (approved)", "curricular units 2nd sem (approved)"] },
  { label: "Nilai seleksi masuk", aliases: ["nilai seleksi masuk", "nilai masuk", "admission grade"] },
  { label: "Penghasilan orang tua", aliases: ["penghasilan orang tua", "pendapatan orang tua", "penghasilan ortu"] },
  { label: "Jumlah tanggungan keluarga", aliases: ["jumlah tanggungan", "tanggungan keluarga", "jumlah saudara tanggungan"] },
  { label: "Nilai prestasi", aliases: ["nilai prestasi", "skor prestasi", "achievement score"] },
];

/** Return Indonesian scholarship filter suggestions only when matching CSV columns exist. */
export function getIndonesianFilterSuggestions(headers) {
  const normalized = headers.map(header => ({ header, key: header.trim().toLocaleLowerCase("id-ID") }));
  return INDONESIAN_FILTER_FIELDS.flatMap(field => {
    const match = normalized.find(item => field.aliases.includes(item.key));
    return match ? [{ label: field.label, column: match.header }] : [];
  });
}

/**
 * Parse a raw cell value into a finite number, supporting comma decimals (e.g. "3,75").
 *
 * @param {unknown} raw
 * @returns {number} Returns NaN if empty or non-numeric.
 */
export function parseNumericValue(raw) {
  if (raw === null || raw === undefined) return NaN;
  const text = String(raw).trim();
  if (!text) return NaN;

  const direct = Number(text);
  if (Number.isFinite(direct)) return direct;

  if (/^-?\d+,\d+$/.test(text)) {
    const normalized = Number(text.replace(",", "."));
    if (Number.isFinite(normalized)) return normalized;
  }

  return NaN;
}

/**
 * Detect CSV columns whose non-empty sampled values are numeric.
 *
 * @param {string[]} headers
 * @param {Array<Record<string, string | number>>} rows
 * @param {number} [sampleSize=10]
 * @returns {string[]}
 */
export function detectNumericColumns(headers, rows, sampleSize = SAMPLE_SIZE) {
  const sample = rows.slice(0, sampleSize);
  if (!sample.length) return [];

  return headers.filter((header) => {
    const nonEmptyValues = sample
      .map((row) => String(row[header] ?? "").trim())
      .filter((val) => val !== "");

    return (
      nonEmptyValues.length > 0 &&
      nonEmptyValues.every((val) => Number.isFinite(parseNumericValue(val)))
    );
  });
}

/**
 * Distribute integer percentage weights summing to 100 across `count` criteria.
 *
 * @param {number} count
 * @returns {number[]}
 */
export function buildBalancedWeights(count) {
  if (count <= 0) return [];
  const base = Math.floor(100 / count);
  const remainder = 100 - base * count;
  return Array.from({ length: count }, (_, idx) =>
    idx === 0 ? base + remainder : base
  );
}

/**
 * Build a default custom mapping configuration from detected CSV headers and rows.
 *
 * @param {string[]} headers
 * @param {Array<Record<string, string | number>>} rows
 * @returns {{
 *   identityColumn: string,
 *   criteria: Array<{ id: string, column: string, label: string, type: "benefit" | "cost", weight: number, display: string }>,
 *   filters: Array<{ id: string, column: string, operator: "eq" | "neq" | "gte" | "lte", value: string }>
 * }}
 */
export function createDefaultCustomConfig(headers, rows) {
  const identityCandidate = headers.find((header) =>
    /^(no|nomor|nama|name|nim|npm|nis|id|kode)$/i.test(header.trim())
  );

  return {
    identityColumn: identityCandidate || "",
    criteria: [],
    filters: [],
  };
}

export function getNumericCriterionColumns(headers, rows) {
  const identity = headers.find(header => /^(no|nomor|nama|name|nim|npm|nis|id|kode)$/i.test(header.trim()));
  return detectNumericColumns(headers, rows).filter(header => header !== identity);
}

export function getCriterionColumns(headers, rows) {
  const identity = headers.find(header => /^(no|nomor|nama|name|nim|npm|nis|id|kode)$/i.test(header.trim()));
  return headers.filter(header => header !== identity && rows.some(row => String(row[header] ?? "").trim() !== ""));
}

export function getCriterionDefaults(column, rows = []) {
  const key = column.trim().toLocaleLowerCase("id-ID");
  const known = INDONESIAN_CRITERIA.find(item => item.aliases.includes(key));
  const label = known?.label || column.replace(/[_-]+/g, " ").replace(/\b\w/g, char => char.toLocaleUpperCase("id-ID"));
  const type = /pendapatan|penghasilan|biaya|cost/i.test(`${column} ${label}`) ? "cost" : "benefit";
  const numeric = detectNumericColumns([column], rows).includes(column);
  const categories = numeric ? [] : [...new Set(rows.map(row => String(row[column] ?? "").trim()).filter(Boolean))];
  const housingScores = { "milik sendiri": "1", mengontrak: "2", menumpang: "3" };
  const isHousingStatus = /status.*kepemilikan.*rumah|kepemilikan.*rumah/i.test(column.replace(/[_-]+/g, " "));
  const valueMap = Object.fromEntries(categories.map(value => [
    value,
    isHousingStatus ? housingScores[value.toLocaleLowerCase("id-ID")] ?? "" : "",
  ]));
  return { label, type, valueMap };
}

/**
 * Apply dynamic filter rules sequentially to raw CSV rows.
 * Incomplete rules (missing column or empty value) are ignored.
 *
 * @param {Array<Record<string, string | number>>} rows
 * @param {Array<{ column: string, operator: "eq" | "neq" | "gte" | "lte", value: string }>} filters
 * @returns {Array<Record<string, string | number>>}
 */
export function applyDynamicFilters(rows, filters = []) {
  const activeFilters = filters.filter(
    (filter) => filter.column && String(filter.value ?? "").trim() !== ""
  );
  if (!activeFilters.length) return rows;

  return rows.filter((row) =>
    activeFilters.every((filter) => {
      const cellText = String(row[filter.column] ?? "").trim();
      const targetText = String(filter.value).trim();

      switch (filter.operator) {
        case "eq":
          return cellText === targetText;
        case "neq":
          return cellText !== targetText;
        case "gte": {
          const cellNum = parseNumericValue(cellText);
          const targetNum = parseNumericValue(targetText);
          return (
            Number.isFinite(cellNum) &&
            Number.isFinite(targetNum) &&
            cellNum >= targetNum
          );
        }
        case "lte": {
          const cellNum = parseNumericValue(cellText);
          const targetNum = parseNumericValue(targetText);
          return (
            Number.isFinite(cellNum) &&
            Number.isFinite(targetNum) &&
            cellNum <= targetNum
          );
        }
        default:
          return true;
      }
    })
  );
}

/**
 * Filter raw rows and extract generic SAW candidate objects using custom column mapping.
 *
 * @param {Array<Record<string, string | number>>} rows
 * @param {{
 *   identityColumn?: string,
 *   criteria: Array<{ id: string, column: string }>,
 *   filters?: Array<{ column: string, operator: "eq" | "neq" | "gte" | "lte", value: string }>
 * }} customConfig
 * @returns {Array<{ id: string | number, values: Record<string, number> }>}
 */
export function adaptCustomCandidates(rows, customConfig) {
  const filteredRows = applyDynamicFilters(rows, customConfig.filters);
  const { identityColumn, criteria, tieBreakerColumn } = customConfig;
  const issues = [];

  const candidates = [];
  filteredRows.forEach((row) => {
    const rawIdentity = identityColumn
      ? String(row[identityColumn] ?? "").trim()
      : "";
    const values = Object.fromEntries(criteria.map((criterion) => {
        const raw = row[criterion.column];
        const direct = parseNumericValue(raw);
        const parsed = Number.isFinite(direct) ? direct : parseNumericValue(criterion.valueMap?.[String(raw ?? "").trim()]);
        if (!Number.isFinite(parsed)) issues.push(`Baris ${row.id}: nilai “${criterion.column}” kosong atau bukan angka.`);
        else if (criterion.type === "cost" && parsed < 0) issues.push(`Baris ${row.id}: nilai cost “${criterion.column}” negatif.`);
        return [criterion.id, parsed];
      }));
    if (Object.values(values).some((value) => !Number.isFinite(value) || value < 0 && criteria.some(c => c.type === "cost" && values[c.id] === value))) return;
    if (tieBreakerColumn) values.__tie_breaker = parseNumericValue(row[tieBreakerColumn]);
    candidates.push({
      id: rawIdentity || row.id,
      values,
    });
  });
  return { candidates, issues, filteredCount: filteredRows.length };
}
