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
};

const templates = [
  ['ready-reading', 'dijital-kutuphanem', 'Kitap okuma', 'Okuduğun kitaba devam et', '?tab=today'],
  ['ready-library-quran', 'dijital-kutuphanem', 'Kur’an', 'Kur’an okumana devam et', '?tab=explore&sub=quran'],
  ['ready-poetry-browse', 'siir-deryasi', 'Şiir', 'Arşivden bir şiir seç ve oku', ''],
  ['ready-talk-browse', 'sohbet-arsivi', 'Sohbet', 'Arşivden bir sohbet seç ve izle', ''],
  ['ready-quote-review', 'alinti-defterim', 'Alıntı', 'Arşivindeki bir alıntıyı gözden geçir', ''],
  ['ready-hatim', 'tekamul-yolunda-v4', 'Hatim', 'Hatimden planladığın sayfaları oku', '#progress'],
  ['ready-zikir', 'tekamul-yolunda-v4', 'Esmâ', 'Günün Esmâ hedefini tamamla', '#zikir'],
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
    ...templates.map(([id, appId, label, title, suffix]) => ({ id, appId, label, title, url: path(appId) + suffix, done: false })),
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
