import assert from "node:assert/strict";
import { parseCSV, buildResultCSV } from "../js/csv.js";
import { ACADEMIC_PRESET, matchesPreset } from "../js/presets.js";
import { calculateSAW } from "../js/saw.js";
import { createDefaultCustomConfig, getIndonesianFilterSuggestions } from "../js/mapper.js";

const parsed = parseCSV('Nama;Catatan;Nilai\r\n"A; B";"baris satu\nbaris dua";10\r\nC;"kutip ""ganda""";8');
assert.equal(parsed.ok, true);
assert.deepEqual(parsed.data[0], { id: 1, Nama: "A; B", Catatan: "baris satu\nbaris dua", Nilai: "10" });
assert.equal(parsed.data[1].Catatan, 'kutip "ganda"');
assert.equal(parseCSV('a,b\n"rusak,1').ok, false);
assert.equal(matchesPreset(["Admission grade", "Target"]), false);
assert.equal(matchesPreset(ACADEMIC_PRESET.requiredColumns), true);
assert.deepEqual(getIndonesianFilterSuggestions(["NIM", "Program Studi", "IPK", "Penghasilan Orang Tua"]).map(item => item.label), ["Program studi", "IPK", "Penghasilan orang tua"]);
const domesticConfig = createDefaultCustomConfig(["GDP", "Admission grade", "IPK"], [{ id: 1, GDP: "5", "Admission grade": "120", IPK: "3.8" }]);
assert.deepEqual(domesticConfig.criteria.map(item => item.label), ["IPK", "Nilai seleksi masuk"]);
assert.equal(domesticConfig.criteria.some(item => item.column === "GDP"), false);

const result = calculateSAW([{ id: 1, values: { x: 10 } }, { id: 2, values: { x: 5 } }], [{ id: "x", type: "benefit", weight: 100 }]);
assert.equal(result.rank[0].id, 1);
assert.match(buildResultCSV(result.rank, 1, [{ id: "x", label: "Nilai" }]), /peringkat,identitas,Nilai,skor,status/);
console.log("Semua uji regresi lulus.");
