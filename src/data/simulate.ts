// Placeholder, NOT a model: the result is random and ignores the patient's values.
// Replace the call to this function in a provider to plug in real inference.
const RESULTS: Record<string, { positive: string; negative: string }> = {
  diabetes: { positive: 'High Risk', negative: 'Low Risk' },
  heart_disease: { positive: 'At Risk', negative: 'Healthy' },
  breast_cancer: { positive: 'Detected', negative: 'Not Detected' },
  kidney_disease: { positive: 'Disease Detected', negative: 'Healthy' },
  liver_disease: { positive: 'Disease Detected', negative: 'Healthy' },
};

export function simulatePrediction(diseaseType: string) {
  const isPositive = Math.random() > 0.7;
  const results = RESULTS[diseaseType] || { positive: 'Positive', negative: 'Negative' };

  return {
    result: isPositive ? results.positive : results.negative,
    confidence: Math.floor(70 + Math.random() * 25),
  };
}
