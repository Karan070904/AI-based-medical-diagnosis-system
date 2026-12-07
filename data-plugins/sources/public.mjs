// De-identified public research datasets, mostly from the UCI Machine Learning Repository.
import { complete, num, parseCsv, spread } from '../csv-utils.mjs';

const UCI = 'https://archive.ics.uci.edu/ml/machine-learning-databases';
const pick = (value, table) => table[value] ?? null;

const datasets = {
  diabetes: {
    label: 'Pima Indians Diabetes dataset',
    url: 'https://raw.githubusercontent.com/jbrownlee/Datasets/master/pima-indians-diabetes.data.csv',
    map: (r) => ({
      values: {
        pregnancies: num(r[0]), glucose: num(r[1]), bloodPressure: num(r[2]), skinThickness: num(r[3]),
        insulin: num(r[4]), bmi: num(r[5]), dpf: num(r[6]), age: num(r[7]),
      },
      label: r[8] === '1' ? 'diabetic' : 'not diabetic',
    }),
  },
  heart_disease: {
    label: 'UCI Heart Disease (Cleveland)',
    url: `${UCI}/heart-disease/processed.cleveland.data`,
    map: (r) => ({
      values: {
        age: num(r[0]),
        sex: pick(num(r[1]), { 0: 'Female', 1: 'Male' }),
        chestPain: pick(num(r[2]), { 1: 'Typical Angina', 2: 'Atypical Angina', 3: 'Non-anginal Pain', 4: 'Asymptomatic' }),
        restingBP: num(r[3]), cholesterol: num(r[4]), maxHeartRate: num(r[7]),
      },
      label: num(r[13]) > 0 ? 'heart disease' : 'no heart disease',
    }),
  },
  breast_cancer: {
    label: 'UCI Breast Cancer Wisconsin (Diagnostic)',
    url: `${UCI}/breast-cancer-wisconsin/wdbc.data`,
    map: (r) => ({
      values: {
        radiusMean: num(r[2]), textureMean: num(r[3]), perimeterMean: num(r[4]),
        areaMean: num(r[5]), smoothnessMean: num(r[6]), compactnessMean: num(r[7]),
      },
      label: r[1] === 'M' ? 'malignant' : 'benign',
    }),
  },
  liver_disease: {
    label: 'UCI Indian Liver Patient Dataset',
    url: `${UCI}/00225/Indian%20Liver%20Patient%20Dataset%20(ILPD).csv`,
    map: (r) => ({
      values: {
        age: num(r[0]), gender: r[1], totalBilirubin: num(r[2]), directBilirubin: num(r[3]),
        alkalinePhosphotase: num(r[4]), sgpt: num(r[5]), sgot: num(r[6]),
      },
      label: r[10] === '1' ? 'liver patient' : 'not a liver patient',
    }),
  },
};

export default {
  diseases: async () => Object.keys(datasets),
  label: (disease) => datasets[disease].label,
  async fetch(disease, { limit }) {
    const dataset = datasets[disease];
    if (!dataset) throw new Error('no public dataset configured for this disease');
    const response = await fetch(dataset.url, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status} from ${dataset.url}`);
    const records = parseCsv(await response.text()).map(dataset.map).filter(complete);
    return spread(records, limit);
  },
};
