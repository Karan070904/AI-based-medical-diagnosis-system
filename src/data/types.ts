import type { DiseaseInfo, DiseaseType, Prediction } from '../lib/supabase';
import type { AnalysisResult } from '../../supabase/functions/analyze-xray/analyze';

export type InputData = Record<string, string | number>;

/**
 * The contract every data source implements. To plug in your own backend,
 * add a file in ./providers whose default export satisfies this interface.
 */
export interface DataProvider {
  id: string;
  /** Shown in the banner at the top of the app. */
  label: string;
  /** When several providers are available, the highest priority wins. */
  priority: number;
  /** True if predictions are stored somewhere. */
  persists: boolean;
  /** False when the provider is missing its configuration. */
  isAvailable(): boolean;
  getDiseases(): Promise<DiseaseInfo[]>;
  createPrediction(diseaseType: DiseaseType, input: InputData): Promise<Prediction>;
  analyzeImage(file: File): Promise<AnalysisResult>;
}
