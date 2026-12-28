import { EXTRA_PREVIEW_ROWS } from "./config.js";

/**
 * Shortcut for document.getElementById.
 *
 * @param {string} id
 * @returns {HTMLElement | null}
 */
export const $ = (id) => document.getElementById(id);

/**
 * Render the editable criteria weight table.
 *
 * @param {HTMLElement} tableEl
 * @param {string[]} criteria
 * @param {number[]} weights
 */
export function renderWeightTable(tableEl, criteria, weights) {
  const headerCells = criteria.map((name) => `<th>${name}</th>`).join("");
  const inputCells = weights
    .map(
      (weight, index) =>
        `<td><input type="number" min="0" max="100" data-i="${index}" value="${weight}" style="width:70px"></td>`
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
 * @param {string[]} criteria
 * @param {Array<{ id: number, x: number[], skor: number }>} rank
 * @param {number} quota
 */
export function renderResultTable(tableEl, criteria, rank, quota) {
  const criteriaHeaders = criteria.map((name) => `<th>${name}</th>`).join("");
  const headerRow = `<tr><th>Peringkat</th><th>No. data</th>${criteriaHeaders}<th>Skor</th><th>Status</th></tr>`;

  const bodyRows = rank
    .slice(0, quota + EXTRA_PREVIEW_ROWS)
    .map((item, index) => {
      const accepted = index < quota;
      return `<tr class="${accepted ? "ok" : ""}"><td>${index + 1}</td><td>${
        item.id
      }</td><td>${item.x[0].toFixed(2)}</td><td>${(item.x[1] * 100).toFixed(
        1
      )}%</td><td>${item.x[2]}</td><td>${item.x[3]}</td><td>${item.skor.toFixed(
        4
      )}</td><td>${accepted ? "Diterima" : "Cadangan"}</td></tr>`;
    })
    .join("");

  tableEl.innerHTML = `${headerRow}${bodyRows}`;
}
