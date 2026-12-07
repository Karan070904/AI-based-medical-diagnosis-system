// Loads the trained models and answers questions about them. Nothing here knows about HTTP.
import { readFileSync } from 'node:fs';
import { contribution, isMissing, probability } from '../../shared/score.js';
import type { Model } from '../../shared/score.js';
import { THRESHOLD } from '../../shared/metrics.js';
import type { DiseaseInfo, Estimate, InputData, ModelSummary } from '../../shared/types.ts';

const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')) as T;

const catalog = read<DiseaseInfo[]>('../catalog.json');
const entries = new Map(
  catalog.map((info) => [info.disease_type as string, { info, model: read<Model>(`../models/${info.disease_type}.json`) }]),
);

export const hasModel = (type: string) => entries.has(type);

function entry(type: string) {
  const found = entries.get(type);
  if (!found) throw new Error(`No model for ${type}`);
  return found;
}

export const summaries: ModelSummary[] = catalog.map((info) => {
  const { model } = entry(info.disease_type);
  const ranges: ModelSummary['ranges'] = {};
  for (const input of model.inputs) {
    if (input.kind === 'number') ranges[input.name] = { min: input.min, max: input.max, median: input.median };
  }
  return { ...info, dataset: model.dataset, ranges, evaluation: model.evaluation };
});

/** Returns the cleaned values, or a message saying what is wrong with the request. */
export function validate(type: string, body: unknown): { values: InputData } | { error: string } {
  const { fields } = entry(type).info.input_fields;
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return { error: 'values must be an object' };

  const given = body as Record<string, unknown>;
  const unknown = Object.keys(given).find((name) => !fields.some((f) => f.name === name));
  if (unknown !== undefined) return { error: `Unknown field "${unknown.slice(0, 40)}"` };

  const values: InputData = {};
  for (const field of fields) {
    const value = given[field.name];
    if (field.type === 'select') {
      if (typeof value !== 'string' || !field.options?.includes(value)) {
        return { error: `${field.label} must be one of: ${field.options?.join(', ')}` };
      }
    } else if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1_000_000) {
      // Every measurement here is zero or more; the upper bound only stops nonsense.
      return { error: `${field.label} must be a number of 0 or more` };
    }
    values[field.name] = value as string | number;
  }
  return { values };
}

export function estimate(type: string, values: InputData): Estimate {
  const { info, model } = entry(type);
  const label = (name: string) => info.input_fields.fields.find((f) => f.name === name)?.label ?? name;
  const outOfRange: string[] = [];
  const missing: string[] = [];

  const factors = model.inputs.map((input) => {
    const value = values[input.name];
    const absent = input.kind === 'number' && isMissing(input, value);
    if (absent) missing.push(label(input.name));
    else if (input.kind === 'number' && (Number(value) < input.min || Number(value) > input.max)) {
      outOfRange.push(`${label(input.name)} (training data covers ${input.min} to ${input.max})`);
    }
    return {
      name: input.name,
      label: label(input.name),
      value: absent ? 'not measured' : String(value),
      effect: contribution(input, value),
    };
  });
  factors.sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));

  const p = probability(model, values);
  const flagged = p >= THRESHOLD;
  return {
    probability: Math.round(p * 1000) / 10,
    flagged,
    result: flagged ? info.outcome.flagged : info.outcome.clear,
    factors,
    outOfRange,
    missing,
  };
}
