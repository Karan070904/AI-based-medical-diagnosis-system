import { useState, useEffect } from 'react';
import Hero from './components/Hero';
import DiseaseCard from './components/DiseaseCard';
import PredictionForm from './components/PredictionForm';
import ImagePredictionForm from './components/ImagePredictionForm';
import ResultDisplay from './components/ResultDisplay';
import { DiseaseInfo, Prediction } from './lib/supabase';
import { getDiseases } from './services/diseaseService';
import { dataProvider } from './data';
import { Loader2 } from 'lucide-react';

type ViewType = 'home' | 'form' | 'result';

export default function App() {
  const [view, setView] = useState<ViewType>('home');
  const [diseases, setDiseases] = useState<DiseaseInfo[]>([]);
  const [selectedDisease, setSelectedDisease] = useState<DiseaseInfo | null>(null);
  const [result, setResult] = useState<Prediction | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDiseases();
  }, []);

  async function loadDiseases() {
    try {
      const data = await getDiseases();
      setDiseases(data);
    } catch (error) {
      console.error('Failed to load diseases:', error);
    } finally {
      setLoading(false);
    }
  }

  function handleSelectDisease(disease: DiseaseInfo) {
    setSelectedDisease(disease);
    setView('form');
  }

  function handleResult(prediction: Prediction) {
    setResult(prediction);
    setView('result');
  }

  function handleNewPrediction() {
    setView('home');
    setSelectedDisease(null);
    setResult(null);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-sm text-amber-900">
        {dataProvider.label}. Predictions are simulated, not from a trained model.
      </div>

      {view === 'home' && (
        <>
          <Hero />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 mb-3">
                Choose a Disease Type
              </h2>
              <p className="text-lg text-gray-600">
                Select a condition to begin your health assessment
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {diseases.map((disease) => (
                <DiseaseCard
                  key={disease.id}
                  disease={disease}
                  onSelect={() => handleSelectDisease(disease)}
                />
              ))}
            </div>

            <div className="mt-16 bg-blue-50 border border-blue-100 rounded-2xl p-8 text-center">
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                Medical Disclaimer
              </h3>
              <p className="text-gray-600 leading-relaxed max-w-3xl mx-auto">
                This tool provides AI-powered health predictions for educational purposes only.
                Results should not be considered as medical diagnosis or advice. Always consult
                qualified healthcare professionals for proper medical evaluation and treatment.
              </p>
            </div>
          </div>
        </>
      )}

      {view === 'form' && selectedDisease && (
        <div className="py-16 px-4 sm:px-6 lg:px-8">
          {selectedDisease.supports_image ? (
            <ImagePredictionForm
              disease={selectedDisease}
              onBack={handleNewPrediction}
            />
          ) : (
            <PredictionForm
              disease={selectedDisease}
              onBack={handleNewPrediction}
              onResult={handleResult}
            />
          )}
        </div>
      )}

      {view === 'result' && result && (
        <div className="py-16 px-4 sm:px-6 lg:px-8">
          <ResultDisplay
            result={result}
            onNewPrediction={handleNewPrediction}
          />
        </div>
      )}
    </div>
  );
}
