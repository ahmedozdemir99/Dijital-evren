export const DAILY_TASK_KEY = 'evrenim.daily-tasks.v1';

export const dailyTaskGroups = ['Oku ve dinle', 'Öğren ve oyna', 'Üret ve keşfet'] as const;
type TaskGroup = typeof dailyTaskGroups[number];
type DailyTask = {
  appId: string;
  appName: string;
  group: TaskGroup;
  section?: `#${string}`;
  title: string;
  steps: readonly string[];
};

export const dailyTasks: readonly DailyTask[] = [
  { appId: 'siir-deryasi', section: '#kesfet', appName: 'Şiir Deryası', group: 'Oku ve dinle', title: 'Günün şiiri', steps: ['Günün şiirini oku, seni en çok etkileyen dizeyi seç.', 'Günün şiirini sesli oku; sesin ve ritmin nerede değiştiğine dikkat et.', 'Günün şiirini oku ve ana duygusunu bir kelimeyle anlat.'] },
  { appId: 'dijital-kutuphanem', appName: 'Dijital Kütüphanem', group: 'Oku ve dinle', title: 'Günün okuması', steps: ['Bugün ekranından devam ettiğin kitaba dön ve sayfa hedefinden bir bölüm tamamla.', 'Kitabından 10 dakika oku ve kaldığın sayfayı işaretle.', 'Devam ettiğin kitaptan birkaç sayfa oku ve bir fikri kısa not al.'] },
  { appId: 'sohbet-arsivi', section: '#arsiv', appName: 'Sohbet Arşivi', group: 'Oku ve dinle', title: 'Günün sohbeti', steps: ['Günün sohbetinden 10 dakika dinle ve aklında kalan fikri seç.', 'Günün sohbetini aç, seni düşündüren bir soru çıkar.', 'Günün sohbetinden bir bölüm dinle ve konuyu tek cümlede özetle.'] },
  { appId: 'alinti-defterim', appName: 'Alıntı Defterim', group: 'Oku ve dinle', title: 'Bir alıntıya dön', steps: ['Defterinden bir alıntıyı yeniden oku.', 'Defterinden bir alıntıyı seç ve ona bir konu etiketi ekle.', 'Bir alıntıyı oku ve neden kaydettiğini hatırla.'] },
  { appId: 'kulliyat-gunlugum', appName: 'Külliyat Günlüğüm', group: 'Oku ve dinle', title: 'Bugünün Risale okuması', steps: ['Bugünün okumasını aç ve bitirince Okundu olarak işaretle.'] },
  { appId: 'mihrap-ve-minber', appName: 'Mihrap ve Minber', group: 'Oku ve dinle', title: 'Kısa bir ders', steps: ['Akademiden bir ders aç ve önemli gördüğün bir noktayı not al.', 'Son çalıştığın derse dön ve bir kavramı kendi sözlerinle anlat.', 'Akademideki bir dersten kısa bir bölüm tekrar et.'] },
  { appId: 'namaz-yolculugum', appName: 'Namaz Yolculuğum', group: 'Oku ve dinle', title: 'Bugünün ezber tekrarı', steps: ['Ezber bölümünden zamanı gelen bir tekrarı tamamla. Kuyruk boşsa bildiğin kısa bir duayı tekrar et.'] },
  { appId: 'tekamul-yolunda', appName: 'Şahsiyet ve Tekâmül', group: 'Oku ve dinle', title: 'Bugünün küçük adımı', steps: ['Bugün ekranındaki alışkanlıklarından birini uygula ve mevcut çetelende işaretle.'] },
  { appId: 'oyun-kulubu', appName: 'Oyun Kulübü', group: 'Öğren ve oyna', title: 'Günün oyunu', steps: ['Bugün önerilen oyunu aç ve bir tur tamamla.'] },
  { appId: 'carpim-adasi', appName: 'Çarpım Adası', group: 'Öğren ve oyna', title: 'Günün çarpım turu', steps: ['Bir modül aç ve kısa bir çarpım turu tamamla.', 'Zorlandığın bir çarpım tablosunu seç ve bir tur tekrar et.', 'Bir tur oyna; zorlandığın bir işlemi parçalayarak yeniden çöz.'] },
  { appId: 'zeka-pro-ligi', appName: 'Zekâ Pro Ligim', group: 'Öğren ve oyna', title: 'Günün zihin egzersizi', steps: ['Bir soru çöz, sonra çözümünün neden işe yaradığını açıkla.', 'Soru havuzundan bir soru çöz ve çözümle kendi yöntemin arasındaki farkı bul.', 'Bir mantık sorusu seç ve önce tek başına çözmeyi dene.'] },
  { appId: 'bilge-akademi', appName: 'Bilge Akademi', group: 'Öğren ve oyna', title: 'Günlük alıştırma', steps: ['Ana ekrandaki Günlük Alıştırma’yı çöz; sonra cevabını kontrol et.'] },
  { appId: 'konu-kartlari', appName: 'Konu Kartları', group: 'Öğren ve oyna', title: 'Günün matematik kartı', steps: ['Sınıfına uygun bir kart seç. Cevabı görmeden çözmeyi dene.', 'Bir kartın şeklini ya da modelini defterine çiz ve neyi anlattığını söyle.', 'Bir karttan formülü hatırla, sonra kendi sayısal örneğinle dene.'] },
  { appId: 'deneme-analiz', appName: 'LGS Deneme Analiz', group: 'Öğren ve oyna', title: 'Denemeden bir adım', steps: ['Sonuçların hazırsa son denemede zorlandığın bir kazanımı seç ve ona yönelik bir soru çöz.'] },
  { appId: 'bugun-ne-yesem', section: '#gunun-tarifi', appName: 'Bugün Ne Yesem', group: 'Üret ve keşfet', title: 'Günün tarifi', steps: ['Günün tarifini aç. Evdeki malzemeleri seçtiğinde öneri elindekilere göre ayarlanır.'] },
  { appId: 'karadeniz-asistani', appName: 'Karadeniz Asistanı', group: 'Üret ve keşfet', title: 'Bugünün rota kontrolü', steps: ['Gezi planın varsa yola çıkmadan önce rota ve hava durumuna bak.'] },
  { appId: 'automusicpro', appName: 'AutoMusicPro', group: 'Üret ve keşfet', title: 'Bugünün dinlemesi', steps: ['İndirdiğin bir parçayı ya da bir çalma listesini aç ve bir parçayı baştan sona dinle.', 'Son dinlediklerinden bir parça seç ve yeniden dinle.', 'Bir çalma listesi aç, daha önce atladığın bir parçayı dinle.'] },
];

const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit',
});
export function istanbulDay(date = new Date()): string {
  const parts = formatter.formatToParts(date);
  return ['year', 'month', 'day'].map((type) => parts.find((part) => part.type === type)?.value).join('-');
}

// Same catalogue order and Turkey day as the Oyun Kulübü daily card.
const clubGames = [
  ['chess', 'Satranç'], ['mangala', 'Mangala'], ['dama', 'Türk Daması'],
  ['dokuz-tas', 'Dokuz Taş'], ['nim', 'Nim'], ['reversi', 'Reversi'], ['uc-tas', 'Üç Taş'],
  ['nokta-kutu', 'Nokta ve Kutu'], ['orbit', 'Döner Sıra'], ['path', 'Yol Yarışı'],
  ['sudoku', 'Sudoku'], ['kendoku', 'Kendoku'], ['apartman', 'Apartmanlar'], ['rebus', 'Resfebe'],
] as const;

function calendarIndex(day: string, length: number): number {
  const number = Math.floor(Date.parse(day + 'T00:00:00Z') / 86_400_000);
  return Number.isFinite(number) ? ((number % length) + length) % length : 0;
}

export function dailyClubGame(day: string) {
  const [id, name] = clubGames[calendarIndex(day, clubGames.length)];
  return { name, search: id === 'chess' ? '?satranc=oyna' : '?oyun=' + id };
}

export function dailyStep(task: DailyTask, day: string): string {
  return task.steps[calendarIndex(day, task.steps.length)];
}

export function readDailyChecks(raw: string | null, day: string): string[] {
  try {
    const saved = JSON.parse(raw ?? 'null');
    if (saved?.day !== day || !Array.isArray(saved.checks)) return [];
    return dailyTasks.filter(({ appId }) => saved.checks.includes(appId)).map(({ appId }) => appId);
  } catch { return []; }
}
