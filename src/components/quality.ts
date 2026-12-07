import type { DiseaseType } from '../lib/supabase';
import { getModel } from '../models';
import { atThreshold } from '../models/metrics.js';
import { THRESHOLD } from '../models/predict';

export const percent = (x: number, digits = 0) => `${(100 * x).toFixed(digits)}%`;

/** A model is never certain, so the ends are shown as bounds instead of 0 or 100. */
export const estimate = (p: number) => (p >= 99.5 ? '>99' : p < 0.5 ? '<1' : String(Math.round(p)));

/** Cross-validated performance of a model, with a one-word verdict a visitor can act on. */
export function summarise(diseaseType: DiseaseType) {
  const { evaluation } = getModel(diseaseType);
  const metrics = atThreshold(evaluation.scores, THRESHOLD);
  const verdict =
    metrics.accuracy - metrics.baseline < 0.05
      ? { label: 'Weak', style: 'border-amber-300 bg-amber-50 text-amber-900' }
      : evaluation.auc >= 0.95
        ? { label: 'Strong', style: 'border-emerald-300 bg-emerald-50 text-emerald-900' }
        : { label: 'Moderate', style: 'border-stone-300 bg-stone-100 text-stone-700' };
  return { ...metrics, auc: evaluation.auc, records: evaluation.records, verdict };
}
