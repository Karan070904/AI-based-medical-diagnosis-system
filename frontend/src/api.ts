// The only file that talks to the backend.
import type {
  DiseaseType,
  Estimate,
  InputData,
  ModelSummary,
  SavedPrediction,
  XrayInfo,
  XrayResult,
} from '../../shared/types';

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: init.body ? { 'Content-Type': 'application/json' } : undefined,
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? 'The server could not be reached');
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export const api = {
  models: () => request<ModelSummary[]>('/models'),
  estimate: (type: DiseaseType, values: InputData, signal: AbortSignal) =>
    request<Estimate>(`/models/${type}/estimate`, { method: 'POST', body: JSON.stringify({ values }), signal }),
  xrayInfo: () => request<XrayInfo>('/xray'),
  analyse: (pixels: string) => request<XrayResult>('/xray/analyse', { method: 'POST', body: JSON.stringify({ pixels }) }),
  saveXray: (pixels: string) =>
    request<SavedPrediction>('/predictions', {
      method: 'POST',
      body: JSON.stringify({ disease_type: 'chest_xray', pixels }),
    }),
  history: () => request<SavedPrediction[]>('/predictions'),
  save: (disease_type: DiseaseType, values: InputData) =>
    request<SavedPrediction>('/predictions', { method: 'POST', body: JSON.stringify({ disease_type, values }) }),
  remove: (id: string) => request<void>(`/predictions/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  clear: () => request<void>('/predictions', { method: 'DELETE' }),
};
