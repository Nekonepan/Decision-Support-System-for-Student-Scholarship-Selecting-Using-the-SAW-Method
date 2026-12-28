import { buildResultCSV, downloadCSV, parseCSV } from "./core/csv.js";
import {
  adaptCustomCandidates,
  buildBalancedWeights,
  createDefaultCustomConfig,
  getCriterionColumns,
  getCriterionDefaults,
} from "./adapters/mapper.js";
import { calculateSAW } from "./core/saw.js";
import { initTheme } from "./ui/theme.js";
import {
  $,
  renderCustomMapping,
  renderInfo,
  renderResultTable,
  renderStepper,
  renderValidationTone,
  renderWeightStatus,
  renderWeightTable,
} from "./ui/ui.js";

let nextCustomId = 100;
const state = { headers: [], data: [], customConfig: createDefaultCustomConfig([], []), rank: [] };

function renderCalculation() {
  const criteria = state.customConfig.criteria;
  const quota = Number($("kuota").value);
  const adapted = adaptCustomCandidates(state.data, state.customConfig);
  const result = calculateSAW(adapted.candidates, criteria, {
    tieBreakerId: state.customConfig.tieBreakerColumn ? "__tie_breaker" : null,
    tieBreakerOrder: state.customConfig.tieBreakerOrder,
  });
  state.rank = result.rank;

  if (!criteria.length) {
    $("data-validation").textContent = "Pilih minimal satu kolom sebagai kriteria untuk menghitung peringkat.";
    renderValidationTone($("data-validation"), "info");
  } else if (adapted.issues.length) {
    $("data-validation").textContent = `${adapted.issues.length} nilai kategori/kriteria belum valid. Contoh: ${adapted.issues.slice(0, 3).join(" ")}`;
    renderValidationTone($("data-validation"), "warn");
  } else {
    $("data-validation").textContent = `${adapted.candidates.length} kandidat siap dihitung.`;
    renderValidationTone($("data-validation"), "ok");
  }

  renderWeightStatus($("cr"), result.totalWeight, result.isValidWeight);
  renderInfo($("info"), state.data.length, result.candidateCount);
  renderResultTable($("hasil"), criteria, state.rank, quota, {
    identityLabel: state.customConfig.identityColumn || "No. data",
  });
  renderStepper({
    hasData: state.data.length > 0,
    hasCriteria: criteria.length > 0,
    isValidWeight: result.isValidWeight,
    hasResults: state.rank.length > 0,
  });
}

function renderAll() {
  renderCustomMapping(
    state.headers,
    state.customConfig,
    getCriterionColumns(state.headers, state.data),
    state.data
  );
  renderWeightTable($("bobot"), state.customConfig.criteria, { showType: true });
  renderCalculation();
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
  renderAll();
}

function balanceCriteriaWeights() {
  const weights = buildBalancedWeights(state.customConfig.criteria.length);
  state.customConfig.criteria.forEach((criterion, index) => {
    criterion.weight = weights[index];
  });
}

function bindEvents() {
  $("file").onchange = (event) => {
    const file = event.target.files[0];
    if (file) file.text().then(loadCSVText);
  };

  $("identity-col").onchange = (event) => {
    state.customConfig.identityColumn = event.target.value;
    renderCalculation();
  };
  $("tie-breaker").onchange = (event) => {
    state.customConfig.tieBreakerColumn = event.target.value;
    renderCalculation();
  };
  $("tie-order").onchange = (event) => {
    state.customConfig.tieBreakerOrder = event.target.value;
    renderCalculation();
  };

  $("add-criterion").onclick = () => {
    const column = $("criterion-column").value;
    if (!column || state.customConfig.criteria.some((item) => item.column === column)) return;
    const defaults = getCriterionDefaults(column, state.data);
    state.customConfig.criteria.push({
      id: `custom_${++nextCustomId}`,
      column,
      label: defaults.label,
      type: defaults.type,
      valueMap: defaults.valueMap,
      weight: 0,
      display: "raw",
    });
    balanceCriteriaWeights();
    renderAll();
  };

  $("mapping-rows").onchange = (event) => {
    const index = Number(event.target.dataset.i);
    const field = event.target.dataset.field;
    const criterion = state.customConfig.criteria[index];
    if (!criterion || !field) return;

    if (field === "column") {
      criterion.column = event.target.value;
      Object.assign(criterion, getCriterionDefaults(event.target.value, state.data));
      renderAll();
    } else if (field === "label") {
      criterion.label = event.target.value.trim() || criterion.column;
      renderWeightTable($("bobot"), state.customConfig.criteria, { showType: true });
      renderCalculation();
    } else if (field === "type") {
      criterion.type = event.target.value === "cost" ? "cost" : "benefit";
      renderWeightTable($("bobot"), state.customConfig.criteria, { showType: true });
      renderCalculation();
    }
  };

  $("mapping-rows").oninput = (event) => {
    const index = Number(event.target.dataset.categoryCriterion);
    const category = event.target.dataset.category;
    if (!category || !state.customConfig.criteria[index]) return;
    state.customConfig.criteria[index].valueMap[category] = event.target.value;
    renderCalculation();
  };

  $("mapping-rows").onclick = (event) => {
    if (event.target.dataset.action !== "remove-criterion") return;
    const index = Number(event.target.dataset.i);
    state.customConfig.criteria.splice(index, 1);
    balanceCriteriaWeights();
    renderAll();
  };

  $("bobot").onchange = (event) => {
    const index = Number(event.target.dataset.i);
    if (state.customConfig.criteria[index]) {
      state.customConfig.criteria[index].weight = Number(event.target.value);
      renderCalculation();
    }
  };
  $("kuota").onchange = renderCalculation;
  $("unduh").onclick = () => {
    const csv = buildResultCSV(
      state.rank,
      Number($("kuota").value),
      state.customConfig.criteria,
      state.customConfig.identityColumn || "No. data"
    );
    downloadCSV(csv);
  };
}

function init() {
  initTheme();
  bindEvents();
  renderAll();
  fetch("data/data.csv")
    .then((response) => (response.ok ? response.text() : null))
    .then((text) => text && loadCSVText(text))
    .catch(() => {});
}

init();
