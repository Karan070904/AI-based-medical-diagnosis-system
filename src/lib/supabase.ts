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
  input_data: Record<string, string | number>;
  prediction_result: string;
  confidence: number;
  created_at: string;
  image_url?: string;
  analysis_regions?: unknown;
  analysis_notes?: string;
}
