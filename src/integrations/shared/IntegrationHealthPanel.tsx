import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { applications } from '../../pages/IntegrationsPage';
import { INDEPENDENT_APPLICATIONS } from './liveApplications';
import { supabase } from '../../core/services/supabaseAdapter';

type HealthResult = {
  appId: string;
  reachable: boolean;
  status: number | null;
  checkedAt: string;
  durationMs: number;
  message: string;
};

const panel = 'rounded-xl border border-current/10 p-3';
const uniqueApplications = Array.from(new Map(applications.filter((app) => Object.hasOwn(INDEPENDENT_APPLICATIONS, app.appId)).map((app) => [app.appId, app] as const)).values());
const button = 'inline-flex min-h-10 items-center gap-2 rounded-lg border border-current/15 px-3 text-sm font-semibold disabled:opacity-50';

export function IntegrationHealthPanel() {
  const [results, setResults] = useState<Record<string, HealthResult>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [lastRun, setLastRun] = useState('');

  async function check(appIds: string[]) {
    if (!supabase) {
      setError('Supabase oturum altyapısı hazır değil.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      if (!token) throw new Error('Bağlantı testi için önce oturum açmalısın.');
      const next: Record<string, HealthResult> = {};
      for (let index = 0; index < appIds.length; index += 8) {
        const batch = appIds.slice(index, index + 8);
        const response = await fetch('/api/integrations/health', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ appIds: batch }),
          signal: AbortSignal.timeout(20000),
        });
        const payload = await response.json() as { results?: HealthResult[]; error?: string };
        if (!response.ok) throw new Error(payload.error || 'Bağlantı testi tamamlanamadı.');
        for (const item of payload.results || []) next[item.appId] = item;
        setResults((current) => ({ ...current, ...next }));
      }
      setLastRun(new Date().toLocaleString('tr-TR'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Bağlantı testi sırasında hata oluştu.');
    } finally {
      setBusy(false);
    }
  }

  const reachableCount = Object.values(results).filter((item) => item.reachable).length;
  const testedCount = Object.keys(results).length;

  return (
    <section className={panel + ' space-y-3'} aria-labelledby="integration-health-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="integration-health-title" className="text-lg font-semibold">Uygulama bağlantı denetimi</h2>
          <p className="mt-1 text-sm opacity-75">Kayıtlı uygulama adreslerine yalnızca HEAD isteği gönderilir. Oturum, denetim endpointinde doğrulanır; harici uygulamalara kullanıcı verisi gönderilmez. Bu bir adres erişim testidir, uygulama içi API testi değildir.</p>
        </div>
        <button type="button" className={button} disabled={busy} onClick={() => void check(uniqueApplications.map((app) => app.appId))}>
          <RefreshCw size={16} className={busy ? 'animate-spin' : ''} aria-hidden="true" />
          {busy ? 'Denetleniyor…' : 'Tümünü denetle'}
        </button>
      </div>
      {lastRun && <p className="text-xs opacity-70">Son denetim: {lastRun} · {reachableCount}/{testedCount} adres yanıt verdi.</p>}
      {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-700 dark:text-red-300">{error}</p>}
      <ul className="grid gap-2 sm:grid-cols-2">
        {uniqueApplications.map((app) => {
          const result = results[app.appId];
          return (
            <li key={app.appId} className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-current/10 px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{app.name}</p>
                <p className="text-xs opacity-70">
                  {!result ? 'Henüz denetlenmedi' : result.reachable
                    ? `Ulaşılabilir · HTTP ${result.status ?? '—'} · ${result.durationMs} ms`
                    : 'Yanıt alınamadı'}
                </p>
                {result && <p className="text-xs opacity-60">{result.message}</p>}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${!result ? 'bg-black/5 dark:bg-white/10' : result.reachable ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-red-500/10 text-red-700 dark:text-red-300'}`}>
                  {!result ? 'Bekliyor' : result.reachable ? 'HTTP yanıtı var' : 'Yanıt yok'}
                </span>
                <button type="button" className="min-h-8 rounded-md px-2 text-xs font-semibold underline underline-offset-2 disabled:opacity-50"
                  disabled={busy} onClick={() => void check([app.appId])}>Tekrar denetle</button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-xs opacity-65">HTTP 2xx, 3xx veya 4xx yanıtı adresin yanıt verdiğini gösterir; 5xx ve zaman aşımı hata sayılır. Bu test giriş, uygulama içi API, Firebase, Gemini veya veri eşitlemesini doğrulamaz. Her uygulamayı ayrı ayrı yeniden denetleyebilirsin.</p>
    </section>
  );
}
