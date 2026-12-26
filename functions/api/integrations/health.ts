import { productionSupabase } from '../../../src/core/services/productionSupabase';
import { INDEPENDENT_APPLICATIONS } from '../../../src/integrations/shared/liveApplications';

interface Env {
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
}

const json = (body: Record<string, unknown>, status = 200) => Response.json(body, {
  status,
  headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Vary': 'Origin' },
});

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }): Promise<Response> => {
  const origin = request.headers.get('Origin');
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) return json({ error: 'Bu istek kaynağına izin verilmiyor.' }, 403);
    } catch { return json({ error: 'Geçersiz istek kaynağı.' }, 403); }
  }

  const token = (request.headers.get('Authorization') || '').match(/^Bearer\\s+(.+)$/i)?.[1];
  if (!token) return json({ error: 'Oturum açmanız gerekiyor.' }, 401);

  const supabaseUrl = (env.SUPABASE_URL || productionSupabase.url).replace(/\\/$/, '');
  const publishableKey = env.SUPABASE_PUBLISHABLE_KEY || productionSupabase.publishableKey;
  try {
    const auth = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: publishableKey, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(7000),
    });
    if (!auth.ok) return json({ error: 'Oturum doğrulanamadı. Yeniden giriş yapın.' }, 401);
  } catch { return json({ error: 'Oturum doğrulama hizmetine ulaşılamadı.' }, 503); }

  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return json({ error: 'İstek gövdesi geçerli JSON olmalıdır.' }, 400); }

  if (!Array.isArray(body.appIds) || body.appIds.length < 1 || body.appIds.length > 8 ||
      !body.appIds.every((id) => typeof id === 'string' && Object.hasOwn(INDEPENDENT_APPLICATIONS, id))) {
    return json({ error: 'En fazla 8 bilinen uygulama seçilebilir.' }, 400);
  }

  const results = await Promise.all((body.appIds as string[]).map(async (appId) => {
    const url = INDEPENDENT_APPLICATIONS[appId];
    const started = Date.now();
    try {
      // Fixed registry URLs only; redirects are not followed to prevent URL-based SSRF.
      const response = await fetch(url, {
        method: 'HEAD',
        redirect: 'manual',
        headers: { 'User-Agent': 'Dijital-Evren-Health-Check/1.0' },
        signal: AbortSignal.timeout(8000),
      });
      const reachable = response.status >= 200 && response.status < 500;
      return {
        appId,
        reachable,
        status: response.status,
        checkedAt: new Date().toISOString(),
        durationMs: Date.now() - started,
        message: response.status >= 500 ? 'Sunucu hata yanıtı verdi.' :
          response.status >= 400 ? 'Sunucuya ulaşıldı; erişim veya sayfa yanıtı kısıtlı.' :
          response.status >= 300 ? 'Yönlendirme yanıtı alındı; yönlendirme takip edilmedi.' :
          'Sunucu yanıt verdi.',
      };
    } catch {
      return {
        appId,
        reachable: false,
        status: null,
        checkedAt: new Date().toISOString(),
        durationMs: Date.now() - started,
        message: 'Sunucuya ulaşılamadı veya zaman aşımı oluştu.',
      };
    }
  }));

  return json({ results });
};

export const onRequest = (context: { request: Request; env: Env }) => {
  if (context.request.method === 'POST') return onRequestPost(context);
  if (context.request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { Allow: 'POST, OPTIONS', 'Cache-Control': 'no-store' } });
  }
  return json({ error: 'Yalnızca POST istekleri desteklenir.' }, 405);
};
