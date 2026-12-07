// The API contract, used by both the frontend and the backend.

export type DiseaseType = 'diabetes' | 'heart_disease' | 'breast_cancer' | 'liver_disease';

export type InputData = Record<string, string | number>;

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

/** GET /api/models: everything the interface needs to draw a form and its report card. */
export interface ModelSummary extends DiseaseInfo {
  dataset: string;
  /** Range and typical value seen in training, for each numeric field. */
  ranges: Record<string, { min: number; max: number; median: number }>;
  evaluation: {
    records: number;
    positives: number;
    auc: number;
    /** [probability, actual outcome] for every record, scored by a model that never saw it. */
    scores: [number, 0 | 1][];
  };
}

/** POST /api/models/:type/estimate */
export interface Estimate {
  /** Model probability of the condition, 0-100. */
  probability: number;
  flagged: boolean;
  result: string;
  /** Inputs that moved the estimate, largest effect first. */
  factors: { name: string; label: string; value: string; effect: number }[];
  outOfRange: string[];
  missing: string[];
}

export interface SavedPrediction {
  id: string;
  disease_type: DiseaseType;
  input_data: InputData;
  prediction_result: string;
  confidence: number;
  created_at: string;
}
