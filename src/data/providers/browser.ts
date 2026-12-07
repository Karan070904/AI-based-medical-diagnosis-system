// The default: runs entirely in the browser, with no backend and nothing stored.
import { catalog } from '../catalog';
import type { DataProvider } from '../types';

const browserProvider: DataProvider = {
  id: 'browser',
  label: 'Runs in your browser, nothing is stored',
  priority: 0,
  isAvailable: () => true,
  getDiseases: async () => catalog,
};

export default browserProvider;
