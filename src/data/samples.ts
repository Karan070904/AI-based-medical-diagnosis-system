// Optional sample records written by `npm run data:fetch`.
// If public/sample-data is deleted, the app simply hides the sample button.
import type { InputData } from './types';

export interface SampleSet {
  source: string;
  records: { values: InputData; label: string }[];
}

export async function loadSamples(diseaseType: string): Promise<SampleSet | null> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}sample-data/${diseaseType}.json`);
    if (!response.ok) return null;
    const set = (await response.json()) as SampleSet;
    return set.records?.length ? set : null;
  } catch {
    return null;
  }
}
