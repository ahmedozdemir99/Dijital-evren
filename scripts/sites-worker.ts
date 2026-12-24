import { onRequest as assistant } from '../functions/api/ai/assist';
import { onRequestGet } from '../functions/api/health';

interface Env {
  GEMINI_API_KEY?: string;
  AI_ALLOWED_USER_IDS?: string;
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/health' && request.method === 'GET') return onRequestGet();
    if (url.pathname === '/api/ai/assist') return assistant({ request, env });
    if (url.pathname.startsWith('/api/')) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });

    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 404 || request.method !== 'GET' ||
      !request.headers.get('Accept')?.includes('text/html') || /\.[^/]+$/.test(url.pathname)) return asset;
    return env.ASSETS.fetch(new Request(new URL('/', url), { headers: request.headers }));
  },
};
