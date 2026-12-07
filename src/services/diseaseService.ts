import { dataProvider } from '../data';
import type { DiseaseType } from '../lib/supabase';
import type { InputData } from '../data/types';

export const getDiseases = () => dataProvider.getDiseases();

export const createPrediction = (diseaseType: DiseaseType, input: InputData) =>
  dataProvider.createPrediction(diseaseType, input);

export const analyzeImage = (file: File) => dataProvider.analyzeImage(file);
