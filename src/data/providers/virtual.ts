// Runs entirely in the browser: no backend, nothing stored.
// Safe to delete once a real backend is set up.
import { predict } from '../../models/predict';
import { catalog } from '../catalog';
import type { DataProvider } from '../types';

const virtualProvider: DataProvider = {
  id: 'virtual',
  label: 'Runs in your browser, nothing is stored',
  priority: 0,
  persists: false,
  isAvailable: () => true,
  getDiseases: async () => catalog,
  createPrediction: async (diseaseType, input) => predict(diseaseType, input),
};

export default virtualProvider;
