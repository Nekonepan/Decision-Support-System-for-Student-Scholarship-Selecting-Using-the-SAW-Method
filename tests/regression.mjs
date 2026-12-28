import assert from "node:assert/strict";
import { parseCSV, buildResultCSV } from "../js/core/csv.js";
import { ACADEMIC_PRESET, matchesPreset } from "../js/adapters/presets.js";
import { calculateSAW } from "../js/core/saw.js";
import { adaptCustomCandidates, buildBalancedWeights, createDefaultCustomConfig, getCriterionColumns, getCriterionDefaults, getIndonesianFilterSuggestions, getNumericCriterionColumns } from "../js/adapters/mapper.js";

const parsed = parseCSV('Nama;Catatan;Nilai\r\n"A; B";"baris satu\nbaris dua";10\r\nC;"kutip ""ganda""";8');
assert.equal(parsed.ok, true);
assert.deepEqual(parsed.data[0], { id: 1, Nama: "A; B", Catatan: "baris satu\nbaris dua", Nilai: "10" });
assert.equal(parsed.data[1].Catatan, 'kutip "ganda"');
assert.equal(parseCSV('a,b\n"rusak,1').ok, false);
assert.equal(matchesPreset(["Admission grade", "Target"]), false);
assert.equal(matchesPreset(ACADEMIC_PRESET.requiredColumns), true);
assert.deepEqual(getIndonesianFilterSuggestions(["NIM", "Program Studi", "IPK", "Penghasilan Orang Tua"]).map(item => item.label), ["Program studi", "IPK", "Penghasilan orang tua"]);
const domesticHeaders = ["No", "Pendapatan_Orang_Tua", "Jumlah_Tanggungan", "Nilai_Rapor", "Status_Kepemilikan_Rumah", "Daya_Listrik"];
const domesticRows = [{ id: 1, No: "1", Pendapatan_Orang_Tua: "1500000", Jumlah_Tanggungan: "4", Nilai_Rapor: "85", Status_Kepemilikan_Rumah: "Mengontrak", Daya_Listrik: "450" }];
const domesticConfig = createDefaultCustomConfig(domesticHeaders, domesticRows);
assert.deepEqual(domesticConfig.criteria, []);
assert.equal(domesticConfig.identityColumn, "No");
assert.deepEqual(getNumericCriterionColumns(domesticHeaders, domesticRows), ["Pendapatan_Orang_Tua", "Jumlah_Tanggungan", "Nilai_Rapor", "Daya_Listrik"]);
assert.ok(getCriterionColumns(domesticHeaders, domesticRows).includes("Status_Kepemilikan_Rumah"));
const categorical = adaptCustomCandidates([{ id: 1, Rumah: "Mengontrak" }, { id: 2, Rumah: "Milik Sendiri" }], { criteria: [{ id: "rumah", column: "Rumah", type: "benefit", valueMap: { "Mengontrak": "2", "Milik Sendiri": "1" } }], filters: [] });
assert.equal(categorical.candidates[0].values.rumah, 2);
assert.equal(categorical.candidates.length, 2);
assert.deepEqual(buildBalancedWeights(2), [50, 50]);
assert.deepEqual(buildBalancedWeights(4), [25, 25, 25, 25]);
assert.deepEqual(getCriterionDefaults("Status_Kepemilikan_Rumah", [
  { Status_Kepemilikan_Rumah: "Mengontrak" }, { Status_Kepemilikan_Rumah: "Milik Sendiri" }, { Status_Kepemilikan_Rumah: "Menumpang" },
]).valueMap, { Mengontrak: "2", "Milik Sendiri": "1", Menumpang: "3" });

const result = calculateSAW([{ id: 1, values: { x: 10 } }, { id: 2, values: { x: 5 } }], [{ id: "x", type: "benefit", weight: 100 }]);
assert.equal(result.rank[0].id, 1);
assert.match(buildResultCSV(result.rank, 1, [{ id: "x", label: "Nilai" }]), /peringkat,identitas,Nilai,skor,status/);
console.log("Semua uji regresi lulus.");
