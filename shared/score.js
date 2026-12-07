// Scoring for a logistic regression model. Used by both the app and ml/train.mjs,
// so the model is evaluated with exactly the code that serves it.

export const isMissing = (input, value) =>
  value === undefined || value === '' || (input.zeroIsMissing === true && Number(value) === 0);

/**
 * How much one input moves the log-odds, compared with the average training record.
 * A missing number counts as the training median.
 */
export function contribution(input, value) {
  if (input.kind === 'number') {
    const x = isMissing(input, value) ? input.median : Number(value);
    return (input.weight * (x - input.mean)) / input.sd;
  }
  return input.levels.reduce((sum, l) => sum + (l.weight * ((value === l.value ? 1 : 0) - l.mean)) / l.sd, 0);
}

export function probability(model, values) {
  const z = model.inputs.reduce((sum, input) => sum + contribution(input, values[input.name]), model.intercept);
  return 1 / (1 + Math.exp(-z));
}
