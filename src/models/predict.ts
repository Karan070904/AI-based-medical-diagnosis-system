import { catalog } from '../data/catalog';
import type { DiseaseType, Prediction } from '../lib/supabase';
import type { InputData } from '../data/types';
import { getModel } from './index';
import { contribution, isMissing, probability } from './score.js';

export const THRESHOLD = 0.5;

export function predict(diseaseType: DiseaseType, input: InputData): Prediction {
  const disease = catalog.find((d) => d.disease_type === diseaseType);
  if (!disease) throw new Error(`Unknown disease type ${diseaseType}`);
  const p = probability(getModel(diseaseType), input);
  return {
    id: crypto.randomUUID(),
    disease_type: diseaseType,
    input_data: input,
    prediction_result: p >= THRESHOLD ? disease.outcome.flagged : disease.outcome.clear,
    confidence: Math.round(p * 1000) / 10,
    created_at: new Date().toISOString(),
  };
}

/** Which inputs pushed the probability up or down, largest first, plus anything to be wary of. */
export function explain(diseaseType: DiseaseType, input: InputData) {
  const model = getModel(diseaseType);
  const fields = catalog.find((d) => d.disease_type === diseaseType)?.input_fields.fields ?? [];
  const label = (name: string) => fields.find((f) => f.name === name)?.label ?? name;
  const outOfRange: string[] = [];
  const missing: string[] = [];

  const factors = model.inputs.map((m) => {
    const value = input[m.name];
    if (m.kind === 'number') {
      if (isMissing(m, value)) missing.push(label(m.name));
      else if (Number(value) < m.min || Number(value) > m.max) {
        outOfRange.push(`${label(m.name)} (training data covers ${m.min} to ${m.max})`);
      }
    }
    return {
      name: m.name,
      label: label(m.name),
      value: m.kind === 'number' && isMissing(m, value) ? 'not measured' : String(value),
      effect: contribution(m, value),
    };
  });

  factors.sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));
  return { factors, outOfRange, missing };
}
