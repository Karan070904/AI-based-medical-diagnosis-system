import { useState } from 'react';
import type { DiseaseInfo } from '../lib/supabase';
import type { InputData } from '../data/types';
import { getModel } from '../models';
import { predict } from '../models/predict';
import EstimatePanel from './EstimatePanel';
import Field from './Field';
import ModelReport from './ModelReport';
import { estimate } from './quality';

export default function Workspace({ disease }: { disease: DiseaseInfo }) {
  const [values, setValues] = useState<InputData>({});
  const { fields } = disease.input_fields;
  const inputs = getModel(disease.disease_type).inputs;
  const groups = [...new Set(fields.map((f) => f.group ?? 'Inputs'))];
  const filled = fields.filter((f) => values[f.name] !== undefined && values[f.name] !== '').length;
  const headline = filled === fields.length ? predict(disease.disease_type, values) : null;

  const change = (name: string, value: string | number) => setValues((v) => ({ ...v, [name]: value }));

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{disease.name}</h1>
      <p className="mt-2 text-stone-600">{disease.description}</p>
      <p className="mt-1 max-w-2xl text-sm text-stone-500">{disease.population}</p>

      <div className="mt-8 grid items-start gap-4 lg:grid-cols-[1fr_24rem]">
        <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-baseline gap-3 text-xl font-semibold tracking-tight">
              <span className="text-sm tabular-nums text-stone-400">01</span>
              The record
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="mr-1 whitespace-nowrap tabular-nums text-stone-500">
                {filled} of {fields.length} filled
              </span>
              <button
                type="button"
                onClick={() => setValues({})}
                className="rounded-full border border-stone-300 px-4 py-2 font-medium hover:border-stone-900"
              >
                Clear
              </button>
            </div>
          </div>

          {groups.map((group) => (
            <fieldset key={group} className="mt-8">
              <legend className="mb-3 w-full border-b border-stone-200 pb-2 text-sm font-semibold text-stone-500">
                {group}
              </legend>
              <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                {fields
                  .filter((f) => (f.group ?? 'Inputs') === group)
                  .map((field) => (
                    <Field
                      key={field.name}
                      field={field}
                      input={inputs.find((m) => m.name === field.name)}
                      value={values[field.name]}
                      onChange={(value) => change(field.name, value)}
                    />
                  ))}
              </div>
            </fieldset>
          ))}
        </section>

        <aside
          id="estimate"
          className="scroll-mt-24 rounded-3xl border border-stone-900 bg-white p-6 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto"
        >
          <h2 className="mb-4 flex items-baseline gap-3 text-xl font-semibold tracking-tight">
            <span className="text-sm tabular-nums text-stone-400">02</span>
            The estimate
          </h2>
          <EstimatePanel disease={disease} values={values} remaining={fields.length - filled} />
        </aside>
      </div>

      <div className="mt-4">
        <ModelReport disease={disease} />
      </div>

      {/* On narrow screens the estimate sits below the form, so keep its headline in view. */}
      {headline && (
        <button
          type="button"
          onClick={() => document.getElementById('estimate')?.scrollIntoView()}
          className="sticky bottom-3 mt-4 flex w-full items-center justify-between rounded-full bg-stone-900 px-5 py-3 text-sm text-white shadow-lg lg:hidden"
        >
          <span className="font-semibold">
            {estimate(headline.confidence)}% · {headline.prediction_result}
          </span>
          <span className="underline underline-offset-4">See why</span>
        </button>
      )}
    </main>
  );
}
