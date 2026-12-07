export interface NumberInput {
  name: string;
  kind: 'number';
  mean: number;
  sd: number;
  weight: number;
  median: number;
  min: number;
  max: number;
  zeroIsMissing?: boolean;
}

export interface CategoryInput {
  name: string;
  kind: 'category';
  levels: { value: string; mean: number; sd: number; weight: number }[];
}

export type ModelInput = NumberInput | CategoryInput;

export interface Model {
  dataset: string;
  intercept: number;
  inputs: ModelInput[];
  evaluation: {
    records: number;
    positives: number;
    auc: number;
    /** [probability, actual outcome] for every record, scored by a model that never saw it. */
    scores: [number, 0 | 1][];
  };
}

export function isMissing(input: ModelInput, value: string | number | undefined): boolean;
export function contribution(input: ModelInput, value: string | number | undefined): number;
export function probability(model: Pick<Model, 'inputs' | 'intercept'>, values: Record<string, string | number>): number;
