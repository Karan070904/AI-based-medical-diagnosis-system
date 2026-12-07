/** Counts and rates for [probability, actual] pairs at a decision threshold. */
export function atThreshold(scores, threshold) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  for (const [p, actual] of scores) {
    if (p >= threshold) actual ? tp++ : fp++;
    else actual ? fn++ : tn++;
  }
  const ratio = (a, b) => (b ? a / b : 0);
  return {
    tp, fp, tn, fn,
    accuracy: ratio(tp + tn, scores.length),
    sensitivity: ratio(tp, tp + fn),
    specificity: ratio(tn, tn + fp),
    precision: ratio(tp, tp + fp),
    baseline: ratio(Math.max(tp + fn, tn + fp), scores.length),
  };
}

/** A record is flagged from this probability up. */
export const THRESHOLD = 0.5;
