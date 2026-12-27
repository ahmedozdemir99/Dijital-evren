import type { Task } from './commandBackup';
import { independentApplicationHref as path } from '../../integrations/shared/liveApplications';
import { commandGames } from './commandLinks';

// Daily slots retain the same ID even when their title changes. Some sources
// (e.g. the daily talk) open a specific external video rather than the app URL.
const dailyApps: Readonly<Record<string, string>> = {
  talk: 'sohbet-arsivi',
  poem: 'siir-deryasi',
  game: 'oyun-kulubu',
  memory: 'mihrap-ve-minber',
  quote: 'alinti-defterim',
  'ready-zikir': 'tekamul-yolunda-v4',
  'ready-rabita': 'tekamul-yolunda-v4',
  'ready-murakabe': 'tekamul-yolunda-v4',
};

const templates = [
  ['ready-reading', 'dijital-kutuphanem', 'Kitap okuma', 'Okuduğun kitaba devam et', '?tab=today'],
  ['ready-library-quran', 'dijital-kutuphanem', 'Kur’an', 'Kur’an okumana devam et', '?tab=explore&sub=quran'],
  ['ready-poetry-browse', 'siir-deryasi', 'Şiir', 'Arşivden bir şiir seç ve oku', ''],
  ['ready-talk-browse', 'sohbet-arsivi', 'Sohbet', 'Arşivden bir sohbet seç ve izle', ''],
  ['ready-quote-review', 'alinti-defterim', 'Alıntı', 'Arşivindeki bir alıntıyı gözden geçir', ''],
  ['ready-hatim', 'tekamul-yolunda-v4', 'Hatim', 'Hatimden planladığın sayfaları oku', '#progress'],
  ['ready-zikir', 'tekamul-yolunda-v4', 'Günlük vird', 'Günlük virdini tamamla', '#zikir'],
  ['ready-rabita', 'tekamul-yolunda-v4', 'Rabıta', 'Günlük rabıta çalışmanı tamamla', '#zikir'],
  ['ready-murakabe', 'tekamul-yolunda-v4', 'Murakabe', 'Günlük murakabe çalışmanı tamamla', '#zikir'],
  ['ready-salavat', 'tekamul-yolunda-v4', 'Salavat', 'Cuma gününe özel salavat hedefini tamamla', '#zikir'],
  ['ready-prayer', 'tekamul-yolunda-v4', 'Namaz', 'Bugünkü namaz takibini güncelle', '#checklist'],
  ['ready-prayer-review', 'namaz-yolculugum', 'Ezber tekrarı', 'Yarım kalan ezberine veya sıradaki tekrarına dön', '#ezbere-devam'],
  ['ready-risale', 'kulliyat-gunlugum', 'Risale', 'Bugünün Risale veya Mektubat okumasını yap', ''],
  ['ready-mihrap-lesson', 'mihrap-ve-minber', 'Ders', 'Akademideki ders ilerlemeni gözden geçir', ''],
  ['ready-music', 'automusicpro', 'Müzik', 'Bugünün dinleme önerisini aç', '#bugunun-dinlemesi'],
  ['ready-recipe', 'bugun-ne-yesem', 'Tarif', 'Günün tarifini aç ve incele', '#gunun-tarifi-ac'],
  ['ready-bilge', 'bilge-akademi', 'Alıştırma', 'Günlük alıştırmayı çöz', '#gunluk-alistirma'],
  ['ready-zeka', 'zeka-pro-ligi', 'Matematik', 'Günün sorusunu çöz', '#gunun-sorusu'],
  ['ready-analysis', 'deneme-analiz', 'Deneme analizi', 'Son denemenin kazanım sonuçlarını incele', ''],
  ['ready-teacher-file', 'ogretmen-dosyasi', 'Öğretmen dosyası', 'Eksik bir belgeyi belirle ve dosyana ekle', ''],
  ['ready-exam-draft', 'yazili-asistani', 'Yazılı hazırlığı', 'Bir yazılı taslağını ve cevap anahtarını gözden geçir', ''],
  ['ready-multiplication', 'carpim-adasi', 'Çarpım', 'Günün beş çarpım sorusunu çöz', ''],
  ['ready-math', 'konu-kartlari', 'Konu tekrarı', 'Konu Arşivi’nden bir matematik özeti oku', '#konu-arsivi'],
  ['ready-dreams', 'hayal-defteri', 'Form', 'Bir açık formun durumunu öğretmen panelinden gözden geçir', ''],
] as const;
const appIds = new Set([...Object.values(dailyApps), ...templates.map(([, appId]) => appId)]);
const clubUrl = path('oyun-kulubu');

// Cuma günleri için 100 dönüşümlü salavat metni.
export const fridaySalawat = [
  "Allahümme salli alâ Muhammed.",
  "Allahümme salli alâ Muhammed ve alâ âli Muhammed.",
  "Allahümme salli alâ Muhammed ve alâ âlihî.",
  "Allahümme salli alâ Muhammed ve alâ âlihi ve sahbihî.",
  "Allahümme salli alâ Muhammed ve alâ ezvâcihî ve zürriyyâtihî.",
  "Allahümme salli alâ Muhammed salâten tâmmeten.",
  "Allahümme salli alâ Muhammed salâten kesîraten.",
  "Allahümme salli alâ Muhammed kemâ tuhibbu ve terdâ.",
  "Allahümme salli alâ Muhammed adede mâ zekerehü'z-zâkirûn.",
  "Allahümme salli alâ Muhammed fi'l-evvelîne ve'l-âhirîn.",
  "Allahümme salli ve sellim alâ Muhammed.",
  "Allahümme salli ve sellim alâ Muhammed ve alâ âli Muhammed.",
  "Allahümme salli ve sellim alâ Muhammed ve alâ âlihî.",
  "Allahümme salli ve sellim alâ Muhammed ve alâ âlihi ve sahbihî.",
  "Allahümme salli ve sellim alâ Muhammed ve alâ ezvâcihî ve zürriyyâtihî.",
  "Allahümme salli ve sellim alâ Muhammed salâten tâmmeten.",
  "Allahümme salli ve sellim alâ Muhammed salâten kesîraten.",
  "Allahümme salli ve sellim alâ Muhammed kemâ tuhibbu ve terdâ.",
  "Allahümme salli ve sellim alâ Muhammed adede mâ zekerehü'z-zâkirûn.",
  "Allahümme salli ve sellim alâ Muhammed fi'l-evvelîne ve'l-âhirîn.",
  "Allahümme salli ve bârik alâ Muhammed.",
  "Allahümme salli ve bârik alâ Muhammed ve alâ âli Muhammed.",
  "Allahümme salli ve bârik alâ Muhammed ve alâ âlihî.",
  "Allahümme salli ve bârik alâ Muhammed ve alâ âlihi ve sahbihî.",
  "Allahümme salli ve bârik alâ Muhammed ve alâ ezvâcihî ve zürriyyâtihî.",
  "Allahümme salli ve bârik alâ Muhammed salâten tâmmeten.",
  "Allahümme salli ve bârik alâ Muhammed salâten kesîraten.",
  "Allahümme salli ve bârik alâ Muhammed kemâ tuhibbu ve terdâ.",
  "Allahümme salli ve bârik alâ Muhammed adede mâ zekerehü'z-zâkirûn.",
  "Allahümme salli ve bârik alâ Muhammed fi'l-evvelîne ve'l-âhirîn.",
  "Allahümme salli alâ seyyidinâ Muhammed.",
  "Allahümme salli alâ seyyidinâ Muhammed ve alâ âli Muhammed.",
  "Allahümme salli alâ seyyidinâ Muhammed ve alâ âlihî.",
  "Allahümme salli alâ seyyidinâ Muhammed ve alâ âlihi ve sahbihî.",
  "Allahümme salli alâ seyyidinâ Muhammed ve alâ ezvâcihî ve zürriyyâtihî.",
  "Allahümme salli alâ seyyidinâ Muhammed salâten tâmmeten.",
  "Allahümme salli alâ seyyidinâ Muhammed salâten kesîraten.",
  "Allahümme salli alâ seyyidinâ Muhammed kemâ tuhibbu ve terdâ.",
  "Allahümme salli alâ seyyidinâ Muhammed adede mâ zekerehü'z-zâkirûn.",
  "Allahümme salli alâ seyyidinâ Muhammed fi'l-evvelîne ve'l-âhirîn.",
  "Allahümme salli ve sellim alâ seyyidinâ Muhammed.",
  "Allahümme salli ve sellim alâ seyyidinâ Muhammed ve alâ âli Muhammed.",
  "Allahümme salli ve sellim alâ seyyidinâ Muhammed ve alâ âlihî.",
  "Allahümme salli ve sellim alâ seyyidinâ Muhammed ve alâ âlihi ve sahbihî.",
  "Allahümme salli ve sellim alâ seyyidinâ Muhammed ve alâ ezvâcihî ve zürriyyâtihî.",
  "Allahümme salli ve sellim alâ seyyidinâ Muhammed salâten tâmmeten.",
  "Allahümme salli ve sellim alâ seyyidinâ Muhammed salâten kesîraten.",
  "Allahümme salli ve sellim alâ seyyidinâ Muhammed kemâ tuhibbu ve terdâ.",
  "Allahümme salli ve sellim alâ seyyidinâ Muhammed adede mâ zekerehü'z-zâkirûn.",
  "Allahümme salli ve sellim alâ seyyidinâ Muhammed fi'l-evvelîne ve'l-âhirîn.",
  "Allahümme salli alâ nebiyyinâ Muhammed.",
  "Allahümme salli alâ nebiyyinâ Muhammed ve alâ âli Muhammed.",
  "Allahümme salli alâ nebiyyinâ Muhammed ve alâ âlihî.",
  "Allahümme salli alâ nebiyyinâ Muhammed ve alâ âlihi ve sahbihî.",
  "Allahümme salli alâ nebiyyinâ Muhammed ve alâ ezvâcihî ve zürriyyâtihî.",
  "Allahümme salli alâ nebiyyinâ Muhammed salâten tâmmeten.",
  "Allahümme salli alâ nebiyyinâ Muhammed salâten kesîraten.",
  "Allahümme salli alâ nebiyyinâ Muhammed kemâ tuhibbu ve terdâ.",
  "Allahümme salli alâ nebiyyinâ Muhammed adede mâ zekerehü'z-zâkirûn.",
  "Allahümme salli alâ nebiyyinâ Muhammed fi'l-evvelîne ve'l-âhirîn.",
  "Allahümme salli ve sellim alâ nebiyyinâ Muhammed.",
  "Allahümme salli ve sellim alâ nebiyyinâ Muhammed ve alâ âli Muhammed.",
  "Allahümme salli ve sellim alâ nebiyyinâ Muhammed ve alâ âlihî.",
  "Allahümme salli ve sellim alâ nebiyyinâ Muhammed ve alâ âlihi ve sahbihî.",
  "Allahümme salli ve sellim alâ nebiyyinâ Muhammed ve alâ ezvâcihî ve zürriyyâtihî.",
  "Allahümme salli ve sellim alâ nebiyyinâ Muhammed salâten tâmmeten.",
  "Allahümme salli ve sellim alâ nebiyyinâ Muhammed salâten kesîraten.",
  "Allahümme salli ve sellim alâ nebiyyinâ Muhammed kemâ tuhibbu ve terdâ.",
  "Allahümme salli ve sellim alâ nebiyyinâ Muhammed adede mâ zekerehü'z-zâkirûn.",
  "Allahümme salli ve sellim alâ nebiyyinâ Muhammed fi'l-evvelîne ve'l-âhirîn.",
  "Allahümme salli alâ rasûlinâ Muhammed.",
  "Allahümme salli alâ rasûlinâ Muhammed ve alâ âli Muhammed.",
  "Allahümme salli alâ rasûlinâ Muhammed ve alâ âlihî.",
  "Allahümme salli alâ rasûlinâ Muhammed ve alâ âlihi ve sahbihî.",
  "Allahümme salli alâ rasûlinâ Muhammed ve alâ ezvâcihî ve zürriyyâtihî.",
  "Allahümme salli alâ rasûlinâ Muhammed salâten tâmmeten.",
  "Allahümme salli alâ rasûlinâ Muhammed salâten kesîraten.",
  "Allahümme salli alâ rasûlinâ Muhammed kemâ tuhibbu ve terdâ.",
  "Allahümme salli alâ rasûlinâ Muhammed adede mâ zekerehü'z-zâkirûn.",
  "Allahümme salli alâ rasûlinâ Muhammed fi'l-evvelîne ve'l-âhirîn.",
  "Allahümme salli ve sellim alâ rasûlinâ Muhammed.",
  "Allahümme salli ve sellim alâ rasûlinâ Muhammed ve alâ âli Muhammed.",
  "Allahümme salli ve sellim alâ rasûlinâ Muhammed ve alâ âlihî.",
  "Allahümme salli ve sellim alâ rasûlinâ Muhammed ve alâ âlihi ve sahbihî.",
  "Allahümme salli ve sellim alâ rasûlinâ Muhammed ve alâ ezvâcihî ve zürriyyâtihî.",
  "Allahümme salli ve sellim alâ rasûlinâ Muhammed salâten tâmmeten.",
  "Allahümme salli ve sellim alâ rasûlinâ Muhammed salâten kesîraten.",
  "Allahümme salli ve sellim alâ rasûlinâ Muhammed kemâ tuhibbu ve terdâ.",
  "Allahümme salli ve sellim alâ rasûlinâ Muhammed adede mâ zekerehü'z-zâkirûn.",
  "Allahümme salli ve sellim alâ rasûlinâ Muhammed fi'l-evvelîne ve'l-âhirîn.",
  "Allahümme salli alâ abdike ve habîbike Muhammed.",
  "Allahümme salli alâ abdike ve habîbike Muhammed ve alâ âli Muhammed.",
  "Allahümme salli alâ abdike ve habîbike Muhammed ve alâ âlihî.",
  "Allahümme salli alâ abdike ve habîbike Muhammed ve alâ âlihi ve sahbihî.",
  "Allahümme salli alâ abdike ve habîbike Muhammed ve alâ ezvâcihî ve zürriyyâtihî.",
  "Allahümme salli alâ abdike ve habîbike Muhammed salâten tâmmeten.",
  "Allahümme salli alâ abdike ve habîbike Muhammed salâten kesîraten.",
  "Allahümme salli alâ abdike ve habîbike Muhammed kemâ tuhibbu ve terdâ.",
  "Allahümme salli alâ abdike ve habîbike Muhammed adede mâ zekerehü'z-zâkirûn.",
  "Allahümme salli alâ abdike ve habîbike Muhammed fi'l-evvelîne ve'l-âhirîn."
] as const;
export function fridaySalawatForDate(dateIso: string) {
  const d = new Date(dateIso + 'T12:00:00');
  const monday = new Date(d);
  monday.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  const anchor = new Date('2026-01-05T12:00:00');
  return ((Math.floor((monday.getTime() - anchor.getTime()) / (7 * 86400000)) % 100) + 100) % 100;
}


export function hasReadyCommandApp(appId: string) {
  return appIds.has(appId);
}

type ReadyTask = Task & { appId: string };

export function readyCommandTasks(
  daily: Task[], items: Task[], enabled: (appId: string) => boolean, appFilter = '', dateIso = new Date().toISOString().slice(0, 10),
): Task[] {
  const used = new Set(items.map(task => task.id));
  const gamesUsed = new Set(items.filter(task => task.url.startsWith(clubUrl + '?')).map(task => task.url));
  const choices: ReadyTask[] = [
    ...daily.flatMap(task => Object.hasOwn(dailyApps, task.id) ? [{ ...task, appId: dailyApps[task.id] }] : []),
    ...templates.filter(([id]) => id !== 'ready-salavat' && !(id === 'ready-zikir' && new Date(dateIso + 'T12:00:00').getDay() === 5)).map(([id, appId, label, title, suffix]) => ({ id, appId, label, title, url: path(appId) + suffix, done: false })),
    ...(new Date(dateIso + 'T12:00:00').getDay() === 5 ? [{ id: 'ready-salavat-' + fridaySalawatForDate(dateIso), appId: 'tekamul-yolunda-v4', label: 'Cuma salavatı', title: fridaySalawat[fridaySalawatIndex(dateIso)], url: path('tekamul-yolunda-v4') + '#zikir', done: false }] : []),
    ...commandGames.map(([name, suffix]) => ({
      id: 'ready-club-' + suffix.split('=')[1].replace(/^oyna$/, 'chess'),
      appId: 'oyun-kulubu', label: 'Oyun', title: name + ' oyna', url: clubUrl + suffix, done: false,
    })),
  ];
  return choices.flatMap(({appId, ...task}) => {
    if (!enabled(appId) || (appFilter && appId !== appFilter) || used.has(task.id)) return [];
    if (task.id === 'ready-salavat' && new Date(dateIso + 'T12:00:00').getDay() !== 5) return [];
    if (appId === 'oyun-kulubu' && gamesUsed.has(task.url)) return [];
    if (appId === 'oyun-kulubu') gamesUsed.add(task.url);
    used.add(task.id);
    return [task];
  });
}
