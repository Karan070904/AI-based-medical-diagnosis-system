// Trains one logistic regression per disease and writes it to backend/models/<disease>.json.
//   npm run train                      public research datasets (needs internet)
//   npm run train -- --source=csv      your own files in data-plugins/input/
//
// Reported scores come from 5-fold cross-validation repeated 5 times: every record is
// scored only by models that did not train on it. The shipped model then uses all records.
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { isMissing, probability } from '../shared/score.js';
import { atThreshold, THRESHOLD } from '../shared/metrics.js';

const FOLDS = 5;
const REPEATS = 5;
const L2 = 0.1;
const STEPS = 2000;
const RATE = 0.5;
// The Pima dataset writes 0 where a measurement was not taken.
const ZERO_IS_MISSING = { diabetes: ['glucose', 'bmi', 'bloodPressure', 'skinThickness', 'insulin'] };

const catalog = JSON.parse(await readFile(new URL('../backend/catalog.json', import.meta.url), 'utf8'));
// Any .mjs file in data-plugins/sources/ is a data source.
const { values: args } = parseArgs({ options: { source: { type: 'string', default: 'public' } } });
const source = (await import(new URL(`../data-plugins/sources/${args.source}.mjs`, import.meta.url))).default;
const available = await source.diseases();
if (!available.length) throw new Error(`Source "${args.source}" has no data`);
const sigmoid = (z) => 1 / (1 + Math.exp(-z));
const round = (x) => Number(x.toPrecision(6));

let seed = 1;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
function shuffle(items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const stats = (column) => {
  const mean = column.reduce((s, v) => s + v, 0) / column.length;
  const sd = Math.sqrt(column.reduce((s, v) => s + (v - mean) ** 2, 0) / column.length) || 1;
  return { mean, sd };
};

/** Learns medians, scaling and weights from the given rows only. */
function fit(rows, fields, zeroFields) {
  const columns = [];
  const inputs = fields.map((field) => {
    if (field.type === 'select') {
      const levels = field.options.map((value) => {
        const column = rows.map((r) => (r.values[field.name] === value ? 1 : 0));
        const level = { value, ...stats(column), weight: 0 };
        columns.push({ target: level, column });
        return level;
      });
      return { name: field.name, kind: 'category', levels };
    }
    const input = { name: field.name, kind: 'number', ...(zeroFields.includes(field.name) && { zeroIsMissing: true }) };
    const known = rows.map((r) => r.values[field.name]).filter((v) => !isMissing(input, v)).sort((a, b) => a - b);
    const median = known[Math.floor(known.length / 2)];
    const column = rows.map((r) => (isMissing(input, r.values[field.name]) ? median : r.values[field.name]));
    Object.assign(input, stats(column), { weight: 0, median, min: known[0], max: known[known.length - 1] });
    columns.push({ target: input, column });
    return input;
  });

  const X = rows.map((_, i) => columns.map((c) => (c.column[i] - c.target.mean) / c.target.sd));
  const y = rows.map((r) => r.y);
  const w = new Array(columns.length).fill(0);
  let intercept = 0;
  for (let step = 0; step < STEPS; step++) {
    const gradient = w.map((v) => L2 * v);
    let interceptGradient = 0;
    for (let i = 0; i < X.length; i++) {
      let z = intercept;
      for (let j = 0; j < w.length; j++) z += X[i][j] * w[j];
      const error = sigmoid(z) - y[i];
      interceptGradient += error;
      for (let j = 0; j < w.length; j++) gradient[j] += error * X[i][j];
    }
    for (let j = 0; j < w.length; j++) w[j] -= (RATE * gradient[j]) / X.length;
    intercept -= (RATE * interceptGradient) / X.length;
  }
  columns.forEach((c, j) => (c.target.weight = w[j]));
  return { intercept, inputs };
}

function crossValidate(rows, fields, zeroFields) {
  const totals = new Array(rows.length).fill(0);
  for (let repeat = 0; repeat < REPEATS; repeat++) {
    const fold = new Array(rows.length);
    for (const outcome of [0, 1]) {
      shuffle(rows.map((_, i) => i).filter((i) => rows[i].y === outcome)).forEach((i, n) => (fold[i] = n % FOLDS));
    }
    for (let k = 0; k < FOLDS; k++) {
      const model = fit(rows.filter((_, i) => fold[i] !== k), fields, zeroFields);
      rows.forEach((row, i) => {
        if (fold[i] === k) totals[i] += probability(model, row.values) / REPEATS;
      });
    }
  }
  return rows.map((row, i) => [Number(totals[i].toFixed(4)), row.y]);
}

/** Chance that a random positive record scores above a random negative one. */
function areaUnderCurve(scores) {
  const positive = scores.filter(([, y]) => y).map(([p]) => p);
  const negative = scores.filter(([, y]) => !y).map(([p]) => p);
  let wins = 0;
  for (const p of positive) for (const n of negative) wins += p > n ? 1 : p === n ? 0.5 : 0;
  return wins / (positive.length * negative.length);
}

for (const disease of catalog.filter((d) => available.includes(d.disease_type))) {
  const id = disease.disease_type;
  const fields = disease.input_fields.fields;
  const zeroFields = ZERO_IS_MISSING[id] ?? [];
  const records = await source.fetch(id);
  const rows = records.map((r) => ({ values: r.values, y: r.label === disease.outcome.datasetLabel ? 1 : 0 }));

  const positives = rows.filter((r) => r.y).length;
  // Cross-validation needs both outcomes in every fold.
  if (positives < FOLDS || rows.length - positives < FOLDS) {
    throw new Error(`${id}: need ${FOLDS}+ records of each outcome; positives are labelled "${disease.outcome.datasetLabel}"`);
  }

  seed = 1;
  const scores = crossValidate(rows, fields, zeroFields);
  const model = fit(rows, fields, zeroFields);
  const auc = areaUnderCurve(scores);

  const inputs = model.inputs.map((input) =>
    input.kind === 'number'
      ? { ...input, mean: round(input.mean), sd: round(input.sd), weight: round(input.weight) }
      : { ...input, levels: input.levels.map((l) => ({ value: l.value, mean: round(l.mean), sd: round(l.sd), weight: round(l.weight) })) },
  );
  const output = {
    dataset: source.label(id),
    intercept: round(model.intercept),
    inputs,
    evaluation: { records: rows.length, positives, auc: round(auc), scores },
  };
  await writeFile(new URL(`../backend/models/${id}.json`, import.meta.url), JSON.stringify(output) + '\n');

  const m = atThreshold(scores, THRESHOLD);
  const pct = (x) => `${(100 * x).toFixed(1)}%`;
  console.log(
    `${id.padEnd(14)} n=${rows.length} accuracy=${pct(m.accuracy)} (baseline ${pct(m.baseline)}) ` +
      `sensitivity=${pct(m.sensitivity)} specificity=${pct(m.specificity)} auc=${auc.toFixed(3)} missed=${m.fn} falseAlarms=${m.fp}`,
  );
}
