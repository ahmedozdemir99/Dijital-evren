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
    if (isWrittenAssistant) document.title = 'Yazılı Asistanı | Dijital Evren';
    return () => { document.title = previous; };
  }, [isMusic, isWrittenAssistant]);

  if (!sourceUrl && !isMusic) return <Navigate to="/entegrasyonlar" replace />;

  if (isWrittenAssistant && sourceUrl) return (
    <main className="mx-auto flex min-h-[calc(100dvh-5rem)] w-full max-w-7xl flex-col gap-3 px-2 py-3 sm:px-4">
      <header className="flex flex-wrap items-center justify-between gap-3 px-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A98243]">Dijital Evren · Eğitim araçları</p>
          <h1 className="text-2xl font-semibold">Yazılı Asistanı</h1>
          <p className="text-sm text-current/65">Uygulama, Dijital Evren çalışma alanında açılıyor.</p>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">
          <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-current/20 px-3 underline">
            Yeni sekmede aç
          </a>
          <Link to="/" className="inline-flex min-h-10 items-center rounded-lg border border-current/20 px-3 underline">Evrene dön</Link>
        </div>
      </header>
      <section className="min-h-[70vh] flex-1 overflow-hidden rounded-2xl border border-current/15 bg-white dark:bg-[#182533]">
        <iframe
          title="Yazılı Asistanı"
          src={sourceUrl}
          className="h-[78vh] min-h-[620px] w-full border-0 bg-white"
          loading="eager"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="clipboard-read; clipboard-write"
        />
      </section>
      <p className="px-2 text-xs text-current/60">Not: Bu görünüm mevcut Yazılı Asistanı uygulamasını Evren içinde açar. Uygulamanın kendi giriş ve kayıt altyapısı korunur.</p>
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
