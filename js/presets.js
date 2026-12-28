/**
 * Preset data adapters for converting raw CSV rows into generic SAW candidates.
 */

/**
 * Sum a pair of 1st and 2nd semester curricular unit metrics from a row.
 *
 * @param {Record<string, string | number>} row
 * @param {string} metric
 * @returns {number}
 */
function sumSemesters(row, metric) {
  return (
    +row[`Curricular units 1st sem (${metric})`] +
    +row[`Curricular units 2nd sem (${metric})`]
  );
}

/**
 * Built-in preset for the academic student dataset.
 */
export const ACADEMIC_PRESET = {
  id: "academic-default",
  name: "Dataset Akademik Bawaan",
  requiredColumns: [
    "Admission grade", "Target", "Scholarship holder",
    "Curricular units 1st sem (enrolled)", "Curricular units 2nd sem (enrolled)",
    "Curricular units 1st sem (approved)", "Curricular units 2nd sem (approved)",
    "Curricular units 1st sem (grade)", "Curricular units 2nd sem (grade)",
  ],
  tieBreakerId: "admission_grade",
  tieBreakerOrder: "desc",
  criteria: [
    {
      id: "avg_grade",
      label: "Rata-rata nilai",
      type: "benefit",
      weight: 40,
      display: "decimal2",
    },
    {
      id: "approval_ratio",
      label: "Rasio kelulusan MK",
      type: "benefit",
      weight: 30,
      display: "percent1",
    },
    {
      id: "approved_count",
      label: "Jumlah MK lulus",
      type: "benefit",
      weight: 20,
      display: "raw",
    },
    {
      id: "admission_grade",
      label: "Nilai masuk",
      type: "benefit",
      weight: 10,
      display: "raw",
    },
  ],

  /**
   * Filter raw rows and extract generic candidate objects.
   *
   * @param {Array<Record<string, string | number>>} rows
   * @param {{ enrolledOnly?: boolean, noScholarshipOnly?: boolean }} [options]
   * @returns {Array<{ id: string | number, values: Record<string, number> }>}
   */
  adaptCandidates(rows, { enrolledOnly = true, noScholarshipOnly = true } = {}) {
    return rows
      .filter(
        (row) =>
          (!enrolledOnly || row.Target === "Enrolled") &&
          (!noScholarshipOnly || +row["Scholarship holder"] === 0)
      )
      .map((row) => {
        const enrolled = sumSemesters(row, "enrolled");
        const approved = sumSemesters(row, "approved");

        return {
          id: row.id,
          values: {
            avg_grade: sumSemesters(row, "grade") / 2,
            approval_ratio: enrolled ? approved / enrolled : 0,
            approved_count: approved,
            admission_grade: +row["Admission grade"],
          },
        };
      });
  },
};

/**
 * Check whether CSV headers match a preset's required columns.
 *
 * @param {string[]} headers
 * @param {{ requiredColumns: string[] }} [preset=ACADEMIC_PRESET]
 * @returns {boolean}
 */
export function matchesPreset(headers, preset = ACADEMIC_PRESET) {
  return (
    Array.isArray(headers) &&
    preset.requiredColumns.every((col) => headers.includes(col))
  );
}
