import type { FormField } from '../lib/supabase';
import type { ModelInput } from '../models/score.js';

interface Props {
  field: FormField;
  input?: ModelInput;
  value: string | number | undefined;
  onChange: (value: string | number) => void;
}

const decimals = (n: number) => String(n).split('.')[1]?.length ?? 0;

const box =
  'w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-base focus:border-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900';

export default function Field({ field, input, value, onChange }: Props) {
  const range = input?.kind === 'number' ? input : null;
  const empty = value === undefined || value === '';

  return (
    <div>
      <label htmlFor={field.name} className="mb-1 block text-sm font-medium text-stone-700">
        {field.label}
        {field.unit && <span className="ml-1 font-normal text-stone-400">{field.unit}</span>}
      </label>

      {field.type === 'select' ? (
        <select id={field.name} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={box}>
          <option value="">Select…</option>
          {field.options?.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={field.name}
          type="number"
          step="any"
          value={value ?? ''}
          placeholder={range ? `${range.min} – ${range.max}` : undefined}
          onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
          className={box}
        />
      )}

      {range && (
        <input
          type="range"
          aria-label={`${field.label} slider`}
          min={range.min}
          max={range.max}
          step={10 ** -Math.min(4, Math.max(decimals(range.min), decimals(range.max), decimals(range.median)))}
          value={empty ? range.median : value}
          onChange={(e) => onChange(Number(e.target.value))}
          className={`mt-2 block w-full accent-stone-900 ${empty ? 'opacity-30' : ''}`}
        />
      )}
      {field.hint && <p className="mt-1 text-xs text-stone-500">{field.hint}</p>}
    </div>
  );
}
