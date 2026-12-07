export type DiseaseType = 'diabetes' | 'heart_disease' | 'breast_cancer' | 'liver_disease';

export interface FormField {
  name: string;
  label: string;
  type: string;
  unit?: string;
  /** Heading the field is listed under in the form. */
  group?: string;
  hint?: string;
  options?: string[];
}

export interface DiseaseInfo {
  id: string;
  disease_type: DiseaseType;
  name: string;
  description: string;
  /** Who the training data covers, shown to the user. */
  population: string;
  outcome: { datasetLabel: string; flagged: string; clear: string };
  input_fields: { fields: FormField[] };
}

export interface Prediction {
  id: string;
  disease_type: DiseaseType;
  input_data: Record<string, string | number>;
  prediction_result: string;
  /** Model probability of the condition, 0-100. */
  confidence: number;
  created_at: string;
}
