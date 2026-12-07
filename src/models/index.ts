import type { DiseaseType } from '../lib/supabase';
import type { Model } from './score.js';

const files = import.meta.glob<Model>('./*.json', { eager: true, import: 'default' });

export function getModel(diseaseType: DiseaseType): Model {
  const model = files[`./${diseaseType}.json`];
  if (!model) throw new Error(`No trained model for ${diseaseType}. Run "npm run train".`);
  return model;
}
