import { Activity, ArrowRight, Scan } from 'lucide-react';
import { DiseaseInfo } from '../lib/supabase';

interface DiseaseCardProps {
  disease: DiseaseInfo;
  onSelect: () => void;
}

export default function DiseaseCard({ disease, onSelect }: DiseaseCardProps) {
  const isImageBased = disease.supports_image;

  return (
    <button
      onClick={onSelect}
      className={`group relative bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 p-6 text-left border border-gray-100 overflow-hidden ${
        isImageBased ? 'hover:border-purple-200' : 'hover:border-blue-200'
      }`}
    >
      <div className={`absolute top-0 right-0 w-32 h-32 rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${
        isImageBased ? 'bg-gradient-to-br from-purple-50 to-pink-50' : 'bg-gradient-to-br from-blue-50 to-cyan-50'
      }`} />

      <div className="relative">
        <div className="flex items-start justify-between mb-4">
          <div className={`p-3 rounded-xl transition-colors ${
            isImageBased
              ? 'bg-purple-50 group-hover:bg-purple-100'
              : 'bg-blue-50 group-hover:bg-blue-100'
          }`}>
            {isImageBased ? (
              <Scan className={`w-6 h-6 ${isImageBased ? 'text-purple-600' : 'text-blue-600'}`} />
            ) : (
              <Activity className="w-6 h-6 text-blue-600" />
            )}
          </div>
          <div className="flex items-center gap-2 text-sm font-medium text-green-600">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            {disease.accuracy}% Accuracy
          </div>
        </div>

        <h3 className={`text-xl font-bold text-gray-900 mb-2 transition-colors ${
          isImageBased ? 'group-hover:text-purple-600' : 'group-hover:text-blue-600'
        }`}>
          {disease.name}
        </h3>

        <p className="text-gray-600 mb-4 leading-relaxed">
          {disease.description}
        </p>

        {isImageBased && (
          <div className="mb-3 inline-flex items-center gap-1.5 bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-xs font-medium">
            <Scan className="w-3 h-3" />
            <span>Image Analysis</span>
          </div>
        )}

        <div className={`flex items-center font-medium group-hover:gap-2 gap-1 transition-all ${
          isImageBased ? 'text-purple-600' : 'text-blue-600'
        }`}>
          <span>Start {isImageBased ? 'Analysis' : 'Prediction'}</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </div>
      </div>
    </button>
  );
}
