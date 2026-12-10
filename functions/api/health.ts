export const onRequestGet = () => Response.json({
  status: 'ok', app: 'Dijital Evrenim',
}, { headers: { 'Cache-Control': 'no-store' } });
