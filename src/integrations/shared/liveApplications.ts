export const INDEPENDENT_APPLICATIONS: Record<string, string> = {
  'dijital-kutuphanem': 'https://dijital-k-t-phanem.ai.studio/',
  'alinti-defterim': 'https://al-nt-defterim.pages.dev/',
  'sohbet-arsivi': 'https://sohbet-arsivi-ejs.pages.dev/',
  'siir-deryasi': 'https://siir-deryasi.pages.dev/',
  'mihrap-ve-minber': 'https://mihrap-ve-mimber.pages.dev/',
  'namaz-yolculugum': 'https://namaz-yolculugum.pages.dev/',
  'bugun-ne-yesem': 'https://bugun-ne-yesem.pages.dev/',
  'karadeniz-asistani': 'https://karadeniz-asistani.pages.dev/',
  haftaizi: 'https://haftaizi-git-main-ahmet-1b51.vercel.app/',
  automusicpro: 'https://automusicprofinal.pages.dev/',
  'bilge-akademi': 'https://bilge-akademi4.pages.dev/',
  'zeka-pro-ligi': 'https://zeka-pro-ligim.pages.dev/',
  'deneme-analiz': 'https://deneme-analiz-amk.pages.dev/',
  'matematik-bilgi-yarismasi': 'https://matematik-yarismasi.pages.dev/',
  'kulliyat-gunlugum': 'https://kulliyatgunlugum.pages.dev/',
  'oyun-kulubu': 'https://turnuva-satranc.vercel.app/',
  'ogretmen-dosyasi': 'https://ogretmen-dosya.vercel.app/',
  'yazili-asistani': 'https://yazili-asistan.vercel.app/',
  'carpim-adasi': 'https://carpmtable.vercel.app/',
  'konu-kartlari': 'https://konu-kartlari.pages.dev/',
  'hayal-defteri': 'https://hayal-defteri.pages.dev/',
  'tekamul-yolunda-v4': 'https://tekamul-yolunda.vercel.app/',
};

export function independentSourceUrl(appId: string): string | undefined {
  const id = appId === 'yap-hamleni' ? 'oyun-kulubu' : appId;
  return Object.hasOwn(INDEPENDENT_APPLICATIONS, id) ? INDEPENDENT_APPLICATIONS[id] : undefined;
}

export function independentApplicationHref(appId: string) {
  return independentSourceUrl(appId) ?? `/uygulamalar/${encodeURIComponent(appId)}`;
}

const warmed = new Set<string>();
/** Open the connection while the finger is still on the tile, so the app starts sooner. */
export function preconnectApplication(href: string) {
  if (typeof document === 'undefined' || !href.startsWith('https://')) return;
  const origin = new URL(href).origin;
  if (warmed.has(origin)) return;
  warmed.add(origin);
  const link = document.createElement('link');
  link.rel = 'preconnect';
  link.href = origin;
  document.head.appendChild(link);
}
