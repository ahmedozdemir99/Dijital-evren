import { productionSupabase } from '../../../src/core/services/productionSupabase';

interface Env {
  GEMINI_API_KEY?: string;
  AI_ALLOWED_USER_IDS?: string;
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
}

interface ChatMessage { role: 'user' | 'model'; text: string }

const json = (body: Record<string, unknown>, status = 200) => Response.json(body, {
  status,
  headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Vary': 'Origin' },
});

function parseHistory(value: unknown): ChatMessage[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 12) return null;
  const result: ChatMessage[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') return null;
    const message = item as Record<string, unknown>;
    if ((message.role !== 'user' && message.role !== 'model') ||
        typeof message.text !== 'string' || !message.text.trim() || message.text.length > 6000) return null;
    result.push({ role: message.role, text: message.text.trim() });
  }
  return result;
}

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }): Promise<Response> => {
  const origin = request.headers.get('Origin');
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) return json({ error: 'Bu istek kaynağına izin verilmiyor.' }, 403);
    } catch { return json({ error: 'Geçersiz istek kaynağı.' }, 403); }
  }

  const apiKey = env.GEMINI_API_KEY?.trim();
  const ids = new Set((env.AI_ALLOWED_USER_IDS || '').split(/[\s,;]+/).map((id) => id.trim()).filter(Boolean));
  if (!apiKey || ids.size === 0) return json({ error: 'Komutan Logar'ın sunucu yapılandırması eksik.' }, 503);

  const token = (request.headers.get('Authorization') || '').match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return json({ error: 'Oturum açmanız gerekiyor.' }, 401);

  const supabaseUrl = (env.SUPABASE_URL || productionSupabase.url).replace(/\/$/, '');
  const publishableKey = env.SUPABASE_PUBLISHABLE_KEY || productionSupabase.publishableKey;
  let userId = '';
  try {
    const auth = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: publishableKey, Authorization: `Bearer ${token}` },
    });
    if (!auth.ok) return json({ error: 'Oturum doğrulanamadı. Yeniden giriş yapın.' }, 401);
    const user = await auth.json() as { id?: string };
    userId = typeof user.id === 'string' ? user.id : '';
  } catch { return json({ error: 'Oturum doğrulama hizmetine ulaşılamadı.' }, 503); }

  if (!userId || !ids.has(userId)) return json({ error: 'Bu hesap Evren Asistanı kullanımı için yetkilendirilmemiş.' }, 403);

  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return json({ error: 'İstek gövdesi geçerli JSON olmalıdır.' }, 400); }

  const prompt = typeof body.message === 'string' ? body.message : typeof body.prompt === 'string' ? body.prompt : '';
  if (!prompt.trim() || prompt.length > 12000) return json({ error: 'Mesaj boş olamaz ve 12.000 karakteri aşamaz.' }, 400);
  const history = parseHistory(body.history);
  if (!history) return json({ error: 'Sohbet geçmişi geçersiz veya çok uzun.' }, 400);

  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: `Senin adın Komutan Logar. Dijital Evrenim'in TEK ve merkezi yapay zekâ asistanısın; ayrı uzman botlar varmış gibi davranma. Türkçe konuş. Kullanıcının öğretmenlik, matematik, edebiyat, tarih, felsefe, araştırma, günlük planlama ve Dijital Evren uygulamalarındaki çalışmalarına yardımcı ol. Dijital Evren'deki bir uygulamada gerçekten işlem yaptığını iddia etme; yalnızca bu sohbet üzerinden yapabildiğin işleri açıkça belirt. Güncel veya doğrulanması gereken konularda kaynak ihtiyacını söyle, bilmediğin bilgiyi uydurma. Kısa, anlaşılır, güvenli ve saygılı yanıt ver.` }] },
        contents: [...history.map(({ role, text }) => ({ role, parts: [{ text }] })), { role: 'user', parts: [{ text: prompt.trim() }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) return json({ error: response.status === 429 ? 'Asistan şu anda yoğun. Biraz sonra tekrar deneyin.' : 'Yapay zekâ hizmetinden yanıt alınamadı.' }, 502);
    const result = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
    const reply = result.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim();
    if (!reply) return json({ error: 'Asistan boş yanıt döndürdü. Yeniden deneyin.' }, 502);
    return json({ reply, text: reply });
  } catch { return json({ error: 'Asistana şu anda ulaşılamıyor. Biraz sonra tekrar deneyin.' }, 502); }
};


// Backward-compatible adapter for the Node worker and existing unit tests.
export const onRequest = (context: { request: Request; env: Env }) => {
  if (context.request.method === 'POST') return onRequestPost(context);
  if (context.request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { Allow: 'POST, OPTIONS', 'Cache-Control': 'no-store' } });
  }
  return json({ error: 'Yalnızca POST istekleri desteklenir.' }, 405);
};
