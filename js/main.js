import { buildResultCSV, downloadCSV, parseCSV } from "./csv.js";
import { ACADEMIC_PRESET } from "./presets.js";
import { calculateSAW } from "./saw.js";
import {
  $,
  renderInfo,
  renderResultTable,
  renderWeightStatus,
  renderWeightTable,
} from "./ui.js";

const state = {
  data: [],
  preset: ACADEMIC_PRESET,
  criteria: ACADEMIC_PRESET.criteria.map((criterion) => ({ ...criterion })),
  rank: [],
};

function getFilterOptions() {
  return {
    enrolledOnly: $("aktif").checked,
    noScholarshipOnly: $("belum").checked,
  };
}

function update() {
  const quota = +$("kuota").value;
  const candidates = state.preset.adaptCandidates(
    state.data,
    getFilterOptions()
  );
  const result = calculateSAW(candidates, state.criteria, {
    tieBreakerId: state.preset.tieBreakerId,
    tieBreakerOrder: state.preset.tieBreakerOrder,
  });
  state.rank = result.rank;

  renderWeightStatus($("cr"), result.totalWeight, result.isValidWeight);
  renderInfo($("info"), state.data.length, result.candidateCount);
  renderResultTable($("hasil"), state.criteria, state.rank, quota);
}

function loadCSVText(text) {
  const parsed = parseCSV(text, state.preset.requiredColumns);
  if (!parsed.ok) {
    $("info").textContent = parsed.error;
    return;
  }
  state.data = parsed.data;
  update();
}

function bindEvents() {
  $("file").onchange = (event) => {
    const file = event.target.files[0];
    if (file) {
      file.text().then(loadCSVText);
    }
  };

  $("bobot").onchange = (event) => {
    const index = event.target.dataset.i;
    if (index !== undefined && state.criteria[index]) {
      state.criteria[index].weight = +event.target.value;
      update();
    }
  };

  ["aktif", "belum", "kuota"].forEach((id) => {
    $(id).onchange = update;
  });

  $("unduh").onclick = () => {
    const quota = +$("kuota").value;
    const csv = buildResultCSV(state.rank, quota);
    downloadCSV(csv);
  };
}

function init() {
  renderWeightTable($("bobot"), state.criteria);
  bindEvents();
  update();

  fetch("data.csv")
    .then((response) => (response.ok ? response.text() : null))
    .then((text) => text && loadCSVText(text))
    .catch(() => {});
}

init();
