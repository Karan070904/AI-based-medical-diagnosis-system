// De-identified public research datasets, mostly from the UCI Machine Learning Repository.
import { complete, num, parseCsv } from '../csv-utils.mjs';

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
        restingBP: num(r[3]), cholesterol: num(r[4]),
        highFastingSugar: pick(num(r[5]), { 0: 'No', 1: 'Yes' }),
        restingEcg: pick(num(r[6]), { 0: 'Normal', 1: 'ST-T abnormality', 2: 'Left ventricular hypertrophy' }),
        maxHeartRate: num(r[7]), exerciseAngina: pick(num(r[8]), { 0: 'No', 1: 'Yes' }),
        stDepression: num(r[9]), stSlope: pick(num(r[10]), { 1: 'Upsloping', 2: 'Flat', 3: 'Downsloping' }),
        majorVessels: num(r[11]), thal: pick(num(r[12]), { 3: 'Normal', 6: 'Fixed defect', 7: 'Reversible defect' }),
      },
      label: num(r[13]) > 0 ? 'heart disease' : 'no heart disease',
    }),
  },
  breast_cancer: {
    label: 'UCI Breast Cancer Wisconsin (Diagnostic)',
    url: `${UCI}/breast-cancer-wisconsin/wdbc.data`,
    // 10 cell measurements: means are in columns 2-11, "worst" values in 22-31.
    map: (r) => ({
      values: Object.fromEntries(
        ['radius', 'texture', 'perimeter', 'area', 'smoothness', 'compactness', 'concavity',
          'concavePoints', 'symmetry', 'fractalDimension']
          .flatMap((name, i) => [[`${name}Mean`, num(r[2 + i])], [`${name}Worst`, num(r[22 + i])]]),
      ),
      label: r[1] === 'M' ? 'malignant' : 'benign',
    }),
  },
  kidney_disease: {
    label: 'UCI Chronic Kidney Disease dataset',
    url: 'https://archive.ics.uci.edu/static/public/336/data.csv',
    header: true,
    // Many measurements are missing; they stay blank and training fills them with the median.
    keepIncomplete: true,
    map: (r) => {
      const n = (i) => num(r[i]) ?? '';
      const yesNo = (i) => pick(r[i], { yes: 'Yes', no: 'No' }) ?? '';
      return {
        values: {
          age: n(0), bloodPressure: n(1), specificGravity: n(2), albumin: n(3), sugar: n(4),
          bloodGlucose: n(9), bloodUrea: n(10), serumCreatinine: n(11), haemoglobin: n(14),
          hypertension: yesNo(18), diabetes: yesNo(19),
        },
        label: r[24] === 'ckd' ? 'chronic kidney disease' : 'no kidney disease',
      };
    },
  },
};

export default {
  diseases: async () => Object.keys(datasets),
  label: (disease) => datasets[disease].label,
  async fetch(disease) {
    const dataset = datasets[disease];
    if (!dataset) throw new Error('no public dataset configured for this disease');
    const response = await fetch(dataset.url, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status} from ${dataset.url}`);
    const rows = parseCsv(await response.text()).slice(dataset.header ? 1 : 0);
    const records = rows.map(dataset.map);
    return dataset.keepIncomplete ? records : records.filter(complete);
  },
};
