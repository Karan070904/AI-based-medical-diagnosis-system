import { Activity, ArrowRight } from 'lucide-react';
import { DiseaseInfo } from '../lib/supabase';
import { getModel } from '../models';
import { atThreshold } from '../models/metrics.js';

interface DiseaseCardProps {
  disease: DiseaseInfo;
  onSelect: () => void;
}

export default function DiseaseCard({ disease, onSelect }: DiseaseCardProps) {
  const m = atThreshold(getModel(disease.disease_type).evaluation.scores, 0.5);

  return (
    <button
      onClick={onSelect}
      className="group relative bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 p-6 text-left border border-gray-100 hover:border-blue-200 overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-32 h-32 rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-br from-blue-50 to-cyan-50" />

      <div className="relative">
        <div className="mb-4 inline-block p-3 rounded-xl bg-blue-50 group-hover:bg-blue-100 transition-colors">
          <Activity className="w-6 h-6 text-blue-600" />
        </div>

        <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
          {disease.name}
        </h3>
        <p className="text-gray-600 mb-4 leading-relaxed">{disease.description}</p>
        <p className="text-sm text-gray-500 mb-4">
          Tested accuracy {(100 * m.accuracy).toFixed(0)}%, guessing {(100 * m.baseline).toFixed(0)}%
        </p>

        <div className="flex items-center font-medium text-blue-600 gap-1 group-hover:gap-2 transition-all">
          <span>Start Prediction</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </div>
      </div>
    </button>
  );
}
