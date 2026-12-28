import { EXTRA_PREVIEW_ROWS } from "./config.js";

/**
 * Shortcut for document.getElementById.
 *
 * @param {string} id
 * @returns {HTMLElement | null}
 */
export const $ = (id) => document.getElementById(id);

/**
 * Format a criterion value according to its display metadata.
 *
 * @param {number} value
 * @param {{ display?: string }} criterion
 * @returns {string}
 */
function formatCriterionValue(value, criterion) {
  if (!Number.isFinite(value)) return "-";
  switch (criterion.display) {
    case "decimal2":
      return value.toFixed(2);
    case "percent1":
      return `${(value * 100).toFixed(1)}%`;
    default:
      return String(value);
  }
}

/**
 * Render the editable criteria weight table.
 *
 * @param {HTMLElement} tableEl
 * @param {Array<{ label: string, weight: number }>} criteria
 */
export function renderWeightTable(tableEl, criteria) {
  const headerCells = criteria.map((c) => `<th>${c.label}</th>`).join("");
  const inputCells = criteria
    .map(
      (c, index) =>
        `<td><input type="number" min="0" max="100" data-i="${index}" value="${c.weight}" style="width:70px"></td>`
    )
    .join("");

  tableEl.innerHTML = `<tr>${headerCells}</tr><tr>${inputCells}</tr>`;
}

/**
 * Render the total weight validation message.
 *
 * @param {HTMLElement} statusEl
 * @param {number} total
 * @param {boolean} valid
 */
export function renderWeightStatus(statusEl, total, valid) {
  statusEl.textContent = `Total bobot = ${total}${
    valid ? "" : " (harus 100, tanpa nilai negatif)"
  }`;
}

/**
 * Render dataset loading / candidate count info.
 *
 * @param {HTMLElement} infoEl
 * @param {number} totalRows
 * @param {number} candidateCount
 */
export function renderInfo(infoEl, totalRows, candidateCount) {
  if (totalRows) {
    infoEl.textContent = `${totalRows} baris dibaca, ${candidateCount} kandidat.`;
  }
}

/**
 * Render the SAW ranking results table (limited to quota + extra preview rows).
 *
 * @param {HTMLElement} tableEl
 * @param {Array<{ id: string, label: string, display?: string }>} criteria
 * @param {Array<{ id: string | number, values: Record<string, number>, skor: number }>} rank
 * @param {number} quota
 */
export function renderResultTable(tableEl, criteria, rank, quota) {
  const criteriaHeaders = criteria.map((c) => `<th>${c.label}</th>`).join("");
  const headerRow = `<tr><th>Peringkat</th><th>No. data</th>${criteriaHeaders}<th>Skor</th><th>Status</th></tr>`;

  const bodyRows = rank
    .slice(0, quota + EXTRA_PREVIEW_ROWS)
    .map((item, index) => {
      const accepted = index < quota;
      const valueCells = criteria
        .map(
          (criterion) =>
            `<td>${formatCriterionValue(
              item.values[criterion.id],
              criterion
            )}</td>`
        )
        .join("");

      return `<tr class="${accepted ? "ok" : ""}"><td>${index + 1}</td><td>${
        item.id
      }</td>${valueCells}<td>${item.skor.toFixed(4)}</td><td>${
        accepted ? "Diterima" : "Cadangan"
      }</td></tr>`;
    })
    .join("");

  tableEl.innerHTML = `${headerRow}${bodyRows}`;
}
