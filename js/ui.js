import { EXTRA_PREVIEW_ROWS } from "./config.js";

/**
 * Shortcut for document.getElementById.
 *
 * @param {string} id
 * @returns {HTMLElement | null}
 */
export const $ = (id) => document.getElementById(id);

/**
 * Escape HTML special characters for safe interpolation in templates.
 *
 * @param {unknown} value
 * @returns {string}
 */
function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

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
 * Build `<option>` tags from CSV column headers.
 *
 * @param {string[]} headers
 * @param {string} selected
 * @param {string} [emptyLabel]
 * @returns {string}
 */
function buildHeaderOptions(headers, selected, emptyLabel) {
  const initialOption =
    emptyLabel !== undefined
      ? `<option value="">${escapeHTML(emptyLabel)}</option>`
      : "";

  const headerOptions = headers
    .map((header) => {
      const escaped = escapeHTML(header);
      const isSelected = header === selected ? " selected" : "";
      return `<option value="${escaped}"${isSelected}>${escaped}</option>`;
    })
    .join("");

  return `${initialOption}${headerOptions}`;
}

/**
 * Render mode buttons and visibility of preset vs custom sections.
 *
 * @param {{
 *   mode: "preset" | "custom",
 *   hasData: boolean,
 *   presetCompatible: boolean
 * }} options
 */
export function renderModeUI({ mode, hasData, presetCompatible }) {
  const isCustom = mode === "custom";
  $("mode-preset").disabled = hasData && !presetCompatible;
  $("mode-preset").classList.toggle("active", !isCustom);
  $("mode-custom").classList.toggle("active", isCustom);

  $("custom-filters").hidden = !hasData;
  $("mapping-section").hidden = !isCustom;

  if (hasData && !presetCompatible) {
    $("mode-note").textContent =
      "Kolom CSV tidak cocok dengan Preset Akademik Bawaan, sehingga Mode Custom aktif otomatis.";
  } else if (isCustom) {
    $("mode-note").textContent =
      "Mode Custom aktif: pilih kolom CSV, tipe (Benefit/Cost), dan filter dinamis sesuai dataset.";
  } else {
    $("mode-note").textContent =
      "Mode Preset aktif untuk perhitungan; filter seleksi mengikuti kolom Indonesia yang tersedia.";
  }

  $("bobot-desc").textContent = isCustom
    ? "Atur bobot setiap kriteria (Benefit: makin tinggi makin baik, Cost: makin rendah makin baik). Total bobot harus 100."
    : "Semua kriteria bertipe benefit (makin tinggi makin baik). Total bobot harus 100.";
}

/**
 * Render the custom column mapping controls (identity column & criterion rows).
 *
 * @param {string[]} headers
 * @param {{
 *   identityColumn: string,
 *   criteria: Array<{ id: string, column: string, label: string, type: "benefit" | "cost" }>
 * }} customConfig
 */
export function renderCustomMapping(headers, customConfig, criterionColumns = [], rows = []) {
  $("identity-col").innerHTML = buildHeaderOptions(
    headers,
    customConfig.identityColumn,
    "(Gunakan nomor baris)"
  );
  $("tie-breaker").innerHTML = buildHeaderOptions(headers, customConfig.tieBreakerColumn || "", "(Nonaktif)");
  $("tie-order").value = customConfig.tieBreakerOrder || "desc";
  $("criterion-column").innerHTML = `<option value="">(Pilih kolom kriteria)</option>${criterionColumns.map(column => {
    const numeric = rows.length && rows.slice(0, 10).every(row => String(row[column] ?? "").trim() === "" || Number.isFinite(Number(String(row[column]).trim())));
    return `<option value="${escapeHTML(column)}">${escapeHTML(column)} (${numeric ? "angka" : "kategori"})</option>`;
  }).join("")}`;
  $("add-criterion").disabled = !criterionColumns.length;
  $("criterion-note").textContent = "Bobot awal dibagi rata setiap kali kriteria ditambah/dihapus. Untuk kolom kategori, isi skor angka untuk setiap nilai kategori sesuai aturan beasiswa.";

  if (!headers.length) {
    $("mapping-rows").innerHTML =
      '<p class="muted">Unggah file CSV terlebih dahulu untuk memetakan kolom.</p>';
    return;
  }

  const criteriaHint = customConfig.criteria.length
    ? '<p class="muted">Kriteria SAW yang dipilih pengguna dari kolom numerik CSV.</p>'
    : '<p class="muted">Pilih kolom yang ingin dinilai sebagai kriteria SAW. Belum ada kriteria yang dipilih.</p>';

  const rowsHTML = customConfig.criteria
    .map((criterion, index) => {
      const canDelete = customConfig.criteria.length > 1;
      return `<tr>
        <td>
          <select data-field="column" data-i="${index}">
            ${buildHeaderOptions(criterionColumns, criterion.column)}
          </select>
        </td>
        <td>
          <input type="text" data-field="label" data-i="${index}" value="${escapeHTML(
        criterion.label
      )}" placeholder="Nama kriteria">
        </td>
        <td>
          <select data-field="type" data-i="${index}">
            <option value="benefit"${
              criterion.type === "benefit" ? " selected" : ""
            }>Benefit</option>
            <option value="cost"${
              criterion.type === "cost" ? " selected" : ""
            }>Cost</option>
          </select>
        </td>
      <td>
          <button type="button" class="btn-sm" data-action="remove-criterion" data-i="${index}"${
        canDelete ? "" : " disabled"
      }>Hapus</button>
        </td>
      </tr>${criterion.valueMap && Object.keys(criterion.valueMap).length ? `<tr><td colspan="4"><span class="muted">Skor kategori (${criterion.type === "cost" ? "Cost" : "Benefit"}) — nilai awal contoh, dapat diedit: </span>${Object.entries(criterion.valueMap).map(([category, score]) => `<label>${escapeHTML(category)} <input type="number" step="any" data-category-criterion="${index}" data-category="${escapeHTML(category)}" value="${escapeHTML(score)}" style="width:90px"></label> `).join("")}</td></tr>` : ""}`;
    })
    .join("");

  $("mapping-rows").innerHTML = `${criteriaHint}<table>
    <tr><th>Kolom CSV</th><th>Nama kriteria</th><th>Tipe</th><th>Aksi</th></tr>
    ${rowsHTML}
  </table>`;
}

/**
 * Render dynamic filter rule rows for custom mode.
 *
 * @param {string[]} headers
 * @param {Array<{ column: string, operator: "eq" | "neq" | "gte" | "lte", value: string }>} filters
 */
export function renderDynamicFilters(headers, filters, suggestions = []) {
  $("filter-template").innerHTML = suggestions.length
    ? suggestions.map(item => `<option value="${escapeHTML(item.column)}">${escapeHTML(item.label)} — ${escapeHTML(item.column)}</option>`).join("")
    : '<option value="">Tidak ada kolom saran yang cocok</option>';
  $("add-filter-template").disabled = !suggestions.length;
  if (!headers.length) {
    $("filter-rows").innerHTML = "";
    return;
  }

  if (!filters.length) {
    $("filter-rows").innerHTML =
      '<p class="muted">Belum ada filter aktif (semua baris data diikutsertakan).</p>';
    return;
  }

  const rowsHTML = filters
    .map(
      (filter, index) => `<div class="filter-row">
      <select data-filter-field="column" data-i="${index}">
        ${buildHeaderOptions(headers, filter.column)}
      </select>
      <select data-filter-field="operator" data-i="${index}">
        <option value="eq"${filter.operator === "eq" ? " selected" : ""}>=</option>
        <option value="neq"${
          filter.operator === "neq" ? " selected" : ""
        }>≠</option>
        <option value="gte"${
          filter.operator === "gte" ? " selected" : ""
        }>≥</option>
        <option value="lte"${
          filter.operator === "lte" ? " selected" : ""
        }>≤</option>
      </select>
      <input type="text" data-filter-field="value" data-i="${index}" value="${escapeHTML(
        filter.value
      )}" placeholder="Nilai filter">
      <button type="button" class="btn-sm" data-action="remove-filter" data-i="${index}">Hapus</button>
    </div>`
    )
    .join("");

  $("filter-rows").innerHTML = rowsHTML;
}

/**
 * Render the editable criteria weight table.
 *
 * @param {HTMLElement} tableEl
 * @param {Array<{ label: string, type: "benefit" | "cost", weight: number }>} criteria
 * @param {{ showType?: boolean }} [options]
 */
export function renderWeightTable(
  tableEl,
  criteria,
  { showType = false } = {}
) {
  if (!criteria.length) {
    tableEl.innerHTML = "";
    return;
  }

  const headerCells = criteria
    .map((c) => {
      const typeTag = showType
        ? ` <span class="badge">${
            c.type === "cost" ? "Cost" : "Benefit"
          }</span>`
        : "";
      return `<th>${escapeHTML(c.label)}${typeTag}</th>`;
    })
    .join("");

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
 * @param {{ identityLabel?: string }} [options]
 */
export function renderResultTable(
  tableEl,
  criteria,
  rank,
  quota,
  { identityLabel = "No. data" } = {}
) {
  const criteriaHeaders = criteria
    .map((c) => `<th>${escapeHTML(c.label)}</th>`)
    .join("");
  const headerRow = `<tr><th>Peringkat</th><th>${escapeHTML(
    identityLabel
  )}</th>${criteriaHeaders}<th>Skor</th><th>Status</th></tr>`;

  const bodyRows = rank
    .slice(0, quota + EXTRA_PREVIEW_ROWS)
    .map((item, index) => {
      const accepted = index < quota;
      const valueCells = criteria
        .map(
          (criterion) =>
            `<td>${escapeHTML(
              formatCriterionValue(item.values[criterion.id], criterion)
            )}</td>`
        )
        .join("");

      return `<tr class="${accepted ? "ok" : ""}"><td>${
        index + 1
      }</td><td>${escapeHTML(item.id)}</td>${valueCells}<td>${item.skor.toFixed(
        4
      )}</td><td>${accepted ? "Diterima" : "Cadangan"}</td></tr>`;
    })
    .join("");

  tableEl.innerHTML = `${headerRow}${bodyRows}`;
}
