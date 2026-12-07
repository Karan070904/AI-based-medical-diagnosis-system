import { dataProvider } from '../data';
import type { Prediction } from '../lib/supabase';

export const getDiseases = () => dataProvider.getDiseases();

export const canSave = Boolean(dataProvider.savePrediction);

export const savePrediction = async (prediction: Prediction) => dataProvider.savePrediction?.(prediction);
