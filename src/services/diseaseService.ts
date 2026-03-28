import { supabase, DiseaseInfo, Prediction } from '../lib/supabase';

export async function getDiseases(): Promise<DiseaseInfo[]> {
  const { data, error } = await supabase
    .from('disease_info')
    .select('*')
    .order('name');

  if (error) throw error;
  return data || [];
}

export async function getDisease(diseaseType: string): Promise<DiseaseInfo | null> {
  const { data, error } = await supabase
    .from('disease_info')
    .select('*')
    .eq('disease_type', diseaseType)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function createPrediction(
  diseaseType: string,
  inputData: Record<string, any>
): Promise<Prediction> {
  const result = simulatePrediction(diseaseType, inputData);

  const { data, error } = await supabase
    .from('predictions')
    .insert({
      disease_type: diseaseType,
      input_data: inputData,
      prediction_result: result.result,
      confidence: result.confidence
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

function simulatePrediction(diseaseType: string, inputData: Record<string, any>) {
  const random = Math.random();
  const isPositive = random > 0.7;

  const resultMap: Record<string, { positive: string; negative: string }> = {
    diabetes: { positive: 'High Risk', negative: 'Low Risk' },
    heart_disease: { positive: 'At Risk', negative: 'Healthy' },
    breast_cancer: { positive: 'Detected', negative: 'Not Detected' },
    kidney_disease: { positive: 'Disease Detected', negative: 'Healthy' },
    liver_disease: { positive: 'Disease Detected', negative: 'Healthy' }
  };

  const results = resultMap[diseaseType] || { positive: 'Positive', negative: 'Negative' };

  return {
    result: isPositive ? results.positive : results.negative,
    confidence: Math.floor(70 + Math.random() * 25)
  };
}

export async function getUserPredictions(): Promise<Prediction[]> {
  const { data, error } = await supabase
    .from('predictions')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10);

  if (error) throw error;
  return data || [];
}
