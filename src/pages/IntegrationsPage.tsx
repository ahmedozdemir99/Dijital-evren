import { useState } from 'react';
import {
  BookHeart, BookOpen, BookOpenCheck, ChartNoAxesCombined, Compass, CookingPot, FilePenLine, FolderOpen, Gamepad2, GraduationCap,
  LibraryBig, MessagesSquare, MoonStar, Music2, NotebookPen, Quote, Trophy, X,
} from 'lucide-react';
import { Navigate, useLocation } from 'react-router-dom';
import { EXISTING_APPS_LIST } from '../core/registry/modules';
import { IndependentApplicationLink } from '../integrations/shared/IndependentApplicationLink';

const appearance: Record<string, { color: string; icon: typeof BookOpen }> = {
  'dijital-kutuphanem': { color: 'blue', icon: LibraryBig },
  'alinti-defterim': { color: 'teal', icon: Quote },
  'sohbet-arsivi': { color: 'amber', icon: MessagesSquare },
  'siir-deryasi': { color: 'rose', icon: BookOpen },
  automusicpro: { color: 'violet', icon: Music2 },
  'mihrap-ve-minber': { color: 'indigo', icon: GraduationCap },
  'namaz-yolculugum': { color: 'pink', icon: MoonStar },
  'bugun-ne-yesem': { color: 'orange', icon: CookingPot },
  haftaizi: { color: 'emerald', icon: Compass },
  'bilge-akademi': { color: 'slate', icon: BookOpenCheck },
  'zeka-pro-ligi': { color: 'lime', icon: Trophy },
  'deneme-analiz': { color: 'red', icon: ChartNoAxesCombined },
  'matematik-bilgi-yarismasi': { color: 'amber', icon: Trophy },
  'kulliyat-gunlugum': { color: 'emerald', icon: NotebookPen },
  'oyun-kulubu': { color: 'emerald', icon: Gamepad2 },
  'ogretmen-dosyasi': { color: 'amber', icon: FolderOpen },
  'yazili-asistani': { color: 'indigo', icon: FilePenLine },
  'carpim-adasi': { color: 'teal', icon: X },
  'konu-kartlari': { color: 'violet', icon: BookOpen },
  'hayal-defteri': { color: 'rose', icon: NotebookPen },
  'tekamul-yolunda-v4': { color: 'emerald', icon: BookHeart },
};

// First-party app marks, served by this portal instead of external hosts.
const localLogos = new Set([
  'alinti-defterim',
  'automusicpro',
  'bilge-akademi',
  'bugun-ne-yesem',
  'carpim-adasi',
  'deneme-analiz',
  'matematik-bilgi-yarismasi',
  'dijital-kutuphanem',
  'hayal-defteri',
  'haftaizi',
  'konu-kartlari',
  'kulliyat-gunlugum',
  'mihrap-ve-minber',
  'namaz-yolculugum',
  'ogretmen-dosyasi',
  'oyun-kulubu',
  'siir-deryasi',
  'sohbet-arsivi',
  'yazili-asistani',
  'zeka-pro-ligi',
  'tekamul-yolunda-v4',
]);

export const applications = [
  ...EXISTING_APPS_LIST,
  { appId: 'bilge-akademi', name: 'Bilge Akademi' },
  { appId: 'zeka-pro-ligi', name: 'Zekâ Pro Ligim' },
  { appId: 'deneme-analiz', name: 'LGS Deneme Analiz' },
  { appId: 'matematik-bilgi-yarismasi', name: 'Matematik Bilgi Yarışması' },
  { appId: 'kulliyat-gunlugum', name: 'Külliyat Günlüğüm' },
  { appId: 'oyun-kulubu', name: 'Oyun Kulübü' },
  { appId: 'ogretmen-dosyasi', name: 'Denetim Dosyası' },
  { appId: 'yazili-asistani', name: 'Öğretmen Asistanı' },
  { appId: 'carpim-adasi', name: 'Çarpım Adası' },
  { appId: 'konu-kartlari', name: 'Konu Kartları' },
  { appId: 'hayal-defteri', name: 'Hayal Defteri' },
  { appId: 'tekamul-yolunda-v4', name: 'Tekâmül Yolunda' },
  { appId: 'haftaizi', name: 'Haftaİzi' },
];

const USE_KEY = 'evren.apps.opens.v1';

function readOpens(): Record<string, number> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(USE_KEY) ?? '{}');
    return value && typeof value === 'object' ? value as Record<string, number> : {};
  } catch { return {}; }
}

function countOpen(appId: string) {
  const opens = readOpens();
  try { localStorage.setItem(USE_KEY, JSON.stringify({ ...opens, [appId]: (opens[appId] ?? 0) + 1 })); } catch { /* storage kapalıysa sıra değişmez */ }
}

export function ApplicationLauncher() {
  // Sıra sayfa açılırken belirlenir; dokunurken simgeler yer değiştirmez.
  const [ordered] = useState(() => {
    const opens = readOpens();
    return [...applications].sort((a, b) => (opens[b.appId] ?? 0) - (opens[a.appId] ?? 0));
  });
  return (
    <nav id="uygulamalar" aria-labelledby="applications-title" className="scroll-mt-24">
      <h1 id="applications-title" className="text-xl font-semibold sm:text-2xl">Uygulamalar</h1>
      <ul className="mt-3 grid grid-cols-3 gap-x-2 gap-y-2 text-center sm:grid-cols-4 sm:gap-y-7 min-[900px]:grid-cols-5 min-[1280px]:grid-cols-6 min-[1600px]:grid-cols-7">
        {ordered.map(({ appId, name }) => {
          const { color, icon: Icon } = appearance[appId] ?? { color: 'blue', icon: BookOpen };
          return (
            <li key={appId} id={appId} onClick={() => countOpen(appId)} className="min-w-0 h-full scroll-mt-24">
              <IndependentApplicationLink appId={appId}
                className="group flex h-full flex-col items-center gap-2 rounded-2xl px-1 py-2 text-center text-[0.8125rem] font-semibold leading-snug focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C6B32] dark:focus-visible:outline-[#D6B782] sm:text-sm">
                <span aria-hidden="true" data-menu-color={color}
                  className="menu-link relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-[1.125rem] group-hover:shadow-md sm:size-20">
                    <Icon className="size-7 sm:size-8" width={28} height={28} strokeWidth={2} />
                    {localLogos.has(appId) && (
                      <img alt="" src={`/app-logos/${appId}.${["tekamul-yolunda-v4", "autovision", "bizbize-riders", "haftaizi"].includes(appId) ? "svg" : "png"}`} width={144} height={144} decoding="async"
                        className="absolute inset-0 size-full object-contain"
                        onError={({ currentTarget }) => { currentTarget.hidden = true; }} />
                    )}
                </span>
                <span className="flex min-h-10 max-w-full items-start justify-center wrap-anywhere">{name}<span className="sr-only"> (yeni sekmede açılır)</span></span>
              </IndependentApplicationLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function IntegrationsPage() {
  const { hash } = useLocation();
  const destination = hash === '#yap-hamleni' ? '#oyun-kulubu' : hash;
  return <Navigate replace to={'/' + (destination || '#uygulamalar')} />;
}
