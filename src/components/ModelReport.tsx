import { useState } from 'react';
import type { DiseaseInfo } from '../lib/supabase';
import { getModel } from '../models';
import { atThreshold } from '../models/metrics.js';

const pct = (x: number) => `${(100 * x).toFixed(1)}%`;

export default function ModelReport({ disease }: { disease: DiseaseInfo }) {
  const { evaluation, dataset } = getModel(disease.disease_type);
  const [threshold, setThreshold] = useState(50);
  const m = atThreshold(evaluation.scores, threshold / 100);

  const stats = [
    { label: 'Accuracy', value: pct(m.accuracy), note: `Always guessing the common answer: ${pct(m.baseline)}` },
    { label: 'Sensitivity', value: pct(m.sensitivity), note: `${m.fn} of ${m.tp + m.fn} real cases missed` },
    { label: 'Specificity', value: pct(m.specificity), note: `${m.fp} of ${m.fp + m.tn} healthy flagged` },
    { label: 'ROC AUC', value: evaluation.auc.toFixed(3), note: '0.5 is a coin toss, 1 is perfect' },
  ];

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
      <h3 className="text-xl font-bold text-gray-900 mb-1">How good is this model?</h3>
      <p className="text-sm text-gray-600 mb-6">
        {dataset}, {evaluation.records} records. Each record was scored by a model that did not train on it
        (5-fold cross-validation).
      </p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-gray-200 p-4">
            <p className="text-sm text-gray-600">{s.label}</p>
            <p className="text-2xl font-bold text-gray-900">{s.value}</p>
            <p className="text-xs text-gray-500 mt-1">{s.note}</p>
          </div>
        ))}
      </div>

      <label className="block text-sm font-semibold text-gray-700 mb-1" htmlFor="threshold">
        Flag a record when the probability is at least {threshold}%
      </label>
      <input
        id="threshold"
        type="range"
        min={5}
        max={95}
        step={5}
        value={threshold}
        onChange={(e) => setThreshold(Number(e.target.value))}
        className="w-full accent-blue-600"
      />
      <p className="text-xs text-gray-500">
        Lower it to miss fewer cases at the price of more false alarms. Predictions in this app use 50%.
      </p>
    </section>
  );
}
