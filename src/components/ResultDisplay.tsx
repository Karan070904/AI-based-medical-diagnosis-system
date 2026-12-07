import { CheckCircle, AlertCircle } from 'lucide-react';
import { DiseaseInfo, Prediction } from '../lib/supabase';
import { dataProvider } from '../data';
import { explain } from '../models/predict';
import ModelReport from './ModelReport';

interface ResultDisplayProps {
  disease: DiseaseInfo;
  result: Prediction;
  onNewPrediction: () => void;
}

const SHOWN = 6;

export default function ResultDisplay({ disease, result, onNewPrediction }: ResultDisplayProps) {
  const flagged = result.prediction_result === disease.outcome.flagged;
  const { factors, outOfRange, missing } = explain(result.disease_type, result.input_data);
  const top = factors.slice(0, SHOWN);
  const largest = Math.max(...top.map((f) => Math.abs(f.effect)), 0.01);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        <div className={`px-8 py-6 text-white ${flagged ? 'bg-red-600' : 'bg-green-600'}`}>
          <div className="flex items-center gap-3 mb-1">
            {flagged ? <AlertCircle className="w-8 h-8" /> : <CheckCircle className="w-8 h-8" />}
            <h2 className="text-3xl font-bold">{result.prediction_result}</h2>
          </div>
          <p className="text-white/90">Model probability of {disease.outcome.datasetLabel}: {result.confidence}%</p>
        </div>

        <div className="p-8">
          {(outOfRange.length > 0 || missing.length > 0) && (
            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              {outOfRange.length > 0 && (
                <p>Outside what the model has seen, so treat the result with caution: {outOfRange.join('; ')}.</p>
              )}
              {missing.length > 0 && <p>Filled in with a typical value: {missing.join(', ')}.</p>}
            </div>
          )}

          <h3 className="text-lg font-bold text-gray-900 mb-1">Why the model said this</h3>
          <p className="text-sm text-gray-600 mb-4">
            The {top.length} inputs that moved the result most, compared with the average record in the training data.
          </p>
          <div className="flex gap-4 text-xs text-gray-600 mb-3">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-[#e34948]" />Raised the probability</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-[#2a78d6]" />Lowered it</span>
          </div>

          <ul className="space-y-3 mb-6">
            {top.map((f) => {
              const width = `${(50 * Math.abs(f.effect)) / largest}%`;
              const up = f.effect > 0;
              return (
                <li key={f.name} title={`${f.label}: ${up ? '+' : ''}${f.effect.toFixed(2)} log-odds`}>
                  <div className="flex justify-between gap-3 text-sm mb-1">
                    <span className="text-gray-800">{f.label}: <span className="font-semibold">{f.value}</span></span>
                    <span className="text-gray-500 whitespace-nowrap">{up ? 'raised' : 'lowered'}</span>
                  </div>
                  <div className="relative h-2.5 bg-gray-100">
                    <div className="absolute left-1/2 top-0 bottom-0 w-px bg-gray-400" />
                    <div
                      className={`absolute top-0 bottom-0 ${up ? 'left-1/2 rounded-r bg-[#e34948]' : 'right-1/2 rounded-l bg-[#2a78d6]'}`}
                      style={{ width }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="text-sm text-gray-600 mb-6">
            This describes how the model weighs these numbers, not what causes disease. {disease.population} It is not
            medical advice; please see a healthcare provider.
          </p>

          <button
            onClick={onNewPrediction}
            className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 text-white py-4 rounded-xl font-semibold hover:from-blue-700 hover:to-cyan-700 transition-all shadow-lg hover:shadow-xl"
          >
            Make Another Prediction
          </button>
        </div>
      </div>

      <ModelReport disease={disease} />

      <p className="text-center text-sm text-gray-500">
        {dataProvider.persists ? 'Prediction saved' : 'Not saved'} • {new Date(result.created_at).toLocaleDateString()}
      </p>
    </div>
  );
}
