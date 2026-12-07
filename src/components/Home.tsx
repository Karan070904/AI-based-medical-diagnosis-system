import { ArrowUpRight } from 'lucide-react';
import type { DiseaseInfo } from '../lib/supabase';
import { percent, summarise } from './quality';

const steps = [
  ['Enter test results', 'Type the values or drag the sliders. The estimate appears once every field is filled.'],
  ['See what moved it', 'Every estimate lists the inputs that pushed it up or down, and by how much.'],
  ['Check the misses', 'Each model reports the cases it missed and the false alarms it raised.'],
];

export default function Home({ diseases }: { diseases: DiseaseInfo[] }) {
  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="py-14 sm:py-20">
        <h1 className="max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
          Disease risk models <span className="block text-stone-400">that show their work.</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-stone-600">
          Four small models trained on public medical datasets, running in your browser. Some are good, one is not,
          and the app tells you which.
        </p>
      </section>

      <section aria-label="Models" className="grid gap-4 sm:grid-cols-2">
        {diseases.map((disease, i) => {
          const s = summarise(disease.disease_type);
          return (
            <a
              key={disease.id}
              href={`#/${disease.disease_type}`}
              className="group rounded-3xl border border-stone-200 bg-white p-6 transition hover:-translate-y-0.5 hover:border-stone-900 sm:p-8"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm tabular-nums text-stone-400">0{i + 1}</span>
                <span className={`rounded-full border px-3 py-1 text-xs font-medium ${s.verdict.style}`}>
                  {s.verdict.label}
                </span>
              </div>
              <h2 className="mt-6 flex items-center gap-2 text-2xl font-semibold tracking-tight">
                {disease.name}
                <ArrowUpRight className="h-5 w-5 text-stone-400 transition group-hover:text-stone-900" />
              </h2>
              <p className="mt-1 text-sm text-stone-600">{disease.description}</p>

              <p className="mt-8 text-5xl font-semibold tracking-tight">{percent(s.accuracy)}</p>
              <p className="text-sm text-stone-600">accuracy on records it had not seen</p>
              <div className="relative mt-3 h-2 rounded-full bg-stone-100">
                <div className="h-2 rounded-full bg-stone-900" style={{ width: percent(s.accuracy, 1) }} />
                <div
                  className="absolute -top-1 h-4 w-0.5 bg-amber-500"
                  style={{ left: percent(s.baseline, 1) }}
                />
              </div>
              <p className="mt-3 text-xs text-stone-500">
                <span className="mr-1 inline-block h-3 w-0.5 bg-amber-500 align-middle" />
                Guessing the common answer: {percent(s.baseline)}
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Catches {percent(s.sensitivity)} of cases · {s.records} records
              </p>
            </a>
          );
        })}
      </section>

      <section className="grid gap-8 py-16 sm:grid-cols-3">
        {steps.map(([title, text], i) => (
          <div key={title} className="border-t border-stone-300 pt-4">
            <p className="text-sm tabular-nums text-stone-400">0{i + 1}</p>
            <h3 className="mt-2 font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-stone-600">{text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
