import { lazy, Suspense, useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ExternalDataPanel } from './ExternalDataPanel';
import { independentSourceUrl } from './liveApplications';

const AutoMusicPro = lazy(() => import('../../modules/atolye/AutoMusicProModule').then((module) => ({ default: module.AutoMusicProModule })));

export function IndependentWorkspacePage() {
  const { appId = '' } = useParams();
  const sourceUrl = independentSourceUrl(appId);
  const isMusic = appId === 'automusicpro';
  const isWrittenAssistant = appId === 'yazili-asistani';

  useEffect(() => {
    const previous = document.title;
    if (isMusic) document.title = 'AutoMusicPro | Çalışma alanı';
    if (isWrittenAssistant) document.title = 'Öğretmen Asistanı | Dijital Evren';
    return () => { document.title = previous; };
  }, [isMusic, isWrittenAssistant]);

  if (!sourceUrl && !isMusic) return <Navigate to="/entegrasyonlar" replace />;

  if (isWrittenAssistant && sourceUrl) return (
    <main className="fixed inset-0 z-50 h-[100dvh] w-screen overflow-hidden bg-white">
      <p role="status" className="absolute inset-0 grid place-items-center text-sm text-gray-500">Öğretmen Asistanı açılıyor…</p>
      <iframe
        title="Öğretmen Asistanı"
        src={sourceUrl}
        className="relative block h-full min-h-0 w-full border-0"
        loading="eager"
        referrerPolicy="strict-origin-when-cross-origin"
        allow="clipboard-read; clipboard-write"
      />
    </main>
  );

  if (sourceUrl) return (
    <main className="mx-auto max-w-xl space-y-4 px-4 py-10">
      <h1 className="text-2xl font-semibold">Bağımsız uygulama</h1>
      <a href={sourceUrl} rel="noreferrer" className="block underline">Uygulama sitesine git</a>
      <Link to="/entegrasyonlar" className="block text-sm underline">Uygulama listesine dön</Link>
    </main>
  );

  return (
    <main className="mx-auto grid min-h-screen w-full max-w-6xl content-start gap-6 px-4 py-5 sm:px-6">
      <header className="flex flex-wrap gap-3 border-b border-current/15 pb-3 text-sm">
        <Link to="/entegrasyonlar" className="underline">Uygulama listesi</Link>
        <Link to={`/ayarlar?uygulama=${appId}#uygulama-yedekleri`} className="underline">Yedek aktarımı</Link>
      </header>
      {isMusic && <ExternalDataPanel appId={appId} moduleRoute="/modul/automusicpro" />}
      <Suspense fallback={<p role="status">Uygulama açılıyor…</p>}>
        <AutoMusicPro />
      </Suspense>
    </main>
  );
}
