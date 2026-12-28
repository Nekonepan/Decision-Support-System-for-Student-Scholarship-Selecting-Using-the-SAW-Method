import { CRITERIA } from "./config.js";

/**
 * Validate criteria weights (must be non-negative and sum to 100) and normalize to [0, 1].
 *
 * @param {number[]} weights
 * @returns {{ total: number, valid: boolean, normalizedWeights: number[] }}
 */
export function validateWeights(weights) {
  const total = weights.reduce((sum, w) => sum + w, 0);
  const valid =
    Math.abs(total - 100) < 1e-9 && weights.every((w) => w >= 0);
  const normalizedWeights = weights.map((w) => w / 100);
  return { total, valid, normalizedWeights };
}

/**
 * Extract the 4 benefit criteria values from a student data row.
 *
 * @param {Record<string, string | number>} row
 * @returns {number[]}
 */
export function extractCriteriaValues(row) {
  const sumSemesters = (metric) =>
    +row[`Curricular units 1st sem (${metric})`] +
    +row[`Curricular units 2nd sem (${metric})`];

  const enrolled = sumSemesters("enrolled");
  const approved = sumSemesters("approved");
  const avgGrade = sumSemesters("grade") / 2;
  const approvalRatio = enrolled ? approved / enrolled : 0;
  const admissionGrade = +row["Admission grade"];

  return [avgGrade, approvalRatio, approved, admissionGrade];
}

/**
 * Filter candidate rows and compute SAW scores and ranking.
 *
 * @param {Array<Record<string, string | number>>} data
 * @param {number[]} weights
 * @param {{ enrolledOnly: boolean, noScholarshipOnly: boolean }} options
 * @returns {{
 *   totalWeight: number,
 *   isValidWeight: boolean,
 *   candidateCount: number,
 *   rank: Array<{ id: number, x: number[], skor: number }>
 * }}
 */
export function rankCandidates(data, weights, { enrolledOnly, noScholarshipOnly }) {
  const { total, valid, normalizedWeights } = validateWeights(weights);

  const candidates = data
    .filter(
      (row) =>
        (!enrolledOnly || row.Target === "Enrolled") &&
        (!noScholarshipOnly || +row["Scholarship holder"] === 0)
    )
    .map((row) => ({
      id: row.id,
      x: extractCriteriaValues(row),
      skor: 0,
    }));

  const maxValues = CRITERIA.map(
    (_, idx) => candidates.reduce((max, item) => Math.max(max, item.x[idx]), 0) || 1
  );

  for (const candidate of candidates) {
    candidate.skor = candidate.x.reduce(
      (acc, val, idx) => acc + (normalizedWeights[idx] * val) / maxValues[idx],
      0
    );
  }

  const rank = valid
    ? candidates.sort((a, b) => b.skor - a.skor || b.x[3] - a.x[3])
    : [];

  return {
    totalWeight: total,
    isValidWeight: valid,
    candidateCount: candidates.length,
    rank,
  };
}
