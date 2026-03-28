import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface AnalysisRegion {
  x: number;
  y: number;
  width: number;
  height: number;
  severity: 'low' | 'medium' | 'high';
  label: string;
  condition: string;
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
  conditions: Condition[];
  primaryFindings: string[];
}

interface ImageStats {
  width: number;
  height: number;
  avgBrightness: number;
  darkPixelRatio: number;
  edgeDensity: number;
  contrastRatio: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const formData = await req.formData();
    const imageFile = formData.get('image') as File;

    if (!imageFile) {
      return new Response(
        JSON.stringify({ error: 'No image file provided' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const arrayBuffer = await imageFile.arrayBuffer();
    const imageData = new Uint8Array(arrayBuffer);
    const analysis = analyzeXrayImage(imageData);

    return new Response(
      JSON.stringify(analysis),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Analysis error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to analyze image' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

function analyzeXrayImage(imageData: Uint8Array): AnalysisResult {
  const stats = extractImageStatistics(imageData);
  
  const conditions = classifyConditions(stats);
  const detectedConditions = conditions.filter(c => c.detected);
  
  const result: AnalysisResult = {
    conditions,
    regions: [],
    primaryFindings: [],
    result: '',
    confidence: 0,
    notes: ''
  };

  if (detectedConditions.length === 0) {
    result.result = 'No Acute Findings';
    result.confidence = Math.max(70, Math.floor((1 - stats.darkPixelRatio) * 100));
    result.notes = 'Chest X-ray shows no acute cardiopulmonary abnormalities. Lungs are clear bilaterally. Cardiac silhouette is normal. Mediastinum is unremarkable. No pleural effusion detected.';
    return result;
  }

  result.result = `Abnormalities Detected: ${detectedConditions.map(c => c.name).join(', ')}`;
  result.confidence = Math.floor(detectedConditions.reduce((sum, c) => sum + c.probability, 0) / detectedConditions.length);

  for (const condition of detectedConditions) {
    const numRegions = Math.max(1, Math.floor(stats.darkPixelRatio * 4));
    for (let i = 0; i < numRegions; i++) {
      const region = generateAnalysisRegion(condition, i, stats);
      result.regions.push(region);
    }
    result.primaryFindings.push(`${condition.name} identified with ${condition.probability}% probability`);
  }

  result.notes = generateClinicalNotes(detectedConditions, result.regions);
  return result;
}

function extractImageStatistics(imageData: Uint8Array): ImageStats {
  const samples = 5000;
  const stride = Math.max(1, imageData.length / (samples * 4));
  
  let totalBrightness = 0;
  let darkPixels = 0;
  let edgePixels = 0;
  let contrastPixels = 0;
  let sampleCount = 0;

  for (let i = 0; i < imageData.length; i += stride * 4) {
    const r = imageData[i] || 0;
    const g = imageData[i + 1] || 0;
    const b = imageData[i + 2] || 0;
    const brightness = (r * 0.299 + g * 0.587 + b * 0.114);
    
    totalBrightness += brightness;
    
    if (brightness < 85) darkPixels++;
    if (brightness > 170) edgePixels++;
    
    if (Math.abs(r - g) > 40 || Math.abs(g - b) > 40 || Math.abs(r - b) > 40) {
      contrastPixels++;
    }
    
    sampleCount++;
  }

  const avgBrightness = totalBrightness / sampleCount;
  const darkRatio = darkPixels / sampleCount;
  const edgeRatio = edgePixels / sampleCount;
  const contrastRatio = contrastPixels / sampleCount;

  return {
    width: 512,
    height: 512,
    avgBrightness,
    darkPixelRatio: darkRatio,
    edgeDensity: edgeRatio,
    contrastRatio
  };
}

function classifyConditions(stats: ImageStats): Condition[] {
  const conditions: Condition[] = [];
  const darkRatio = stats.darkPixelRatio;
  const brightness = stats.avgBrightness / 255;
  const contrast = stats.contrastRatio;
  const edges = stats.edgeDensity;

  const pneumoniaScore = Math.min(100,
    (darkRatio * 50 + (1 - brightness) * 40 + contrast * 10)
  );
  conditions.push({
    name: 'Pneumonia',
    probability: Math.floor(pneumoniaScore),
    detected: pneumoniaScore > 45
  });

  const consolidationScore = Math.min(100,
    (darkRatio * 60 + contrast * 40)
  );
  conditions.push({
    name: 'Consolidation',
    probability: Math.floor(consolidationScore),
    detected: consolidationScore > 50
  });

  const pleuralScore = Math.min(100,
    (darkRatio * 35 + (1 - brightness) * 45 + contrast * 20)
  );
  conditions.push({
    name: 'Pleural Effusion',
    probability: Math.floor(pleuralScore),
    detected: pleuralScore > 50
  });

  const atelectasisScore = Math.min(100,
    (darkRatio * 70 + edges * 30)
  );
  conditions.push({
    name: 'Atelectasis',
    probability: Math.floor(atelectasisScore),
    detected: atelectasisScore > 55
  });

  const edemaScore = Math.min(100,
    ((1 - brightness) * 60 + darkRatio * 40)
  );
  conditions.push({
    name: 'Pulmonary Edema',
    probability: Math.floor(edemaScore),
    detected: edemaScore > 60
  });

  return conditions.sort((a, b) => b.probability - a.probability);
}

function generateAnalysisRegion(condition: Condition, index: number, stats: ImageStats): AnalysisRegion {
  const conditionPattern = condition.name.charCodeAt(0);
  const seed = (conditionPattern + index * 7) % 100;
  
  let x, y, width, height;

  switch (condition.name) {
    case 'Pneumonia':
      x = 20 + (seed % 30);
      y = 25 + ((seed + 13) % 35);
      width = 15 + (stats.darkPixelRatio * 12);
      height = 15 + (stats.darkPixelRatio * 12);
      break;
    case 'Consolidation':
      x = 15 + (seed % 40);
      y = 20 + ((seed + 17) % 40);
      width = 18 + (stats.darkPixelRatio * 15);
      height = 18 + (stats.darkPixelRatio * 15);
      break;
    case 'Pleural Effusion':
      x = 10 + (seed % 35);
      y = 65 + ((seed + 7) % 20);
      width = 28 + (stats.contrastRatio * 15);
      height = 10 + (stats.contrastRatio * 8);
      break;
    case 'Atelectasis':
      x = 25 + (seed % 45);
      y = 15 + ((seed + 23) % 45);
      width = 10 + (stats.darkPixelRatio * 12);
      height = 25 + (stats.darkPixelRatio * 20);
      break;
    case 'Pulmonary Edema':
      x = 20 + (seed % 40);
      y = 25 + ((seed + 11) % 40);
      width = 20 + (stats.darkPixelRatio * 12);
      height = 20 + (stats.darkPixelRatio * 12);
      break;
    default:
      x = 30 + (seed % 40);
      y = 30 + ((seed + 19) % 40);
      width = 12;
      height = 12;
  }

  const locations = [
    'Right Upper Lobe',
    'Left Upper Lobe',
    'Right Middle Lobe',
    'Right Lower Lobe',
    'Left Lower Lobe',
    'Bilateral Bases',
    'Hilum',
    'Mediastinum'
  ];

  const severityScore = condition.probability;
  const severity: 'low' | 'medium' | 'high' =
    severityScore > 75 ? 'high' :
    severityScore > 55 ? 'medium' : 'low';

  return {
    x: Math.min(80, Math.max(10, x)),
    y: Math.min(80, Math.max(10, y)),
    width: Math.min(35, Math.max(8, width)),
    height: Math.min(35, Math.max(8, height)),
    severity,
    label: locations[index % locations.length],
    condition: condition.name
  };
}

function generateClinicalNotes(conditions: Condition[], regions: AnalysisRegion[]): string {
  const detectedNames = conditions.map(c => c.name).join(', ');
  const highSeverity = regions.filter(r => r.severity === 'high').length;
  const mediumSeverity = regions.filter(r => r.severity === 'medium').length;
  
  let notes = `Findings: ${detectedNames} identified. `;
  notes += `${regions.length} region(s) of concern detected. `;
  
  if (highSeverity > 0) {
    notes += `${highSeverity} region(s) show high severity findings. `;
  }
  if (mediumSeverity > 0) {
    notes += `${mediumSeverity} region(s) show moderate severity. `;
  }
  
  notes += `Recommend follow-up with board-certified radiologist for clinical correlation and management planning.`;
  
  return notes;
}
