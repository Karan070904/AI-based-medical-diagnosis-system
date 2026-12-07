// Made-up records generated from the form definitions. Not medically meaningful.
import { readFile } from 'node:fs/promises';

const catalog = JSON.parse(await readFile(new URL('../../src/data/catalog.json', import.meta.url), 'utf8'));
const forms = Object.fromEntries(
  catalog.filter((d) => d.input_fields.fields.length).map((d) => [d.disease_type, d.input_fields.fields]),
);

// [min, max, decimals] per field name
const ranges = {
  age: [18, 80, 0], pregnancies: [0, 8, 0], glucose: [70, 190, 0], bmi: [18, 42, 1],
  bloodPressure: [60, 110, 0], skinThickness: [10, 45, 0], insulin: [15, 250, 0], dpf: [0.1, 1.5, 3],
  restingBP: [95, 180, 0], cholesterol: [140, 340, 0], maxHeartRate: [90, 195, 0],
  totalBilirubin: [0.4, 8, 1], directBilirubin: [0.1, 4, 1], alkalinePhosphotase: [60, 600, 0],
  sgpt: [10, 200, 0], sgot: [10, 220, 0], totalProteins: [4, 9, 1], albumin: [1.5, 5, 1], agRatio: [0.3, 2, 2],
  stDepression: [0, 4, 1], majorVessels: [0, 3, 0],
  radiusMean: [7, 27, 2], textureMean: [10, 38, 2], perimeterMean: [45, 185, 2], areaMean: [150, 2400, 1],
  smoothnessMean: [0.06, 0.16, 4], compactnessMean: [0.02, 0.34, 4], concavityMean: [0, 0.4, 4],
  concavePointsMean: [0, 0.2, 4], symmetryMean: [0.11, 0.3, 4], fractalDimensionMean: [0.05, 0.1, 4],
  radiusWorst: [8, 35, 2], textureWorst: [12, 49, 2], perimeterWorst: [50, 250, 1], areaWorst: [190, 4200, 0],
  smoothnessWorst: [0.07, 0.22, 4], compactnessWorst: [0.03, 1, 4], concavityWorst: [0, 1.2, 4],
  concavePointsWorst: [0, 0.29, 4], symmetryWorst: [0.16, 0.66, 4], fractalDimensionWorst: [0.055, 0.2, 4],
};

function value(field) {
  if (field.type === 'select') return field.options[Math.floor(Math.random() * field.options.length)];
  const [min, max, decimals] = ranges[field.name] ?? [0, 100, 0];
  return Number((min + Math.random() * (max - min)).toFixed(decimals));
}

export default {
  diseases: async () => Object.keys(forms),
  label: () => 'Synthetic (randomly generated)',
  async fetch(disease, { limit }) {
    const fields = forms[disease];
    if (!fields) throw new Error('no form defined for this disease');
    return Array.from({ length: limit }, () => ({
      values: Object.fromEntries(fields.map((f) => [f.name, value(f)])),
      label: 'none (synthetic)',
    }));
  },
};
