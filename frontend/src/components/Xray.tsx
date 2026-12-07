import { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import type { XrayInfo, XrayResult } from '../../../shared/types';
import { api } from '../api';
import { readXray } from '../xrayImage';
import XrayPicture from './XrayPicture';

type SaveState = 'saving' | 'saved' | 'failed' | null;

export default function Xray() {
  const [info, setInfo] = useState<XrayInfo | null>(null);
  const [pixels, setPixels] = useState<string | null>(null);
  const [result, setResult] = useState<XrayResult | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>(null);

  useEffect(() => {
    api.xrayInfo().then(setInfo, (e: Error) => setError(e.message));
  }, []);

  const open = async (file: File | undefined) => {
    if (!file || busy) return;
    setBusy(true);
    setError(null);
    setResult(null);
    setPixels(null);
    setSaveState(null);
    try {
      const next = await readXray(file);
      setPixels(next);
      const analysis = await api.analyse(next);
      setResult(analysis);
      setSelected(analysis.findings.find((f) => f.box)?.condition ?? null);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };

  const save = async () => {
    if (!pixels) return;
    setSaveState('saving');
    try {
      await api.saveXray(pixels);
      setSaveState('saved');
    } catch (e) {
      console.error('Could not save the analysis:', e);
      setSaveState('failed');
    }
  };

  const shown = result?.findings.find((f) => f.condition === selected);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Lung X-ray</h1>
      <p className="mt-2 max-w-2xl text-stone-600">
        A pretrained neural network reads a frontal chest X-ray and scores {info?.conditions.length || ''} findings,
        including pneumonia, effusion and atelectasis.
      </p>
      <p className="mt-1 max-w-2xl text-sm text-stone-500">
        It will score any gray picture, chest or not, and has not been checked by this project against labelled
        X-rays.
      </p>

      {info && !info.available ? (
        <p role="alert" className="mt-8 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-900">
          The X-ray model is not installed on this server. Run <code>npm run xray:setup</code>, then restart it.
        </p>
      ) : (
        <div className="mt-8 grid items-start gap-4 lg:grid-cols-[1fr_26rem]">
          <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8">
            <h2 className="mb-4 flex items-baseline gap-3 text-xl font-semibold tracking-tight">
              <span className="text-sm tabular-nums text-stone-400">01</span>
              The image
            </h2>
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                open(e.dataTransfer.files[0]);
              }}
              className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-stone-300 p-6 text-center text-sm text-stone-600 focus-within:border-stone-900 hover:border-stone-900"
            >
              <Upload className="h-6 w-6" />
              <span className="font-medium text-stone-900">Choose a chest X-ray or drop it here</span>
              PNG or JPEG. Only a small gray copy leaves your device.
              <input
                type="file"
                accept="image/png,image/jpeg"
                className="sr-only"
                onChange={(e) => {
                  open(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>

            {pixels && (
              <div className="mx-auto mt-6 max-w-md">
                <XrayPicture pixels={pixels} box={shown?.box} label={shown?.condition} />
                <p className="mt-2 text-xs text-stone-500">
                  {shown?.box
                    ? `The box is roughly where the ${shown.condition} score came from. It is coarse, and not an outline of disease.`
                    : 'Choose a finding at or above 50 to see where its score came from.'}
                </p>
              </div>
            )}
          </section>

          <aside className="rounded-3xl border border-stone-900 bg-white p-6">
            <h2 className="mb-4 flex items-baseline gap-3 text-xl font-semibold tracking-tight">
              <span className="text-sm tabular-nums text-stone-400">02</span>
              The findings
            </h2>

            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
            {!result && !error && (
              <p role="status" className="text-sm text-stone-600">
                {busy ? 'Reading the image…' : 'Add an image to see the scores.'}
              </p>
            )}

            {result && (
              <>
                <ul className="space-y-2 text-sm">
                  {result.notes.map((note) => (
                    <li key={note} className="text-stone-700">
                      {note}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 flex justify-between text-xs text-stone-500">
                  <span>Score, 50 is the decision point</span>
                  <span>Published AUC</span>
                </p>
                <ul className="mt-1">
                  {result.findings.map((f) => (
                    <li key={f.condition}>
                      <button
                        type="button"
                        disabled={!f.box}
                        aria-pressed={f.condition === selected}
                        onClick={() => setSelected(f.condition)}
                        className={`w-full rounded-lg px-2 py-1.5 text-left text-xs enabled:hover:bg-stone-100 ${
                          f.condition === selected ? 'bg-stone-100' : ''
                        }`}
                      >
                        <span className="flex justify-between gap-2">
                          <span className={f.score >= 50 ? 'font-semibold' : 'text-stone-600'}>
                            {f.condition} <span className="tabular-nums">{f.score}</span>
                          </span>
                          <span className="tabular-nums text-stone-500">{f.auc?.toFixed(2) ?? 'none'}</span>
                        </span>
                        <span className="relative mt-1 block h-1.5 rounded-full bg-stone-200">
                          <span
                            className="block h-1.5 rounded-full"
                            style={{ width: `${f.score}%`, background: f.score >= 50 ? '#e34948' : '#2a78d6' }}
                          />
                          <span className="absolute -top-0.5 left-1/2 h-2.5 w-px bg-stone-900" />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-stone-500">
                  AUC: 0.5 is a coin toss, 1 is perfect. Figures are the model authors' on NIH ChestX-ray14. Analysed in{' '}
                  {(result.milliseconds / 1000).toFixed(1)} s.
                </p>
                <button
                  type="button"
                  onClick={save}
                  disabled={saveState === 'saving' || saveState === 'saved'}
                  className="mt-4 w-full rounded-full bg-stone-900 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saveState === 'saved' ? 'Saved' : saveState === 'saving' ? 'Saving…' : 'Save this analysis'}
                </button>
                {saveState === 'saved' && (
                  <a href="#/history" className="mt-2 block text-center text-xs font-medium underline underline-offset-4">
                    See saved predictions
                  </a>
                )}
                {saveState === 'failed' && <p className="mt-2 text-xs text-red-700">Saving failed. Try again.</p>}
              </>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}
