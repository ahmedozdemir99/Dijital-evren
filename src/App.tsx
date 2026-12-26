import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ModuleErrorBoundary } from './components/common/ModuleErrorBoundary';
import { AppShell } from './components/layout/AppShell';
import { independentApplicationHref } from './integrations/shared/liveApplications';
import { useAppStore } from './store/useAppStore';

// Keep route-level screens in separate chunks so the first screen downloads less code.
const CommandPage = lazy(() => import('./pages/CommandPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const IntegrationsPage = lazy(() => import('./pages/IntegrationsPage').then((m) => ({ default: m.IntegrationsPage })));
const IndependentWorkspacePage = lazy(() => import('./integrations/shared/IndependentWorkspacePage').then((m) => ({ default: m.IndependentWorkspacePage })));

// Core Ecosystem Pages
function MihrapApplicationRedirect() {
  const href = independentApplicationHref('mihrap-ve-minber');
  useEffect(() => {
    window.location.replace(href);
  }, [href]);

  return <a href={href} className="underline">Mihrap ve Minber’i aç</a>;
}

const IntegratedApplicationPage = lazy(() =>
  import('./integrations/shared/IntegratedApplicationPage').then((m) => ({ default: m.IntegratedApplicationPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

const KomutanLogarPage = lazy(() => import('./pages/KomutanLogarPage'));

const CollectionsPage = lazy(() =>
  import('./pages/CollectionsPage').then((m) => ({ default: m.CollectionsPage }))
);

const ModuleWorkspacePage = lazy(() =>
  import('./pages/ModuleWorkspacePage').then((m) => ({ default: m.ModuleWorkspacePage }))
);

const PoetrySeaModule = lazy(() =>
  import('./modules/irfan/PoetrySeaModule').then((m) => ({ default: m.PoetrySeaModule }))
);

const DigitalLibraryModule = lazy(() =>
  import('./modules/idrak/DigitalLibraryModule').then((m) => ({ default: m.DigitalLibraryModule }))
);
const QuoteNotebookModule = lazy(() =>
  import('./modules/idrak/QuoteNotebookModule').then((m) => ({ default: m.QuoteNotebookModule }))
);
const ChatArchiveModule = lazy(() =>
  import('./modules/idrak/ChatArchiveModule').then((m) => ({ default: m.ChatArchiveModule }))
);
const AutoMusicProModule = lazy(() =>
  import('./modules/atolye/AutoMusicProModule').then((m) => ({ default: m.AutoMusicProModule }))
);

// Tekâmül (3 Modules)
const PrayerJourneyModule = lazy(() =>
  import('./modules/tekamul/PrayerJourneyModule').then((m) => ({ default: m.PrayerJourneyModule }))
);

// Hayat (2 Modules)
const KaradenizAssistantModule = lazy(() =>
  import('./modules/hayat/KaradenizAssistantModule').then((m) => ({
    default: m.KaradenizAssistantModule,
  }))
);
const WhatToEatModule = lazy(() =>
  import('./modules/hayat/WhatToEatModule').then((m) => ({ default: m.WhatToEatModule }))
);

function RouteLoader() {
  return (
    <div className="py-12 space-y-4 animate-pulse">
      <div className="h-7 w-56 rounded-lg bg-black/10 dark:bg-white/10" />
      <div className="h-32 w-full rounded-xl bg-black/5 dark:bg-white/5" />
    </div>
  );
}

export default function App() {
  const { initialized, loading, error, preferences, init } = useAppStore();

  useEffect(() => {
    init();
  }, [init]);

  // Synchronize dark/light/system theme on <html>
  useEffect(() => {
    const root = document.documentElement;
    const apply = (isDark: boolean) => {
      if (isDark) root.classList.add('dark');
      else root.classList.remove('dark');
    };

    if (preferences.theme === 'dark') {
      apply(true);
      return;
    }
    if (preferences.theme === 'light') {
      apply(false);
      return;
    }

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    apply(mq.matches);
    const handler = (e: MediaQueryListEvent) => apply(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [preferences.theme]);

  // Synchronize accessibility preferences on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('font-large', preferences.fontScale === 'large');
    root.classList.toggle('high-contrast', Boolean(preferences.highContrast));
    root.classList.toggle('reduced-motion', Boolean(preferences.reducedMotion));
  }, [preferences.fontScale, preferences.highContrast, preferences.reducedMotion]);

  if (!initialized && loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#10151E] text-[#F1F3F5] p-6">
        <p className="font-serif text-2xl font-semibold text-[#D6B782]">Dijital Evrenim</p>
        <p className="text-xs text-[#9BA7B6] mt-2">Yerel bilgi katmanı hazırlanıyor...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#10151E] text-[#F1F3F5] p-6">
        <div className="max-w-md p-6 rounded-xl bg-[#1C2633] border border-red-500/30 space-y-3">
          <h1 className="text-xl font-semibold">Başlatma Hatası</h1>
          <p className="text-sm text-[#9BA7B6]">{error}</p>
          <button
            type="button"
            onClick={() => init()}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-[#D6B782] text-[#10151E]"
          >
            Tekrar Dene
          </button>
        </div>
      </div>
    );
  }

  const wrap = (name: string, node: React.ReactNode) => (
    <ModuleErrorBoundary moduleName={name}>{node}</ModuleErrorBoundary>
  );

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/uygulamalar/bizbize-riders/*" element={<Navigate to="/#uygulamalar" replace />} />
        <Route path="/uygulamalar/:appId" element={<Suspense fallback={<RouteLoader />}>
          {wrap('Uygulama', <IndependentWorkspacePage />)}
        </Suspense>} />
        <Route path="*" element={<AppShell>
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/" element={wrap('Ana Kontrol Paneli', <DashboardPage />)} />
            <Route path="/entegrasyonlar/bizbize-riders/*" element={<Navigate to="/#uygulamalar" replace />} />
            <Route path="/entegrasyonlar/:appId" element={wrap('Bağımsız uygulama', <IntegratedApplicationPage />)} />
            <Route path="/entegrasyonlar" element={wrap('Entegrasyonlar', <IntegrationsPage />)} />
            <Route path="/komuta" element={wrap("Komuta Merkezi", <CommandPage />)} />
            <Route path="/komutan-logar" element={wrap("Komutan Logar", <KomutanLogarPage />)} />
            <Route path="/gunce" element={<Navigate replace to="/komuta" />} />
            <Route path="/koleksiyonlar" element={wrap('Koleksiyonlar', <CollectionsPage />)} />
            <Route path="/ayarlar" element={wrap('Ayarlar', <SettingsPage />)} />

            <Route path="/modul/siir-deryasi" element={wrap('Şiir Deryası', <PoetrySeaModule />)} />

            <Route path="/modul/dijital-kutuphanem" element={wrap('Dijital Kütüphanem', <DigitalLibraryModule />)} />
            <Route path="/modul/alinti-defterim" element={wrap('Alıntı Defterim', <QuoteNotebookModule />)} />
            <Route path="/modul/sohbet-arsivi" element={wrap('Sohbet Arşivi', <ChatArchiveModule />)} />


            <Route path="/modul/automusicpro" element={wrap('AutoMusicPro', <AutoMusicProModule />)} />

            <Route path="/modul/mihrap-ve-minber/akademi" element={<MihrapApplicationRedirect />} />
            <Route path="/modul/mihrap-ve-minber" element={<MihrapApplicationRedirect />} />
            <Route path="/modul/namaz-yolculugum" element={wrap('Namaz Yolculuğum', <PrayerJourneyModule />)} />

            <Route path="/modul/karadeniz-asistani" element={wrap('Karadeniz Asistanı', <KaradenizAssistantModule />)} />
            <Route path="/modul/bugun-ne-yesem" element={wrap('Bugün Ne Yesem', <WhatToEatModule />)} />

            <Route path="/modul/bizbize-riders/*" element={<Navigate to="/#uygulamalar" replace />} />
            <Route path="/modul/tekamul-yolunda/*" element={<Navigate to="/#uygulamalar" replace />} />
            <Route path="/modul/:moduleId/calisma" element={wrap('Çalışma defteri', <ModuleWorkspacePage />)} />
            <Route path="/modul/*" element={<Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AppShell>} />
      </Routes>
    </BrowserRouter>
  );
}
