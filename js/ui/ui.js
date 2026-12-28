import { EXTRA_PREVIEW_ROWS } from "../core/config.js";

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

  const criteriaStat = $("stat-criteria");
  if (criteriaStat) criteriaStat.textContent = String(customConfig.criteria.length);

  const mappingRowsEl = $("mapping-rows");
  if (!headers.length) {
    mappingRowsEl.classList.add("is-empty");
    mappingRowsEl.innerHTML =
      '<p class="empty-state">Unggah file CSV terlebih dahulu untuk mulai memetakan kolom.</p>';
    return;
  }

  if (!customConfig.criteria.length) {
    mappingRowsEl.classList.add("is-empty");
    mappingRowsEl.innerHTML =
      '<p class="empty-state">Belum ada kriteria yang dipilih. Pilih kolom di atas lalu klik <strong>+ Tambah kriteria</strong>.</p>';
    return;
  }

  mappingRowsEl.classList.remove("is-empty");
  const criteriaHint =
    '<p class="table-intro">Ubah kolom sumber, nama tampilan, atau tipe kriteria (<strong>Benefit</strong> = makin tinggi makin baik, <strong>Cost</strong> = makin rendah makin baik).</p>';

  const rowsHTML = customConfig.criteria
    .map((criterion, index) => {
      const canDelete = customConfig.criteria.length > 1;
      const categoryEntries = criterion.valueMap
        ? Object.entries(criterion.valueMap)
        : [];
      const categoryRow = categoryEntries.length
        ? `<tr class="category-row"><td colspan="4"><div class="category-editor"><span class="category-title">Skor angka untuk kategori (${criterion.type === "cost" ? "Cost" : "Benefit"}) — nilai awal contoh, dapat diedit:</span><div class="category-grid">${categoryEntries
            .map(
              ([category, score]) =>
                `<label class="category-chip"><span>${escapeHTML(
                  category
                )}</span><input type="number" step="any" data-category-criterion="${index}" data-category="${escapeHTML(
                  category
                )}" value="${escapeHTML(score)}"></label>`
            )
            .join("")}</div></div></td></tr>`
        : "";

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
      </tr>${categoryRow}`;
    })
    .join("");

  mappingRowsEl.innerHTML = `${criteriaHint}<table>
    <thead><tr><th>Kolom CSV</th><th>Nama kriteria</th><th>Tipe</th><th>Aksi</th></tr></thead>
    <tbody>${rowsHTML}</tbody>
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
    tableEl.innerHTML =
      '<tbody><tr><td class="empty-state">Tambahkan minimal satu kriteria pada Langkah 2 untuk mengatur bobot.</td></tr></tbody>';
    return;
  }

  const headerCells = criteria
    .map((c) => {
      const isCost = c.type === "cost";
      const typeTag = showType
        ? `<span class="badge ${isCost ? "badge-cost" : "badge-benefit"}">${
            isCost ? "Cost" : "Benefit"
          }</span>`
        : "";
      return `<th><div class="weight-th-inner"><span>${escapeHTML(
        c.label
      )}</span>${typeTag}</div></th>`;
    })
    .join("");

  const inputCells = criteria
    .map(
      (c, index) =>
        `<td><div class="weight-input-wrap"><input type="number" min="0" max="100" data-i="${index}" value="${c.weight}"><span class="unit">%</span></div></td>`
    )
    .join("");

  tableEl.innerHTML = `<thead><tr>${headerCells}</tr></thead><tbody><tr>${inputCells}</tr></tbody>`;
}

/**
 * Render the total weight validation message.
 *
 * @param {HTMLElement} statusEl
 * @param {number} total
 * @param {boolean} valid
 */
export function renderWeightStatus(statusEl, total, valid) {
  statusEl.textContent = `Total bobot = ${total}%${
    valid ? "" : " (harus 100%, tanpa nilai negatif)"
  }`;

  const box = $("weight-status-box");
  if (box) {
    box.dataset.valid = String(Boolean(valid));
    box.dataset.overflow = String(total > 100);
  }

  const badge = $("weight-badge");
  if (badge) {
    badge.textContent = valid ? "Valid (100%)" : "Belum valid";
  }

  const fill = $("weight-bar-fill");
  if (fill) {
    const clamped = Number.isFinite(total) ? Math.max(0, Math.min(100, total)) : 0;
    fill.style.width = `${clamped}%`;
  }
}

/**
 * Render dataset loading / candidate count info.
 *
 * @param {HTMLElement} infoEl
 * @param {number} totalRows
 * @param {number} candidateCount
 */
export function renderInfo(infoEl, totalRows, candidateCount) {
  const rowsStat = $("stat-rows");
  const candidatesStat = $("stat-candidates");
  const pill = $("data-pill");

  if (rowsStat) rowsStat.textContent = String(totalRows || 0);
  if (candidatesStat) candidatesStat.textContent = String(candidateCount || 0);

  if (totalRows) {
    infoEl.textContent = `${totalRows} baris data terbaca, ${candidateCount} kandidat memenuhi syarat perhitungan.`;
    if (pill) {
      pill.textContent = "Data dimuat";
      pill.dataset.tone = "ok";
    }
  } else if (pill) {
    pill.textContent = "Menunggu data";
    pill.dataset.tone = "neutral";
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
  const headerRow = `<tr><th class="col-rank">Peringkat</th><th class="col-id">${escapeHTML(
    identityLabel
  )}</th>${criteriaHeaders}<th>Skor</th><th class="col-status">Status</th></tr>`;

  const previewRows = rank.slice(0, quota + EXTRA_PREVIEW_ROWS);
  const summaryEl = $("result-summary");
  if (summaryEl) {
    summaryEl.textContent = rank.length
      ? `Menampilkan ${previewRows.length} dari ${rank.length} kandidat (kuota ${quota} penerima).`
      : `Tabel menampilkan hingga kuota + ${EXTRA_PREVIEW_ROWS} baris teratas sebagai pratinjau.`;
  }

  if (!previewRows.length) {
    const colSpan = criteria.length + 4;
    const message = !criteria.length
      ? "Belum ada hasil. Tambahkan minimal satu kriteria pada Langkah 2 untuk memulai perhitungan."
      : "Hasil peringkat belum tersedia. Pastikan total bobot tepat 100% dan tersedia kandidat valid.";
    tableEl.innerHTML = `<thead>${headerRow}</thead><tbody><tr><td colspan="${colSpan}" class="empty-state">${message}</td></tr></tbody>`;
    return;
  }

  const bodyRows = previewRows
    .map((item, index) => {
      const accepted = index < quota;
      const isTopThree = index < 3;
      const barWidth = Number.isFinite(item.skor)
        ? Math.max(0, Math.min(100, item.skor * 100))
        : 0;
      const valueCells = criteria
        .map(
          (criterion) =>
            `<td>${escapeHTML(
              formatCriterionValue(item.values[criterion.id], criterion)
            )}</td>`
        )
        .join("");

      return `<tr class="${accepted ? "ok" : ""}"><td class="col-rank"><span class="rank-num${
        isTopThree ? " rank-top" : ""
      }">${index + 1}</span></td><td class="col-id">${escapeHTML(
        item.id
      )}</td>${valueCells}<td><div class="score-cell"><span class="score-bar" aria-hidden="true"><span style="width:${barWidth.toFixed(
        1
      )}%"></span></span><span class="score-text">${item.skor.toFixed(
        4
      )}</span></div></td><td class="col-status"><span class="result-pill${
        accepted ? " is-accepted" : ""
      }">${accepted ? "Diterima" : "Cadangan"}</span></td></tr>`;
    })
    .join("");

  tableEl.innerHTML = `<thead>${headerRow}</thead><tbody>${bodyRows}</tbody>`;
}

/**
 * Update visual tone of the validation callout without altering its text logic.
 *
 * @param {HTMLElement | null} el
 * @param {"info" | "ok" | "warn"} tone
 */
export function renderValidationTone(el, tone) {
  if (el) el.dataset.tone = tone;
}

/**
 * Update the visual stepper indicator based on current workflow progress.
 *
 * @param {{ hasData: boolean, hasCriteria: boolean, isValidWeight: boolean, hasResults: boolean }} status
 */
export function renderStepper({ hasData, hasCriteria, isValidWeight, hasResults }) {
  const doneFlags = [
    hasData,
    hasData && hasCriteria,
    hasData && hasCriteria && isValidWeight,
    hasResults,
  ];
  const activeIndex = doneFlags.findIndex((done) => !done);

  document.querySelectorAll(".step[data-step]").forEach((stepEl, index) => {
    stepEl.classList.toggle("is-done", Boolean(doneFlags[index]));
    stepEl.classList.toggle("is-active", index === activeIndex);
  });
}
