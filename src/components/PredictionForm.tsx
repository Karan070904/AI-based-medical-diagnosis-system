import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { DiseaseInfo, Prediction } from '../lib/supabase';
import { loadSamples, SampleSet } from '../data/samples';
import type { InputData } from '../data/types';
import { createPrediction } from '../services/diseaseService';
import ModelReport from './ModelReport';

interface PredictionFormProps {
  disease: DiseaseInfo;
  onBack: () => void;
  onResult: (result: Prediction) => void;
}

export default function PredictionForm({ disease, onBack, onResult }: PredictionFormProps) {
  const [formData, setFormData] = useState<InputData>({});
  const [loading, setLoading] = useState(false);
  const [samples, setSamples] = useState<SampleSet | null>(null);
  const [sampleIndex, setSampleIndex] = useState<number | null>(null);

  useEffect(() => {
    loadSamples(disease.disease_type).then(setSamples);
  }, [disease.disease_type]);

  const fillSample = () => {
    if (!samples) return;
    const next = sampleIndex === null ? 0 : (sampleIndex + 1) % samples.records.length;
    setSampleIndex(next);
    setFormData(samples.records[next].values);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await createPrediction(disease.disease_type, formData);
      onResult(result);
    } catch (error) {
      console.error('Prediction error:', error);
      alert('Failed to process prediction. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (fieldName: string, value: string | number) => {
    setSampleIndex(null);
    setFormData(prev => ({ ...prev, [fieldName]: value }));
  };

  return (
    <div className="max-w-4xl mx-auto">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ArrowLeft className="w-5 h-5" />
        <span>Back to diseases</span>
      </button>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-cyan-600 px-8 py-6 text-white">
          <h2 className="text-3xl font-bold mb-2">{disease.name}</h2>
          <p className="text-blue-100">{disease.description}</p>
          <p className="mt-3 rounded-lg bg-white/15 px-4 py-2 text-sm">{disease.population}</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8">
          {samples && (
            <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
              <button
                type="button"
                onClick={fillSample}
                className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-blue-700 border border-blue-200 hover:bg-blue-100"
              >
                Load sample record
              </button>
              <span className="text-sm text-gray-600">
                Source: {samples.source}
                {sampleIndex !== null && ` · dataset label: ${samples.records[sampleIndex].label}`}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {disease.input_fields.fields.map((field) => (
              <div key={field.name} className="space-y-2">
                <label className="block text-sm font-semibold text-gray-700">
                  {field.label}
                  {field.unit && <span className="text-gray-500 font-normal ml-1">({field.unit})</span>}
                </label>

                {field.type === 'select' ? (
                  <select
                    required
                    value={formData[field.name] ?? ''}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow"
                  >
                    <option value="">Select {field.label}</option>
                    {field.options?.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    required
                    step="any"
                    value={formData[field.name] ?? ''}
                    onChange={(e) => handleChange(field.name, e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow"
                    placeholder={`Enter ${field.label.toLowerCase()}`}
                  />
                )}
                {field.hint && <p className="text-xs text-gray-500">{field.hint}</p>}
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 text-white py-4 rounded-xl font-semibold hover:from-blue-700 hover:to-cyan-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <span>Get Prediction</span>
            )}
          </button>
        </form>
      </div>

      <div className="mt-6">
        <ModelReport disease={disease} />
      </div>
    </div>
  );
}
