import { useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { DiseaseInfo } from '../lib/supabase';
import type { InputData } from '../data/types';
import { explain, predict, THRESHOLD } from '../models/predict';
import { canSave, savePrediction } from '../services/diseaseService';
import { estimate } from './quality';

const RAISES = '#e34948';
const LOWERS = '#2a78d6';

interface Props {
  disease: DiseaseInfo;
  values: InputData;
  remaining: number;
}

export default function EstimatePanel({ disease, values, remaining }: Props) {
  const [showAll, setShowAll] = useState(false);
  const [saved, setSaved] = useState<{ values: InputData; state: 'saving' | 'saved' | 'failed' } | null>(null);

  if (remaining > 0) {
    return (
      <div>
        <p className="text-6xl font-semibold tracking-tight text-stone-300">––%</p>
        <p className="mt-3 text-sm text-stone-600">
          Fill in {remaining} more {remaining === 1 ? 'value' : 'values'}, or load a sample record, to see an estimate.
        </p>
      </div>
    );
  }

  const result = predict(disease.disease_type, values);
  const { factors, outOfRange, missing } = explain(disease.disease_type, values);
  const flagged = result.confidence >= THRESHOLD * 100;
  const largest = Math.max(...factors.map((f) => Math.abs(f.effect)), 0.001);
  // A save status belongs to the values it was made from.
  const saveState = saved?.values === values ? saved.state : null;

  const save = async () => {
    setSaved({ values, state: 'saving' });
    try {
      await savePrediction(result);
      setSaved({ values, state: 'saved' });
    } catch (error) {
      console.error('Could not save prediction:', error);
      setSaved({ values, state: 'failed' });
    }
  };

  return (
    <div>
      <div aria-live="polite">
        <p className="text-7xl font-semibold tracking-tighter">
          {estimate(result.confidence)}
          <span className="text-3xl text-stone-400">%</span>
        </p>
        <p
          className={`mt-1 flex items-center gap-2 font-semibold ${flagged ? 'text-red-700' : 'text-emerald-700'}`}
        >
          {flagged ? <AlertTriangle className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
          {result.prediction_result}
        </p>
      </div>

      <div className="relative mt-4 h-2 rounded-full bg-stone-100">
        <div
          className="h-2 rounded-full transition-all"
          style={{ width: `${result.confidence}%`, background: flagged ? RAISES : LOWERS }}
        />
        <div className="absolute -top-1 left-1/2 h-4 w-px bg-stone-900" />
      </div>
      <p className="mt-2 text-center text-xs text-stone-500">flagged from {THRESHOLD * 100}%</p>

      {(outOfRange.length > 0 || missing.length > 0) && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
          {outOfRange.length > 0 && <p>Outside what the model has seen: {outOfRange.join('; ')}.</p>}
          {missing.length > 0 && <p>Treated as typical because not measured: {missing.join(', ')}.</p>}
        </div>
      )}

      <h3 className="mt-6 text-sm font-semibold">What moved this estimate</h3>
      <p className="mt-1 flex gap-4 text-xs text-stone-600">
        <span>
          <span className="mr-1 inline-block h-2 w-2 rounded-sm" style={{ background: LOWERS }} />
          lowers it
        </span>
        <span>
          <span className="mr-1 inline-block h-2 w-2 rounded-sm" style={{ background: RAISES }} />
          raises it
        </span>
      </p>
      <ul className="mt-3 space-y-3">
        {(showAll ? factors : factors.slice(0, 6)).map((f) => {
          const width = `${(Math.abs(f.effect) / largest) * 50}%`;
          const up = f.effect > 0;
          return (
            <li key={f.name} title={`${f.label}: ${up ? '+' : ''}${f.effect.toFixed(2)} log-odds`}>
              <div className="flex justify-between gap-2 text-xs">
                <span className="text-stone-700">{f.label}</span>
                <span className="shrink-0 tabular-nums text-stone-500">
                  {f.value} · {up ? '+' : ''}
                  {f.effect.toFixed(2)}
                </span>
              </div>
              <div className="relative mt-1 h-2">
                <div className="absolute left-1/2 h-2 w-px bg-stone-300" />
                <div
                  className={`absolute h-2 ${up ? 'rounded-r' : 'rounded-l'}`}
                  style={{
                    width,
                    background: up ? RAISES : LOWERS,
                    ...(up ? { left: '50%' } : { right: '50%' }),
                  }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      {factors.length > 6 && (
        <button
          type="button"
          onClick={() => setShowAll(!showAll)}
          className="mt-3 text-xs font-medium underline underline-offset-4"
        >
          {showAll ? 'Show fewer' : `Show all ${factors.length}`}
        </button>
      )}

      {canSave && (
        <button
          type="button"
          onClick={save}
          disabled={saveState === 'saving' || saveState === 'saved'}
          className="mt-5 w-full rounded-full bg-stone-900 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          {saveState === 'saved' ? 'Saved' : saveState === 'saving' ? 'Saving…' : 'Save this prediction'}
        </button>
      )}
      {saveState === 'failed' && <p className="mt-2 text-xs text-red-700">Saving failed. Try again.</p>}
    </div>
  );
}
