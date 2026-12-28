import { buildResultCSV, downloadCSV, parseCSV } from "./csv.js";
import {
  applyDynamicFilters,
  adaptCustomCandidates,
  createDefaultCustomConfig,
  getCriterionDefaults,
  getIndonesianFilterSuggestions,
  getCriterionColumns,
  buildBalancedWeights,
} from "./mapper.js";
import { ACADEMIC_PRESET, matchesPreset } from "./presets.js";
import { calculateSAW } from "./saw.js";
import {
  $,
  renderCustomMapping,
  renderDynamicFilters,
  renderInfo,
  renderModeUI,
  renderResultTable,
  renderWeightStatus,
  renderWeightTable,
} from "./ui.js";

let nextCustomId = 100;
const CONFIG_STORAGE_KEY = "saw-scholarship-config-manual-v4";

const state = {
  mode: "preset",
  headers: [],
  data: [],
  preset: ACADEMIC_PRESET,
  presetCriteria: ACADEMIC_PRESET.criteria.map((criterion) => ({ ...criterion })),
  customConfig: {
    identityColumn: "",
    tieBreakerColumn: "",
    tieBreakerOrder: "desc",
    criteria: [],
    filters: [],
  },
  rank: [],
  candidates: [],
};

function getActiveCriteria() {
  return state.mode === "custom"
    ? state.customConfig.criteria
    : state.presetCriteria;
}

function renderCalculation() {
  const quota = +$("kuota").value;
  const criteria = getActiveCriteria();
  const isCustom = state.mode === "custom";

  const adapted = isCustom ? adaptCustomCandidates(state.data, state.customConfig) : null;
  const candidates = isCustom ? adapted.candidates : state.preset.adaptCandidates(applyDynamicFilters(state.data, state.customConfig.filters), { enrolledOnly: false, noScholarshipOnly: false });

  const result = calculateSAW(
    candidates,
    criteria,
    isCustom
      ? { tieBreakerId: state.customConfig.tieBreakerColumn ? "__tie_breaker" : null, tieBreakerOrder: state.customConfig.tieBreakerOrder }
      : {
          tieBreakerId: state.preset.tieBreakerId,
          tieBreakerOrder: state.preset.tieBreakerOrder,
        }
  );
  state.rank = result.rank;
  state.candidates = candidates;
  if (state.headers.length) try { localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(getConfiguration())); } catch { $("config-message").textContent = "Konfigurasi tidak dapat disimpan di browser ini."; }
  if (isCustom && !criteria.length) $("data-validation").textContent = "Pilih minimal satu kolom angka sebagai kriteria SAW untuk menghitung peringkat.";
  else if (isCustom) $("data-validation").textContent = adapted.issues.length
    ? `${adapted.issues.length} nilai bermasalah; ${adapted.filteredCount - candidates.length} baris dikeluarkan. Contoh: ${adapted.issues.slice(0, 3).join(" ")}`
    : `${adapted.filteredCount} baris lolos validasi data.`;

  renderWeightStatus($("cr"), result.totalWeight, result.isValidWeight);
  renderInfo($("info"), state.data.length, result.candidateCount);
  renderResultTable($("hasil"), criteria, state.rank, quota, {
    identityLabel:
      isCustom && state.customConfig.identityColumn
        ? state.customConfig.identityColumn
        : "No. data",
  });
}

function getConfiguration() {
  return { version: 4, mode: state.mode, criteriaProfile: "manual-columns-v1", quota: Number($("kuota").value), presetCriteria: state.presetCriteria, customConfig: state.customConfig };
}

function applyConfiguration(config) {
  if (!config || config.version !== 4 || config.criteriaProfile !== "manual-columns-v1" || !["preset", "custom"].includes(config.mode)) throw new Error("Konfigurasi tersimpan berasal dari profil lama. Pilih kriteria secara manual.");
  const columns = (config.mode === "custom" ? [config.customConfig?.identityColumn, config.customConfig?.tieBreakerColumn, ...(config.customConfig?.criteria || []).map(c => c.column), ...(config.customConfig?.filters || []).map(f => f.column)] : []).filter(Boolean);
  if (columns.some(column => !state.headers.includes(column))) throw new Error("Konfigurasi merujuk kolom yang tidak ada pada CSV aktif.");
  if (config.mode === "preset" && !matchesPreset(state.headers, state.preset)) throw new Error("CSV aktif tidak cocok dengan Mode Preset.");
  if (!Array.isArray(config.presetCriteria) || !Array.isArray(config.customConfig?.criteria) || config.customConfig.criteria.some(c => !["benefit", "cost"].includes(c.type) || !Number.isFinite(Number(c.weight)))) throw new Error("Struktur kriteria atau bobot tidak valid.");
  state.mode = config.mode; state.presetCriteria = config.presetCriteria; state.customConfig = config.customConfig;
  $("kuota").value = Number.isFinite(Number(config.quota)) && Number(config.quota) > 0 ? Number(config.quota) : 50;
  renderAll();
}

function renderAll({ refreshWeights = true } = {}) {
  const hasData = state.data.length > 0;
  const presetCompatible = hasData
    ? matchesPreset(state.headers, state.preset)
    : true;

  renderModeUI({
    mode: state.mode,
    hasData,
    presetCompatible,
  });

  renderDynamicFilters(state.headers, state.customConfig.filters, getIndonesianFilterSuggestions(state.headers));
  if (state.mode === "custom") {
    renderCustomMapping(state.headers, state.customConfig, getCriterionColumns(state.headers, state.data), state.data);
  }

  if (refreshWeights) {
    renderWeightTable($("bobot"), getActiveCriteria(), {
      showType: state.mode === "custom",
    });
  }

  renderCalculation();
}

function switchMode(targetMode) {
  if (targetMode === state.mode) return;
  if (
    targetMode === "preset" &&
    state.data.length &&
    !matchesPreset(state.headers, state.preset)
  ) {
    return;
  }

  if (
    targetMode === "custom" &&
    state.headers.length &&
    !state.customConfig.criteria.length
  ) {
    state.customConfig = createDefaultCustomConfig(state.headers, state.data);
  }

  state.mode = targetMode;
  renderAll();
}

function loadCSVText(text) {
  const parsed = parseCSV(text);
  if (!parsed.ok) {
    $("info").textContent = parsed.error;
    return;
  }

  state.headers = parsed.headers;
  state.data = parsed.data;
  state.customConfig = createDefaultCustomConfig(parsed.headers, parsed.data);

  if (matchesPreset(parsed.headers, state.preset)) {
    state.mode = "preset";
  } else {
    state.mode = "custom";
  }
  try {
    const saved = JSON.parse(localStorage.getItem(CONFIG_STORAGE_KEY) || "null");
    if (saved) applyConfiguration(saved);
  } catch { $("config-message").textContent = "Konfigurasi tersimpan tidak cocok dengan CSV ini; konfigurasi bawaan digunakan."; }

  renderAll();
}

function bindEvents() {
  $("file").onchange = (event) => {
    const file = event.target.files[0];
    if (file) {
      file.text().then(loadCSVText);
    }
  };
  $("export-config").onclick = () => downloadCSV(JSON.stringify(getConfiguration(), null, 2), "konfigurasi_saw.json");
  $("import-config").onchange = async (event) => {
    try { applyConfiguration(JSON.parse(await event.target.files[0].text())); $("config-message").textContent = "Konfigurasi berhasil dimuat."; }
    catch (error) { $("config-message").textContent = `Konfigurasi gagal dimuat: ${error.message}`; }
  };

  $("mode-preset").onclick = () => switchMode("preset");
  $("mode-custom").onclick = () => switchMode("custom");

  $("identity-col").onchange = (event) => {
    state.customConfig.identityColumn = event.target.value;
    renderCalculation();
  };
  $("tie-breaker").onchange = (event) => { state.customConfig.tieBreakerColumn = event.target.value; renderCalculation(); };
  $("tie-order").onchange = (event) => { state.customConfig.tieBreakerOrder = event.target.value; renderCalculation(); };

  $("add-criterion").onclick = () => {
    const column = $("criterion-column").value;
    if (!column || state.customConfig.criteria.some(criterion => criterion.column === column)) return;
    const defaults = getCriterionDefaults(column, state.data);
    const index = state.customConfig.criteria.length;
    state.customConfig.criteria.push({
      id: `custom_${++nextCustomId}`,
      column,
      label: defaults.label,
      type: defaults.type,
      valueMap: defaults.valueMap,
      weight: buildBalancedWeights(index + 1)[index],
      display: "raw",
    });
    state.customConfig.criteria.forEach((criterion, criterionIndex) => { criterion.weight = buildBalancedWeights(state.customConfig.criteria.length)[criterionIndex]; });
    renderAll();
  };

  $("mapping-rows").onchange = (event) => {
    const index = event.target.dataset.i;
    const field = event.target.dataset.field;
    const criterion = state.customConfig.criteria[index];
    if (!criterion || !field) return;

    if (field === "column") {
      criterion.column = event.target.value;
      Object.assign(criterion, getCriterionDefaults(event.target.value, state.data));
      renderAll();
    } else if (field === "label") {
      criterion.label = event.target.value.trim() || criterion.column;
      renderWeightTable($("bobot"), getActiveCriteria(), { showType: true });
      renderCalculation();
    } else if (field === "type") {
      criterion.type = event.target.value === "cost" ? "cost" : "benefit";
      renderWeightTable($("bobot"), getActiveCriteria(), { showType: true });
      renderCalculation();
    }
  };
  $("mapping-rows").oninput = (event) => {
    const index = event.target.dataset.categoryCriterion;
    const category = event.target.dataset.category;
    if (index === undefined || !category) return;
    state.customConfig.criteria[index].valueMap[category] = event.target.value;
    renderCalculation();
  };

  $("mapping-rows").onclick = (event) => {
    if (event.target.dataset.action !== "remove-criterion") return;
    const index = Number(event.target.dataset.i);
    if (state.customConfig.criteria.length <= 1) return;
    state.customConfig.criteria.splice(index, 1);
    state.customConfig.criteria.forEach((criterion, criterionIndex) => { criterion.weight = buildBalancedWeights(state.customConfig.criteria.length)[criterionIndex]; });
    renderAll();
  };

  $("add-filter").onclick = () => {
    if (!state.headers.length) return;
    state.customConfig.filters.push({
      id: `filter_${++nextCustomId}`,
      column: state.headers[0],
      operator: "eq",
      value: "",
    });
    renderDynamicFilters(state.headers, state.customConfig.filters, getIndonesianFilterSuggestions(state.headers));
  };
  $("add-filter-template").onclick = () => {
    const column = $("filter-template").value;
    if (!column) return;
    state.customConfig.filters.push({ id: `filter_${++nextCustomId}`, column, operator: "eq", value: "" });
    renderDynamicFilters(state.headers, state.customConfig.filters, getIndonesianFilterSuggestions(state.headers));
  };

  const handleFilterUpdate = (event) => {
    const index = event.target.dataset.i;
    const field = event.target.dataset.filterField;
    const filter = state.customConfig.filters[index];
    if (!filter || !field) return;

    filter[field] = event.target.value;
    renderCalculation();
  };

  $("filter-rows").oninput = handleFilterUpdate;
  $("filter-rows").onchange = handleFilterUpdate;

  $("filter-rows").onclick = (event) => {
    if (event.target.dataset.action !== "remove-filter") return;
    const index = Number(event.target.dataset.i);
    state.customConfig.filters.splice(index, 1);
    renderDynamicFilters(state.headers, state.customConfig.filters, getIndonesianFilterSuggestions(state.headers));
    renderCalculation();
  };

  $("bobot").onchange = (event) => {
    const index = event.target.dataset.i;
    const criteria = getActiveCriteria();
    if (index !== undefined && criteria[index]) {
      criteria[index].weight = +event.target.value;
      renderCalculation();
    }
  };

  ["kuota"].forEach((id) => {
    $(id).onchange = renderCalculation;
  });

  $("unduh").onclick = () => {
    const quota = +$("kuota").value;
    const csv = buildResultCSV(state.rank, quota, getActiveCriteria(), state.mode === "custom" ? state.customConfig.identityColumn || "no_data" : "no_data");
    downloadCSV(csv);
  };
}

function init() {
  bindEvents();
  renderAll();

  fetch("data.csv")
    .then((response) => (response.ok ? response.text() : null))
    .then((text) => text && loadCSVText(text))
    .catch(() => {});
}

init();
