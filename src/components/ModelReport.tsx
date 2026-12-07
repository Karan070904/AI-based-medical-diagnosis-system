import { useState } from 'react';
import type { DiseaseInfo } from '../lib/supabase';
import { getModel } from '../models';
import { atThreshold } from '../models/metrics.js';
import ScoreChart from './ScoreChart';
import { percent } from './quality';

export default function ModelReport({ disease }: { disease: DiseaseInfo }) {
  const { evaluation, dataset } = getModel(disease.disease_type);
  const [threshold, setThreshold] = useState(50);
  const m = atThreshold(evaluation.scores, threshold / 100);

  const stats = [
    { label: 'Accuracy', value: percent(m.accuracy, 1), note: `Guessing the common answer: ${percent(m.baseline, 1)}` },
    { label: 'Sensitivity', value: percent(m.sensitivity, 1), note: 'Share of real cases caught' },
    { label: 'Specificity', value: percent(m.specificity, 1), note: 'Share of healthy records cleared' },
    { label: 'ROC AUC', value: evaluation.auc.toFixed(3), note: '0.5 is a coin toss, 1 is perfect' },
  ];

  const cells = [
    [
      { name: 'Caught', count: m.tp },
      { name: 'Missed', count: m.fn },
    ],
    [
      { name: 'False alarm', count: m.fp },
      { name: 'Correctly cleared', count: m.tn },
    ],
  ];

  return (
    <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8">
      <h2 className="flex items-baseline gap-3 text-xl font-semibold tracking-tight">
        <span className="text-sm tabular-nums text-stone-400">03</span>
        How far to trust it
      </h2>
      <p className="mt-1 max-w-2xl text-sm text-stone-600">
        {dataset}, {evaluation.records} records. Each one was scored by a model that did not train on it (5-fold
        cross-validation).
      </p>

      <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="border-t border-stone-300 pt-3">
            <dt className="text-sm text-stone-600">{s.label}</dt>
            <dd className="text-3xl font-semibold tracking-tight">{s.value}</dd>
            <dd className="mt-1 text-xs text-stone-500">{s.note}</dd>
          </div>
        ))}
      </dl>

      <label htmlFor="threshold" className="mt-10 block text-sm font-semibold">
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
        className="mt-2 w-full accent-stone-900"
      />
      <p className="text-xs text-stone-500">
        Lower it to miss fewer cases at the price of more false alarms. Estimates above use 50%.
      </p>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_20rem]">
        <ScoreChart scores={evaluation.scores} threshold={threshold / 100} />
        <table className="self-start text-sm">
          <thead className="text-xs text-stone-500">
            <tr>
              <th />
              <th className="pb-2 font-medium">Flagged</th>
              <th className="pb-2 font-medium">Not flagged</th>
            </tr>
          </thead>
          <tbody>
            {cells.map((row, i) => (
              <tr key={i} className="border-t border-stone-200">
                <th scope="row" className="py-3 pr-2 text-left text-xs font-medium text-stone-500">
                  {i === 0 ? 'Has it' : 'Does not'}
                </th>
                {/* Flagged is always the first column. */}
                {row.map((cell) => (
                  <td key={cell.name} className="py-3 text-center">
                    <span className="block text-2xl font-semibold tabular-nums">{cell.count}</span>
                    <span className="text-xs text-stone-500">{cell.name}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
