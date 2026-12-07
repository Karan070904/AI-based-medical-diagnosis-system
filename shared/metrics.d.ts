export function atThreshold(
  scores: [number, 0 | 1][],
  threshold: number,
): {
  tp: number;
  fp: number;
  tn: number;
  fn: number;
  accuracy: number;
  sensitivity: number;
  specificity: number;
  precision: number;
  baseline: number;
};
export const THRESHOLD: number;
