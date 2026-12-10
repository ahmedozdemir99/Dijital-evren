// A stale app bundle or bookmarked URL must never start AI work.
export const onRequest = () => Response.json({ error: 'Evren Asistanı kaldırıldı.' }, {
  status: 410,
  headers: { 'Cache-Control': 'no-store' },
});
