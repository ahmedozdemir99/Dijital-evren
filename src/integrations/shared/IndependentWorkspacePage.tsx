import { lazy, Suspense, useEffect } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { ExternalDataPanel } from './ExternalDataPanel';
import { independentSourceUrl } from './liveApplications';

const AutoMusicPro = lazy(() => import('../../modules/atolye/AutoMusicProModule').then((module) => ({ default: module.AutoMusicProModule })));

export function IndependentWorkspacePage() {
  const { appId = '' } = useParams();
  const sourceUrl = independentSourceUrl(appId);
  const isMusic = appId === 'automusicpro';

  useEffect(() => {
    const previous = document.title;
    document.title = isMusic ? 'AutoMusicPro | Çalışma alanı' : 'Dijital Evren | Uygulama';
    return () => { document.title = previous; };
  }, [isMusic, appId]);

  if (!sourceUrl && !isMusic) return <Navigate to="/entegrasyonlar" replace />;

  if (sourceUrl) return (
    <main className="fixed inset-0 z-[100] h-[100dvh] w-screen overflow-hidden bg-black">
      <iframe
        title={appId}
        src={sourceUrl}
        className="absolute inset-0 block h-[100dvh] min-h-0 w-full border-0"
        loading="eager"
        referrerPolicy="strict-origin-when-cross-origin"
        allow="clipboard-read; clipboard-write; camera; microphone; geolocation; fullscreen; autoplay"
        allowFullScreen
      />
    </main>
  );

  return (
    <main className="mx-auto grid min-h-screen w-full max-w-6xl content-start gap-6 px-4 py-5 sm:px-6">
      {isMusic && <ExternalDataPanel appId={appId} moduleRoute="/modul/automusicpro" />}
      <Suspense fallback={<p role="status">Uygulama açılıyor…</p>}>
        <AutoMusicPro />
      </Suspense>
    </main>
  );
}
