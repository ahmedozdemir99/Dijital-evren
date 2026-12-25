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
  'karadeniz-asistani': { color: 'cyan', icon: Compass },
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
  'bizbize-riders': { color: 'orange', icon: Compass },
  autovision: { color: 'slate', icon: Compass },
};

// First-party app marks, served by this portal instead of external hosts.
const localLogos = new Set([
  'alinti-defterim',
  'automusicpro',
  'autovision',
  'bilge-akademi',
  'bizbize-riders',
  'bugun-ne-yesem',
  'carpim-adasi',
  'deneme-analiz',
  'matematik-bilgi-yarismasi',
  'dijital-kutuphanem',
  'hayal-defteri',
  'karadeniz-asistani',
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
  { appId: 'ogretmen-dosyasi', name: 'Öğretmen Dosyası' },
  { appId: 'yazili-asistani', name: 'Yazılı Asistanı' },
  { appId: 'carpim-adasi', name: 'Çarpım Adası' },
  { appId: 'konu-kartlari', name: 'Konu Kartları' },
  { appId: 'hayal-defteri', name: 'Hayal Defteri' },
  { appId: 'tekamul-yolunda-v4', name: 'Tekâmül Yolunda' },
  { appId: 'bizbize-riders', name: 'Bizbize Riders' },
  { appId: 'autovision', name: 'AutoVision' },
];

export function ApplicationLauncher() {
  return (
    <nav id="uygulamalar" aria-labelledby="applications-title" className="scroll-mt-24">
      <h1 id="applications-title" className="text-3xl font-semibold sm:text-4xl">Uygulamalar</h1>
      <ul className="mt-5 grid grid-cols-3 gap-x-2 gap-y-5 text-center sm:gap-y-7 min-[900px]:grid-cols-5">
        {applications.map(({ appId, name }) => {
          const { color, icon: Icon } = appearance[appId] ?? { color: 'blue', icon: BookOpen };
          return (
            <li key={appId} id={appId} className="min-w-0 scroll-mt-24">
              <IndependentApplicationLink appId={appId}
                className="group flex h-full flex-col items-center gap-2 rounded-2xl px-1 py-1 text-[0.8125rem] font-semibold leading-snug focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C6B32] dark:focus-visible:outline-[#D6B782] sm:text-sm">
                <span aria-hidden="true" data-menu-color={color}
                  className="menu-link relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-[1.125rem] group-hover:shadow-md sm:size-20">
                    <Icon className="size-7 sm:size-8" width={28} height={28} strokeWidth={2} />
                    {localLogos.has(appId) && (
                      <img alt="" src={`/app-logos/${appId}.${["tekamul-yolunda-v4", "autovision"].includes(appId) ? "svg" : "png"}`} width={144} height={144} decoding="async"
                        className="absolute inset-0 size-full object-contain"
                        onError={({ currentTarget }) => { currentTarget.hidden = true; }} />
                    )}
                </span>
                <span className="max-w-full wrap-anywhere">{name}<span className="sr-only"> (yeni sekmede açılır)</span></span>
              </IndependentApplicationLink>
              {(appId === 'bizbize-riders' || appId === 'autovision') && (
                <a
                  href={`/app-logos/${appId}.${appId === 'autovision' ? 'svg' : 'png'}`}
                  download={`${appId}-ikon.${appId === 'autovision' ? 'svg' : 'png'}`}
                  className="text-[0.65rem] font-medium text-slate-500 underline underline-offset-2 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                  aria-label={`${name} ikonunu indir`}
                >
                  İkonu indir
                </a>
              )}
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
