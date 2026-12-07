// Same in-browser models as demo mode; Supabase only keeps a record of each prediction.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { predict } from '../../models/predict';
import { catalog } from '../catalog';
import type { DataProvider } from '../types';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

let client: SupabaseClient | null = null;
const db = () => (client ??= createClient(url, anonKey));

const supabaseProvider: DataProvider = {
  id: 'supabase',
  label: 'Predictions are saved to Supabase',
  priority: 10,
  persists: true,
  isAvailable: () => Boolean(url && anonKey),
  getDiseases: async () => catalog,

  async createPrediction(diseaseType, input) {
    const prediction = predict(diseaseType, input);
    // No read-back: anonymous visitors do not need permission to select rows.
    const { error } = await db().from('predictions').insert(prediction);
    if (error) throw error;
    return prediction;
  },
};

export default supabaseProvider;
