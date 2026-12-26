import { Bot, Cloud, Search, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../../store/useAppStore';
import { UniversalSearchModal } from '../common/UniversalSearchModal';
import { OfflineIndicator } from '../pwa/PWAInstallButton';

const utilityLink = 'inline-flex min-h-11 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/10 sm:px-3 sm:text-sm';

export function AppShell({ children }: { children: React.ReactNode }) {
  const setSearchOpen = useAppStore((state) => state.setSearchOpen);

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#141923] dark:bg-[#10151E] dark:text-[#F1F3F5]">
      <header className="sticky top-0 z-30 border-b border-black/10 bg-[#F7F5F0]/95 backdrop-blur-md dark:border-white/10 dark:bg-[#10151E]/95">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-1 px-3 sm:gap-4 sm:px-6">
          <Link to="/" className="flex shrink-0 items-center gap-1.5 whitespace-nowrap font-serif text-base font-semibold min-[360px]:text-lg sm:gap-2 sm:text-2xl">
            <img src="/icons/evrenim-orbit.svg" alt="" width={28} height={28} className="size-7 shrink-0 sm:size-9" />
            <span className="leading-tight">Dijital Evrenim</span>
          </Link>
          <nav aria-label="Ana gezinme" className="hidden items-center gap-1 xl:flex">
            <Link to="/#uygulamalar" className={utilityLink}>Uygulamalar</Link>
            <Link to="/komuta" className={utilityLink}>Komuta Merkezi</Link>
            <Link to="/komutan-logar" className={utilityLink} aria-label="Komutan Logar" title="Komutan Logar"><Bot aria-hidden="true" className="size-5" /></Link>
            <Link to="/koleksiyonlar" className={utilityLink}>Koleksiyonlar</Link>
          </nav>
          <div className="flex shrink-0 items-center gap-0.5" aria-label="Arama, hesap ve yedekleme">
            <button type="button" onClick={() => setSearchOpen(true)} aria-label="Kayıtlarda ara" className={utilityLink}><Search aria-hidden="true" className="size-4 shrink-0" /><span className="hidden sm:inline">Ara</span></button>
            <Link to="/ayarlar#profil" aria-label="Profil" className={utilityLink}><UserRound aria-hidden="true" className="size-4 shrink-0" /><span className="hidden sm:inline">Profil</span></Link>
            <Link to="/ayarlar#yedekleme" aria-label="Yedekleme" className={utilityLink}><Cloud aria-hidden="true" className="size-4 shrink-0" /><span className="hidden sm:inline">Yedekleme</span></Link>
          </div>
        </div>
      </header>
      <main id="main-content" className="mx-auto w-full min-w-0 max-w-7xl px-4 pt-6 pb-[calc(2rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-9 xl:px-8 2xl:px-10 2xl:pt-10">
        {children}
      </main>
      <OfflineIndicator />
      <UniversalSearchModal />
    </div>
  );
}
