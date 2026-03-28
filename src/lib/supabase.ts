import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type DiseaseType = 'diabetes' | 'heart_disease' | 'breast_cancer' | 'kidney_disease' | 'liver_disease' | 'pneumonia' | 'malaria';

export interface DiseaseInfo {
  id: string;
  disease_type: DiseaseType;
  name: string;
  description: string;
  accuracy: number;
  input_fields: {
    fields: Array<{
      name: string;
      label: string;
      type: string;
      unit?: string;
      options?: string[];
    }>;
  };
  supports_image?: boolean;
  image_type?: string;
}

export interface Prediction {
  id: string;
  user_id?: string;
  disease_type: DiseaseType;
  input_data: Record<string, any>;
  prediction_result: string;
  confidence: number;
  created_at: string;
  image_url?: string;
  analysis_regions?: any;
  analysis_notes?: string;
}
