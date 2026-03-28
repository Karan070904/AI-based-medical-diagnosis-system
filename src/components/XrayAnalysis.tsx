import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle, Info, Activity, TrendingUp, Zap } from 'lucide-react';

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

interface XrayAnalysisProps {
  imageUrl: string;
  regions: AnalysisRegion[];
  result: string;
  confidence: number;
  notes?: string;
  conditions?: Condition[];
  primaryFindings?: string[];
}

export default function XrayAnalysis({
  imageUrl,
  regions,
  result,
  confidence,
  notes,
  conditions = [],
  primaryFindings = []
}: XrayAnalysisProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [hoveredRegion, setHoveredRegion] = useState<number | null>(null);

  useEffect(() => {
    if (imgLoaded && canvasRef.current && imgRef.current) {
      drawRegions();
    }
  }, [imgLoaded, regions, hoveredRegion]);

  const drawRegions = () => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    regions.forEach((region, idx) => {
      const color = getSeverityColor(region.severity);
      const isHovered = hoveredRegion === idx;

      ctx.strokeStyle = color;
      ctx.lineWidth = isHovered ? 6 : 3;
      ctx.setLineDash([8, 4]);

      const x = (region.x / 100) * canvas.width;
      const y = (region.y / 100) * canvas.height;
      const width = (region.width / 100) * canvas.width;
      const height = (region.height / 100) * canvas.height;

      ctx.shadowColor = color;
      ctx.shadowBlur = isHovered ? 20 : 10;
      ctx.strokeRect(x, y, width, height);
      ctx.shadowBlur = 0;

      ctx.fillStyle = color;
      ctx.globalAlpha = isHovered ? 0.35 : 0.15;
      ctx.fillRect(x, y, width, height);
      ctx.globalAlpha = 1.0;

      if (isHovered) {
        ctx.fillStyle = color;
        ctx.font = 'bold 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        const text = region.condition || region.label;
        const textMetrics = ctx.measureText(text);
        const padding = 12;

        ctx.fillRect(x, y - 40, textMetrics.width + padding * 2, 35);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(text, x + padding, y - 15);
      }
    });
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high':
        return '#dc2626';
      case 'medium':
        return '#ea580c';
      case 'low':
        return '#0284c7';
      default:
        return '#64748b';
    }
  };

  const hasAbnormalities = regions.length > 0;
  const detectedCount = conditions.filter(c => c.detected).length;
  const bgClass = hasAbnormalities
    ? 'bg-gradient-to-r from-red-50/50 to-orange-50/50 border-red-200 shadow-lg shadow-red-100'
    : 'bg-gradient-to-r from-emerald-50/50 to-teal-50/50 border-emerald-200 shadow-lg shadow-emerald-100';
  const textColor = hasAbnormalities ? 'text-red-900' : 'text-emerald-900';
  const labelColor = hasAbnormalities ? 'text-red-700' : 'text-emerald-700';

  return (
    <div className="space-y-8">
      <div className={`relative overflow-hidden rounded-2xl backdrop-blur-sm border-2 transition-all duration-500 ${bgClass}`}>
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent"></div>

        <div className="relative p-8">
          <div className="flex items-start gap-6">
            {hasAbnormalities ? (
              <div className="relative flex-shrink-0">
                <div className="absolute inset-0 bg-red-500 rounded-full opacity-10 animate-pulse"></div>
                <AlertTriangle className="w-12 h-12 text-red-600 relative" />
              </div>
            ) : (
              <div className="relative flex-shrink-0">
                <div className="absolute inset-0 bg-emerald-500 rounded-full opacity-10 animate-pulse"></div>
                <CheckCircle className="w-12 h-12 text-emerald-600 relative" />
              </div>
            )}

            <div className="flex-1 min-w-0">
              <h3 className={`text-2xl font-bold mb-2 ${textColor}`}>{result}</h3>
              <p className={`text-sm mb-4 ${labelColor}`}>
                Overall Confidence: <span className="font-bold text-lg">{confidence}%</span>
              </p>

              {detectedCount > 0 && (
                <div className="flex flex-wrap gap-2">
                  {conditions.filter(c => c.detected).map((condition, idx) => (
                    <div
                      key={idx}
                      className="inline-flex items-center gap-2 bg-white/60 backdrop-blur-sm px-4 py-2 rounded-full text-sm border border-white/80 shadow-sm hover:shadow-md transition-shadow"
                    >
                      <Zap className="w-4 h-4 text-orange-500" />
                      <span className="font-semibold text-gray-900">{condition.name}</span>
                      <span className="text-gray-600 font-bold">{condition.probability}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 border border-blue-200/50 rounded-xl p-5 backdrop-blur-sm hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-3 mb-2">
            <Activity className="w-5 h-5 text-blue-600" />
            <span className="text-sm text-blue-600 font-semibold">Regions Identified</span>
          </div>
          <div className="text-4xl font-bold text-blue-900">{regions.length}</div>
        </div>

        <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 border border-emerald-200/50 rounded-xl p-5 backdrop-blur-sm hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
            <span className="text-sm text-emerald-600 font-semibold">Avg Confidence</span>
          </div>
          <div className="text-4xl font-bold text-emerald-900">{confidence}%</div>
        </div>

        <div className="bg-gradient-to-br from-red-50 to-red-100/50 border border-red-200/50 rounded-xl p-5 backdrop-blur-sm hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-3 mb-2">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            <span className="text-sm text-red-600 font-semibold">Findings</span>
          </div>
          <div className="text-4xl font-bold text-red-900">{detectedCount}</div>
        </div>
      </div>

      <div className="relative bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-800/50 group">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-800/50 to-slate-900/50 pointer-events-none"></div>

        <div className="relative">
          <img
            ref={imgRef}
            src={imageUrl}
            alt="X-ray scan"
            className="w-full h-auto"
            onLoad={() => setImgLoaded(true)}
          />
          <canvas
            ref={canvasRef}
            className="absolute top-0 left-0 w-full h-full pointer-events-none"
            style={{ imageRendering: 'crisp-edges' }}
          />
        </div>

        {regions.length > 0 && (
          <div className="absolute top-4 right-4 bg-black/80 backdrop-blur-md rounded-xl p-4 text-white max-w-sm border border-white/10 shadow-xl">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-white/10">
              <Activity className="w-5 h-5 text-orange-400" />
              <p className="text-sm font-bold">Detected Regions ({regions.length})</p>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {regions.map((region, idx) => (
                <div
                  key={idx}
                  onClick={() => setHoveredRegion(hoveredRegion === idx ? null : idx)}
                  className="flex items-center gap-3 p-2 rounded-lg cursor-pointer hover:bg-white/10 transition-colors"
                  onMouseEnter={() => setHoveredRegion(idx)}
                  onMouseLeave={() => setHoveredRegion(null)}
                >
                  <div
                    className="w-5 h-5 rounded border-2 border-white flex-shrink-0 shadow-lg"
                    style={{ backgroundColor: getSeverityColor(region.severity) }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-white truncate">
                      {region.condition || region.label}
                    </div>
                    <div className="text-xs text-gray-300">{region.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {primaryFindings && primaryFindings.length > 0 && (
        <div className="bg-gradient-to-br from-purple-50 to-purple-50/50 border border-purple-200/50 rounded-2xl p-6 backdrop-blur-sm">
          <div className="flex items-center gap-3 mb-4 pb-4 border-b border-purple-200/30">
            <Zap className="w-6 h-6 text-purple-600" />
            <h4 className="font-bold text-lg text-gray-900">Primary Findings</h4>
          </div>
          <ul className="space-y-3">
            {primaryFindings.map((finding, idx) => (
              <li key={idx} className="flex items-start gap-3 group">
                <span className="text-purple-600 text-xl font-bold leading-none mt-1 group-hover:scale-125 transition-transform">•</span>
                <span className="text-gray-700 text-sm leading-relaxed">{finding}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {conditions.length > 0 && (
        <div className="bg-white border border-gray-200/50 rounded-2xl p-8 shadow-sm hover:shadow-lg transition-shadow">
          <h4 className="font-bold text-lg text-gray-900 mb-6">Classification Results</h4>
          <div className="space-y-5">
            {conditions.map((condition, idx) => {
              const isDetected = condition.detected;
              const progressBg = isDetected
                ? 'bg-gradient-to-r from-red-500 to-red-600'
                : 'bg-gradient-to-r from-gray-400 to-gray-500';
              const textColor = isDetected ? 'text-red-700' : 'text-gray-600';
              const numberColor = isDetected ? 'text-red-700' : 'text-gray-500';

              return (
                <div key={idx} className="group">
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-sm font-semibold transition-colors ${textColor}`}>
                      {condition.name}
                    </span>
                    <span className={`text-sm font-bold transition-colors ${numberColor}`}>
                      {condition.probability}%
                    </span>
                  </div>
                  <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${progressBg}`}
                      style={{ width: `${condition.probability}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {notes && (
        <div className="bg-gradient-to-br from-blue-50 to-cyan-50/50 border border-blue-200/50 rounded-2xl p-6 backdrop-blur-sm">
          <div className="flex items-start gap-4">
            <Info className="w-6 h-6 text-blue-600 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-bold text-gray-900 mb-2">Clinical Notes</h4>
              <p className="text-sm text-gray-700 leading-relaxed">{notes}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
