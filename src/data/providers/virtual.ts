// Runs entirely in the browser: no backend, nothing stored.
// Safe to delete once a real backend is set up.
import { catalog } from '../catalog';
import type { DataProvider } from '../types';

const virtualProvider: DataProvider = {
  id: 'virtual',
  label: 'Runs in your browser, nothing is stored',
  priority: 0,
  isAvailable: () => true,
  getDiseases: async () => catalog,
};

export default virtualProvider;
