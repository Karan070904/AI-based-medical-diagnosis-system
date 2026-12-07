// The API contract, used by both the frontend and the backend.

export type DiseaseType = 'diabetes' | 'heart_disease' | 'breast_cancer' | 'kidney_disease';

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

/** Side of the square grayscale image the X-ray model reads, in pixels. */
export const XRAY_SIZE = 224;

export interface Box {
  /** All four are fractions of the picture, 0 to 1. */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Finding {
  condition: string;
  /** 0-100, where 50 is the model's decision point. Not a probability. */
  score: number;
  /** Published test AUC on NIH data, if there is one. */
  auc: number | null;
  /** Where in the picture the score came from, for conditions at or above 50. */
  box: Box | null;
}

/** GET /api/xray */
export interface XrayInfo {
  available: boolean;
  conditions: { name: string; auc: number | null }[];
}

/** POST /api/xray/analyse */
export interface XrayResult {
  findings: Finding[];
  notes: string[];
  milliseconds: number;
}

export interface SavedPrediction {
  id: string;
  disease_type: DiseaseType | 'chest_xray';
  input_data: InputData;
  prediction_result: string;
  confidence: number;
  created_at: string;
  /** X-ray records only: the grayscale pixels (base64) and what was found. */
  image?: string;
  findings?: Finding[];
}
