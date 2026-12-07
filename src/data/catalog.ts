import type { DiseaseInfo } from '../lib/supabase';
import data from './catalog.json';

export const catalog = data as DiseaseInfo[];
