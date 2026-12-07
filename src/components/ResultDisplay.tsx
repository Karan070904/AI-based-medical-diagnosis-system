import { CheckCircle, AlertCircle, Activity } from 'lucide-react';
import { Prediction } from '../lib/supabase';
import { dataProvider } from '../data';

interface ResultDisplayProps {
  result: Prediction;
  onNewPrediction: () => void;
}

export default function ResultDisplay({ result, onNewPrediction }: ResultDisplayProps) {
  const isPositive = result.prediction_result.toLowerCase().includes('risk') ||
    result.prediction_result.toLowerCase().includes('detected') ||
    result.prediction_result.toLowerCase().includes('disease');

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        <div className={`px-8 py-6 ${isPositive ? 'bg-gradient-to-r from-orange-500 to-red-500' : 'bg-gradient-to-r from-green-500 to-emerald-500'} text-white`}>
          <div className="flex items-center gap-3 mb-2">
            {isPositive ? (
              <AlertCircle className="w-8 h-8" />
            ) : (
              <CheckCircle className="w-8 h-8" />
            )}
            <h2 className="text-3xl font-bold">Prediction Result</h2>
          </div>
          <p className="text-white/90">Analysis complete</p>
        </div>

        <div className="p-8">
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <span className="text-gray-600 font-medium">Result</span>
              <span className={`text-2xl font-bold ${isPositive ? 'text-red-600' : 'text-green-600'}`}>
                {result.prediction_result}
              </span>
            </div>

            <div className="flex items-center justify-between mb-6">
              <span className="text-gray-600 font-medium">Confidence</span>
              <span className="text-2xl font-bold text-blue-600">{result.confidence}%</span>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
              <div className="flex items-start gap-3">
                <Activity className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-gray-700 leading-relaxed">
                  <p className="font-semibold mb-2">Important Notice:</p>
                  <p>
                    This result is simulated for demonstration and is not medical advice.
                    Please consult with a healthcare provider for proper diagnosis and treatment.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <button
              onClick={onNewPrediction}
              className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 text-white py-4 rounded-xl font-semibold hover:from-blue-700 hover:to-cyan-700 transition-all shadow-lg hover:shadow-xl"
            >
              Make Another Prediction
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6 text-center text-sm text-gray-500">
        <p>{dataProvider.persists ? 'Prediction saved' : 'Not saved'} • {new Date(result.created_at).toLocaleDateString()}</p>
      </div>
    </div>
  );
}
