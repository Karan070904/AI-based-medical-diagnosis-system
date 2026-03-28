import { useState } from 'react';
import { ArrowLeft, Loader2, Scan, ChevronRight, Sparkles } from 'lucide-react';
import { DiseaseInfo } from '../lib/supabase';
import ImageUpload from './ImageUpload';
import XrayAnalysis from './XrayAnalysis';

interface ImagePredictionFormProps {
  disease: DiseaseInfo;
  onBack: () => void;
}

interface AnalysisRegion {
  x: number;
  y: number;
  width: number;
  height: number;
  severity: 'low' | 'medium' | 'high';
  label: string;
  condition?: string;
}

interface Condition {
  name: string;
  probability: number;
  detected: boolean;
}

interface AnalysisResult {
  result: string;
  confidence: number;
  regions: AnalysisRegion[];
  notes: string;
  conditions?: Condition[];
  primaryFindings?: string[];
}

export default function ImagePredictionForm({ disease, onBack }: ImagePredictionFormProps) {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [imageUrl, setImageUrl] = useState<string>('');

  const handleImageSelect = (file: File) => {
    setSelectedImage(file);
    setAnalysis(null);
  };

  const handleClear = () => {
    setSelectedImage(null);
    setAnalysis(null);
    setImageUrl('');
  };

  const handleAnalyze = async () => {
    if (!selectedImage) return;

    setAnalyzing(true);

    try {
      const imageDataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          resolve(reader.result as string);
        };
        reader.readAsDataURL(selectedImage);
      });

      setImageUrl(imageDataUrl);

      const formData = new FormData();
      formData.append('image', selectedImage);

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-xray`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.status}`);
      }

      const result = await response.json();
      setAnalysis(result);
    } catch (error) {
      alert(`Failed to analyze image: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleNewScan = () => {
    setSelectedImage(null);
    setAnalysis(null);
    setImageUrl('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-8 transition-colors group"
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span className="font-medium">Back to diseases</span>
        </button>

        <div className="mb-12">
          <div className="flex items-center gap-3 mb-4">
            <div className="relative">
              <div className="absolute inset-0 bg-blue-600/20 rounded-lg blur" />
              <Scan className="w-10 h-10 text-blue-600 relative" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-1">{disease.name} Analysis</h1>
              <p className="text-gray-600 text-lg">{disease.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-blue-200/50 shadow-sm">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-sm font-semibold text-gray-700">{disease.accuracy}% Accuracy</span>
            </div>
            <div className="flex items-center gap-2 bg-gradient-to-r from-blue-50 to-cyan-50 px-4 py-2 rounded-full border border-blue-200/50">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-semibold text-blue-700">AI-Powered</span>
            </div>
          </div>
        </div>

        <div className="relative">
          {!analysis ? (
            <div className="bg-white rounded-3xl shadow-lg border border-gray-200/50 overflow-hidden">
              <div className="bg-gradient-to-br from-blue-600/5 to-cyan-600/5 border-b border-gray-200/50 px-8 py-10">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Upload Your X-ray</h2>
                <p className="text-gray-600">Select a chest X-ray image to begin analysis. Supported formats: PNG, JPG</p>
              </div>

              <div className="p-10">
                <ImageUpload
                  onImageSelect={handleImageSelect}
                  selectedImage={selectedImage}
                  onClear={handleClear}
                />

                {selectedImage && (
                  <div className="mt-8 space-y-4">
                    <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-2xl p-6 border border-blue-200/30">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-3 h-3 bg-blue-600 rounded-full" />
                        <span className="text-sm font-semibold text-blue-900">File Ready</span>
                      </div>
                      <p className="text-gray-700 font-medium">{selectedImage.name}</p>
                      <p className="text-gray-500 text-sm mt-1">{(selectedImage.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>

                    <button
                      onClick={handleAnalyze}
                      disabled={analyzing}
                      className="w-full group relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white py-5 font-bold text-lg shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-700 to-cyan-700 opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="relative flex items-center justify-center gap-3">
                        {analyzing ? (
                          <>
                            <Loader2 className="w-6 h-6 animate-spin" />
                            <span>Analyzing X-ray...</span>
                          </>
                        ) : (
                          <>
                            <Scan className="w-6 h-6" />
                            <span>Analyze X-ray</span>
                            <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                          </>
                        )}
                      </div>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              <XrayAnalysis
                imageUrl={imageUrl}
                regions={analysis.regions}
                result={analysis.result}
                confidence={analysis.confidence}
                notes={analysis.notes}
                conditions={analysis.conditions}
                primaryFindings={analysis.primaryFindings}
              />

              <button
                onClick={handleNewScan}
                className="w-full group relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white py-5 font-bold text-lg shadow-lg hover:shadow-xl transition-all"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-blue-700 to-cyan-700 opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative flex items-center justify-center gap-3">
                  <Scan className="w-6 h-6" />
                  <span>Analyze Another X-ray</span>
                  <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            </div>
          )}
        </div>

        <div className="mt-12 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/50 rounded-2xl p-8 backdrop-blur-sm">
          <div className="flex gap-4">
            <div className="text-2xl">⚠️</div>
            <div>
              <h3 className="font-bold text-amber-900 mb-2">Medical Disclaimer</h3>
              <p className="text-amber-900/80 text-sm leading-relaxed">
                This AI analysis is for educational and screening purposes only and should not replace professional medical diagnosis. Always consult with a qualified radiologist or healthcare provider for accurate interpretation and clinical decision-making.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
