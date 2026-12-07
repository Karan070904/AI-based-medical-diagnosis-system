import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { simulatePrediction } from '../simulate';
import type { DataProvider } from '../types';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

let client: SupabaseClient | null = null;
const db = () => (client ??= createClient(url, anonKey));

const supabaseProvider: DataProvider = {
  id: 'supabase',
  label: 'Connected to Supabase',
  priority: 10,
  persists: true,
  isAvailable: () => Boolean(url && anonKey),

  async getDiseases() {
    const { data, error } = await db().from('disease_info').select('*').order('name');
    if (error) throw error;
    return data || [];
  },

  async createPrediction(diseaseType, input) {
    const { result, confidence } = simulatePrediction(diseaseType);
    const { data, error } = await db()
      .from('predictions')
      .insert({
        disease_type: diseaseType,
        input_data: input,
        prediction_result: result,
        confidence,
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async analyzeImage(file) {
    const body = new FormData();
    body.append('image', file);
    const response = await fetch(`${url}/functions/v1/analyze-xray`, { method: 'POST', body });
    if (!response.ok) throw new Error(`Analysis failed: ${response.status}`);
    return response.json();
  },
};

export default supabaseProvider;
