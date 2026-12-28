import { WEIGHT_TOLERANCE } from "./config.js";

/**
 * Validate criteria weights (non-empty, finite, non-negative, sum to 100)
 * and convert them to fractional weights in [0, 1].
 *
 * @param {number[]} weights
 * @returns {{ total: number, valid: boolean, normalizedWeights: number[] }}
 */
export function validateWeights(weights) {
  const total = weights.reduce((sum, w) => sum + w, 0);
  const valid =
    weights.length > 0 &&
    Math.abs(total - 100) < WEIGHT_TOLERANCE &&
    weights.every((w) => Number.isFinite(w) && w >= 0);
  const normalizedWeights = weights.map((w) => w / 100);
  return { total, valid, normalizedWeights };
}

/**
 * Compute normalization reference value for a single criterion across candidates.
 *
 * @param {Array<{ values: Record<string, number> }>} candidates
 * @param {{ id: string, type: "benefit" | "cost" }} criterion
 * @returns {number}
 */
function computeCriterionExtremum(candidates, criterion) {
  const numericValues = candidates
    .map((candidate) => Number(candidate.values[criterion.id]))
    .filter((value) => Number.isFinite(value));

  if (criterion.type === "cost") {
    // Use the smallest strictly positive value so a zero cost doesn't collapse
    // all non-zero candidates to 0 during min / x normalization.
    const positiveValues = numericValues.filter((value) => value > 0);
    return positiveValues.length ? Math.min(...positiveValues) : 0;
  }

  return numericValues.reduce((max, value) => Math.max(max, value), 0);
}

/**
 * Normalize a single criterion value for benefit or cost criteria.
 * Guards against division by zero.
 *
 * @param {number} rawValue
 * @param {number} extremum
 * @param {"benefit" | "cost"} type
 * @returns {number}
 */
function normalizeCriterionValue(rawValue, extremum, type) {
  const value = Number.isFinite(rawValue) ? rawValue : 0;

  if (type === "cost") {
    if (extremum <= 0) return 0;
    return value <= 0 ? 1 : extremum / value;
  }

  return extremum <= 0 ? 0 : value / extremum;
}

/**
 * Run data-agnostic Simple Additive Weighting (SAW) scoring and ranking.
 *
 * @param {Array<{ id: string | number, values: Record<string, number> }>} candidates
 * @param {Array<{ id: string, label?: string, type: "benefit" | "cost", weight: number }>} criteria
 * @param {{ tieBreakerId?: string | null, tieBreakerOrder?: "asc" | "desc" }} [options]
 * @returns {{
 *   totalWeight: number,
 *   isValidWeight: boolean,
 *   candidateCount: number,
 *   rank: Array<{ id: string | number, values: Record<string, number>, skor: number }>
 * }}
 */
export function calculateSAW(
  candidates,
  criteria,
  { tieBreakerId = null, tieBreakerOrder = "desc" } = {}
) {
  const { total, valid, normalizedWeights } = validateWeights(
    criteria.map((criterion) => criterion.weight)
  );

  if (!candidates.length) {
    return {
      totalWeight: total,
      isValidWeight: valid,
      candidateCount: 0,
      rank: [],
    };
  }

  const extrema = criteria.map((criterion) =>
    computeCriterionExtremum(candidates, criterion)
  );

  const scored = candidates.map((candidate) => {
    const score = criteria.reduce((acc, criterion, index) => {
      const normalized = normalizeCriterionValue(
        Number(candidate.values[criterion.id]),
        extrema[index],
        criterion.type
      );
      return acc + normalizedWeights[index] * normalized;
    }, 0);

    return {
      id: candidate.id,
      values: candidate.values,
      skor: score,
    };
  });

  const rank = valid
    ? scored.sort((a, b) => {
        const diff = b.skor - a.skor;
        if (diff !== 0) return diff;
        if (!tieBreakerId) return 0;
        const aVal = Number(a.values[tieBreakerId]) || 0;
        const bVal = Number(b.values[tieBreakerId]) || 0;
        return tieBreakerOrder === "asc" ? aVal - bVal : bVal - aVal;
      })
    : [];

  return {
    totalWeight: total,
    isValidWeight: valid,
    candidateCount: candidates.length,
    rank,
  };
}
