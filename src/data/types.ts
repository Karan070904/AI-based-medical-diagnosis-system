import type { DiseaseInfo, Prediction } from '../lib/supabase';

export type InputData = Record<string, string | number>;

/**
 * The contract every data source implements. To plug in your own backend,
 * add a file in ./providers whose default export satisfies this interface.
 * Predictions are always computed in the browser; a provider only supplies
 * the form definitions and, optionally, somewhere to save results.
 */
export interface DataProvider {
  id: string;
  /** Shown in the footer. */
  label: string;
  /** When several providers are available, the highest priority wins. */
  priority: number;
  /** False when the provider is missing its configuration. */
  isAvailable(): boolean;
  getDiseases(): Promise<DiseaseInfo[]>;
  /** Leave out if nothing is stored; the Save button is then hidden. */
  savePrediction?(prediction: Prediction): Promise<void>;
}
