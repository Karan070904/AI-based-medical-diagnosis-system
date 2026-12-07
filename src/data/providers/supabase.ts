// Same in-browser models as demo mode; Supabase only keeps the predictions you choose to save.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { catalog } from '../catalog';
import type { DataProvider } from '../types';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

let client: SupabaseClient | null = null;
const db = () => (client ??= createClient(url, anonKey));

const supabaseProvider: DataProvider = {
  id: 'supabase',
  label: 'Saving to Supabase is available',
  priority: 10,
  isAvailable: () => Boolean(url && anonKey),
  getDiseases: async () => catalog,

  async savePrediction(prediction) {
    // No read-back: anonymous visitors do not need permission to select rows.
    const { error } = await db().from('predictions').insert(prediction);
    if (error) throw error;
  },
};

export default supabaseProvider;
