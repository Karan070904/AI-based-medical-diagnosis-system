// Runs entirely in the browser: no backend, nothing stored.
// Safe to delete (together with ../virtual-catalog.json) once a real backend is set up.
import type { DiseaseInfo } from '../../lib/supabase';
import { analyzeXrayImage } from '../../../supabase/functions/analyze-xray/analyze';
import catalog from '../virtual-catalog.json';
import { simulatePrediction } from '../simulate';
import type { DataProvider } from '../types';

const virtualProvider: DataProvider = {
  id: 'virtual',
  label: 'Demo mode: runs in your browser, nothing is stored',
  priority: 0,
  persists: false,
  isAvailable: () => true,

  async getDiseases() {
    return catalog as DiseaseInfo[];
  },

  async createPrediction(diseaseType, input) {
    const { result, confidence } = simulatePrediction(diseaseType);
    return {
      id: crypto.randomUUID(),
      disease_type: diseaseType,
      input_data: input,
      prediction_result: result,
      confidence,
      created_at: new Date().toISOString(),
    };
  },

  async analyzeImage(file) {
    return analyzeXrayImage(new Uint8Array(await file.arrayBuffer()));
  },
};

export default virtualProvider;
