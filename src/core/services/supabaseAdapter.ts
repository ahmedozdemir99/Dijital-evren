import { createClient } from '@supabase/supabase-js';
import type { ExportBundle } from '../types/entities';
import { validateCloudUpload } from './backupPolicy';

import { productionSupabase } from './productionSupabase';

const overrideUrl = import.meta.env?.VITE_SUPABASE_URL?.trim();
const overrideKey = (import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env?.VITE_SUPABASE_ANON_KEY)?.trim();
const useProductionConfig = import.meta.env?.PROD && !overrideUrl && !overrideKey;
const url = useProductionConfig ? productionSupabase.url : overrideUrl;
const key = useProductionConfig ? productionSupabase.publishableKey : overrideKey;

function cloudClient() {
  if (!url || !key) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname))) return null;
    if (key.startsWith('sb_secret_')) return null;
    if (!key.startsWith('sb_publishable_')) {
      const payload = JSON.parse(atob(key.split('.')[1]?.replace(/-/g, '+').replace(/_/g, '/')));
      if (payload.role !== 'anon') return null;
    }
    return createClient(url, key);
  } catch {
    return null;
  }
}

export const supabase = cloudClient();

export interface CloudBackup {
  revision: number;
  created_at: string;
}

export async function listBackups(): Promise<CloudBackup[]> {
  if (!supabase) throw new Error('Supabase yapılandırması eksik.');
  const { data, error } = await supabase.from('dijital_evren_backups')
    .select('revision,created_at').order('revision', { ascending: false }).limit(20);
  if (error) throw new Error('Bulut yedekleri okunamadı. Oturumu ve veri tabanı kurulumunu kontrol edin.');
  return data;
}

export async function readBackup(revision: number): Promise<ExportBundle> {
  if (!supabase) throw new Error('Supabase yapılandırması eksik.');
  const { data, error } = await supabase.from('dijital_evren_backups')
    .select('bundle').eq('revision', revision).single();
  if (error) throw new Error('Seçilen yedek okunamadı.');
  return data.bundle;
}

export async function writeBackup(bundle: ExportBundle, previousRevision: number): Promise<void> {
  if (!supabase) throw new Error('Supabase yapılandırması eksik.');
  validateCloudUpload(bundle);
  const { error } = await supabase.from('dijital_evren_backups').insert({
    revision: previousRevision + 1, bundle,
  });
  if (error?.code === '23505') throw new Error('Başka bir cihaz yeni yedek kaydetti. Eşitlemeyi tekrar başlatın.');
  if (error) throw new Error('Bulut yedeği kaydedilemedi. Yerel kayıtlarınız korunuyor.');
}

export async function requestAssistant(body: object): Promise<Response> {
  const session = await supabase?.auth.getSession();
  const token = session?.data.session?.access_token;
  if (!token) throw new Error("Komutan Logar’ı kullanmak için önce Ayarlar sayfasından Supabase oturumu açın.");
  return fetch('/api/ai/assist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(35000),
  });
}
export interface IntegrationHealthResult {
  appId: string;
  reachable: boolean;
  status: number | null;
  checkedAt: string;
  durationMs: number;
  message: string;
}

export async function checkIntegrationHealth(appIds: string[]): Promise<IntegrationHealthResult[]> {
  if (!supabase) throw new Error('Supabase oturum altyapısı hazır değil.');
  const session = await supabase.auth.getSession();
  const token = session.data.session?.access_token;
  if (!token) throw new Error('Bağlantı testi için önce oturum açmalısın.');
  const results: IntegrationHealthResult[] = [];
  for (let index = 0; index < appIds.length; index += 8) {
    const response = await fetch('/api/integrations/health', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ appIds: appIds.slice(index, index + 8) }),
      signal: AbortSignal.timeout(20000),
    });
    const payload = await response.json() as { results?: IntegrationHealthResult[]; error?: string };
    if (!response.ok) throw new Error(payload.error || 'Bağlantı testi tamamlanamadı.');
    results.push(...(payload.results || []));
  }
  return results;
}

