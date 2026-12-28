import { buildResultCSV, downloadCSV, parseCSV } from "./csv.js";
import {
  adaptCustomCandidates,
  createDefaultCustomConfig,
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
};

function getActiveCriteria() {
  return state.mode === "custom"
    ? state.customConfig.criteria
    : state.presetCriteria;
}

function getPresetFilterOptions() {
  return {
    enrolledOnly: $("aktif").checked,
    noScholarshipOnly: $("belum").checked,
  };
}

function renderCalculation() {
  const quota = +$("kuota").value;
  const criteria = getActiveCriteria();
  const isCustom = state.mode === "custom";

  const adapted = isCustom ? adaptCustomCandidates(state.data, state.customConfig) : null;
  const candidates = isCustom ? adapted.candidates : state.preset.adaptCandidates(state.data, getPresetFilterOptions());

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
  if (isCustom) $("data-validation").textContent = adapted.issues.length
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

  if (state.mode === "custom") {
    renderCustomMapping(state.headers, state.customConfig);
    renderDynamicFilters(state.headers, state.customConfig.filters);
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

  if (matchesPreset(parsed.headers, state.preset)) {
    state.mode = "preset";
  } else {
    state.mode = "custom";
    state.customConfig = createDefaultCustomConfig(parsed.headers, parsed.data);
  }

  renderAll();
}

function bindEvents() {
  $("file").onchange = (event) => {
    const file = event.target.files[0];
    if (file) {
      file.text().then(loadCSVText);
    }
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
    if (!state.headers.length) return;
    const defaultCol = state.headers[0];
    state.customConfig.criteria.push({
      id: `custom_${++nextCustomId}`,
      column: defaultCol,
      label: defaultCol,
      type: "benefit",
      weight: 0,
      display: "raw",
    });
    renderAll();
  };

  $("mapping-rows").onchange = (event) => {
    const index = event.target.dataset.i;
    const field = event.target.dataset.field;
    const criterion = state.customConfig.criteria[index];
    if (!criterion || !field) return;

    if (field === "column") {
      const previousCol = criterion.column;
      criterion.column = event.target.value;
      if (!criterion.label || criterion.label === previousCol) {
        criterion.label = event.target.value;
      }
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

  $("mapping-rows").onclick = (event) => {
    if (event.target.dataset.action !== "remove-criterion") return;
    const index = Number(event.target.dataset.i);
    if (state.customConfig.criteria.length <= 1) return;
    state.customConfig.criteria.splice(index, 1);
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
    renderDynamicFilters(state.headers, state.customConfig.filters);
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
    renderDynamicFilters(state.headers, state.customConfig.filters);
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

  ["aktif", "belum", "kuota"].forEach((id) => {
    $(id).onchange = renderCalculation;
  });

  $("unduh").onclick = () => {
    const quota = +$("kuota").value;
    const csv = buildResultCSV(state.rank, quota);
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
