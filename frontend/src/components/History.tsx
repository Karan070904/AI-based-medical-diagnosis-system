import { useEffect, useState } from 'react';
import type { ModelSummary, SavedPrediction } from '../../../shared/types';
import { api } from '../api';
import { estimate } from './quality';
import XrayPicture from './XrayPicture';

export default function History({ models }: { models: ModelSummary[] }) {
  const [items, setItems] = useState<SavedPrediction[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    api.history().then(setItems, (e: Error) => setError(e.message));
  }, []);

  const run = async (action: () => Promise<void>, next: (all: SavedPrediction[]) => SavedPrediction[]) => {
    try {
      await action();
      setItems((all) => all && next(all));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
    setConfirming(false);
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Saved predictions</h1>
      <p className="mt-2 text-stone-600">
        Only this browser can see these. Clearing its cookies loses access to them.
      </p>

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {error}
        </p>
      )}
      {items === null && !error && <p className="mt-8 text-stone-500">Loading…</p>}
      {items?.length === 0 && <p className="mt-8 text-stone-600">Nothing saved yet.</p>}

      <ul className="mt-8 space-y-3">
        {items?.map((item) => {
          const model = models.find((m) => m.disease_type === item.disease_type);
          const when = new Date(item.created_at).toLocaleString();
          const name = item.disease_type === 'chest_xray' ? 'Lung X-ray' : (model?.name ?? item.disease_type);
          return (
            <li key={item.id} className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-semibold">{name}</h2>
                <time dateTime={item.created_at} className="text-xs text-stone-500">
                  {when}
                </time>
              </div>
              <p className="mt-1 text-lg">
                {!item.image && (
                  <>
                    <span className="font-semibold tabular-nums">{estimate(item.confidence)}%</span> ·{' '}
                  </>
                )}
                {item.prediction_result}
              </p>
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer text-stone-600">
                  {item.image ? 'Image and scores' : 'Values entered'}
                </summary>
                {item.image ? (
                  <div className="mt-2 grid gap-4 sm:grid-cols-[14rem_1fr]">
                    <XrayPicture
                      pixels={item.image}
                      box={item.findings?.find((f) => f.box)?.box}
                      label={item.findings?.find((f) => f.box)?.condition}
                    />
                    <dl>
                      {item.findings?.slice(0, 6).map((f) => (
                        <div key={f.condition} className="flex justify-between border-b border-stone-100 py-1">
                          <dt className="text-stone-600">{f.condition}</dt>
                          <dd className="tabular-nums">{f.score}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ) : (
                  <dl className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                    {model?.input_fields.fields.map((f) => (
                      <div key={f.name} className="flex justify-between gap-3 border-b border-stone-100 py-1">
                        <dt className="text-stone-600">{f.label}</dt>
                        <dd className="tabular-nums">{item.input_data[f.name]}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </details>
              <button
                type="button"
                onClick={() => run(() => api.remove(item.id), (all) => all.filter((x) => x.id !== item.id))}
                aria-label={`Delete the ${name} result from ${when}`}
                className="mt-3 text-xs font-medium text-red-700 underline underline-offset-4"
              >
                Delete
              </button>
            </li>
          );
        })}
      </ul>

      {items && items.length > 0 && (
        <button
          type="button"
          onClick={() => (confirming ? run(api.clear, () => []) : setConfirming(true))}
          className="mt-6 rounded-full border border-red-300 px-4 py-2 text-sm font-medium text-red-700"
        >
          {confirming ? 'Press again to delete everything' : 'Delete all'}
        </button>
      )}
    </main>
  );
}
