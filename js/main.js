import { CRITERIA, DEFAULT_WEIGHTS } from "./config.js";
import { buildResultCSV, downloadCSV, parseCSV } from "./csv.js";
import { rankCandidates } from "./saw.js";
import {
  $,
  renderInfo,
  renderResultTable,
  renderWeightStatus,
  renderWeightTable,
} from "./ui.js";

const state = {
  data: [],
  weights: [...DEFAULT_WEIGHTS],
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
  const result = rankCandidates(state.data, state.weights, getFilterOptions());
  state.rank = result.rank;

  renderWeightStatus($("cr"), result.totalWeight, result.isValidWeight);
  renderInfo($("info"), state.data.length, result.candidateCount);
  renderResultTable($("hasil"), CRITERIA, state.rank, quota);
}

function loadCSVText(text) {
  const parsed = parseCSV(text);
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
    if (index !== undefined) {
      state.weights[index] = +event.target.value;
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
  renderWeightTable($("bobot"), CRITERIA, state.weights);
  bindEvents();
  update();

  fetch("data.csv")
    .then((response) => (response.ok ? response.text() : null))
    .then((text) => text && loadCSVText(text))
    .catch(() => {});
}

init();
