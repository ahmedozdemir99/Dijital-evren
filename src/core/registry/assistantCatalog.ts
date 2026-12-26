export interface AssistantApplicationEntry {
  appId: string;
  name: string;
  area: string;
  purpose: string;
  access: 'local_module' | 'external_launcher';
}

/**
 * Product directory for Komutan Logar.
 * This is descriptive metadata only: it never grants access to an application's
 * database, credentials, student records, or private content.
 */
export const ASSISTANT_APPLICATION_CATALOG: AssistantApplicationEntry[] = [
  { appId: 'dijital-kutuphanem', name: 'Dijital Kütüphanem', area: 'Bilgi ve hafıza', purpose: 'Kitap arşivi, yazarlar, okuma durumu ve sayfa ilerlemesi.', access: 'external_launcher' },
  { appId: 'alinti-defterim', name: 'Alıntı Defterim', area: 'Bilgi ve hafıza', purpose: 'Kitap ve konuşmalardan alıntı arşivi, etiketler ve kavram bağlantıları.', access: 'external_launcher' },
  { appId: 'sohbet-arsivi', name: 'Sohbet Arşivi', area: 'Bilgi ve hafıza', purpose: 'Sohbet kayıtlarını arşivleme ve inceleme.', access: 'external_launcher' },
  { appId: 'siir-deryasi', name: 'Şiir Deryası', area: 'Edebiyat', purpose: 'Şiir ve şair arşivi, şiir yazma ve edebî inceleme.', access: 'local_module' },
  { appId: 'automusicpro', name: 'AutoMusicPro', area: 'Sanat ve müzik', purpose: 'Nota, ritim, melodi ve müzik projeleri.', access: 'local_module' },
  { appId: 'mihrap-ve-minber', name: 'Mihrap ve Minber', area: 'Dinî kaynaklar', purpose: 'Kaynakçalı dinî içerik, ayet-hadis kaynakları, hutbe ve sohbet metinleri.', access: 'external_launcher' },
  { appId: 'namaz-yolculugum', name: 'Namaz Yolculuğum', area: 'Maneviyat', purpose: 'Kişisel ibadet takibi ve ilerleme özeti.', access: 'external_launcher' },
  { appId: 'karadeniz-asistani', name: 'Karadeniz Asistanı', area: 'Gezi ve kültür', purpose: 'Karadeniz gezi noktaları, kültürel mekânlar ve yerel lezzetler.', access: 'external_launcher' },
  { appId: 'bugun-ne-yesem', name: 'Bugün Ne Yesem', area: 'Günlük yaşam', purpose: 'Tarifler, haftalık menü ve alışveriş listesi.', access: 'external_launcher' },
  { appId: 'haftaizi', name: 'Haftaİzi', area: 'Planlama', purpose: 'Aile için hafta sonu gezi rotaları, bütçe, hava durumu ve çevrimdışı harita.', access: 'external_launcher' },
  { appId: 'bilge-akademi', name: 'Bilge Akademi', area: 'Eğitim', purpose: 'Öğrenci ve öğretmen odaklı eğitim, çalışma ve öğrenme araçları.', access: 'external_launcher' },
  { appId: 'zeka-pro-ligi', name: 'Zekâ Pro Ligim', area: 'Eğitim ve oyun', purpose: 'Zekâ oyunları ve lig çalışmaları.', access: 'external_launcher' },
  { appId: 'deneme-analiz', name: 'LGS Deneme Analiz', area: 'Eğitim', purpose: 'Deneme sınavı sonuçları ve öğrenci gelişim analizi.', access: 'external_launcher' },
  { appId: 'matematik-bilgi-yarismasi', name: 'Matematik Bilgi Yarışması', area: 'Matematik', purpose: 'Matematik bilgi ve yarışma etkinlikleri.', access: 'external_launcher' },
  { appId: 'kulliyat-gunlugum', name: 'Külliyat Günlüğüm', area: 'Okuma ve düşünce', purpose: 'Külliyat okuma ve düşünce notları.', access: 'external_launcher' },
  { appId: 'oyun-kulubu', name: 'Oyun Kulübü', area: 'Oyun ve strateji', purpose: 'Satranç ve turnuva etkinlikleri.', access: 'external_launcher' },
  { appId: 'ogretmen-dosyasi', name: 'Öğretmen Dosyası', area: 'Öğretmenlik', purpose: 'Öğretmen belgeleri, planlar ve eğitim dosyaları.', access: 'external_launcher' },
  { appId: 'yazili-asistani', name: 'Öğretmen Asistanı', area: 'Ölçme ve değerlendirme', purpose: 'Yazılı sınav, ders planı ve öğretmenlik belgeleri hazırlama (eski adı Yazılı Asistanı).', access: 'external_launcher' },
  { appId: 'carpim-adasi', name: 'Çarpım Adası', area: 'Matematik', purpose: 'Çarpım tablosu ve temel işlem alıştırmaları.', access: 'external_launcher' },
  { appId: 'konu-kartlari', name: 'Konu Kartları', area: 'Eğitim', purpose: 'Konu tekrar ve öğrenme kartları.', access: 'external_launcher' },
  { appId: 'hayal-defteri', name: 'Hayal Defteri', area: 'Yaratıcılık', purpose: 'Fikir, hayal ve yaratıcı not alanı.', access: 'external_launcher' },
  { appId: 'tekamul-yolunda-v4', name: 'Tekâmül Yolunda', area: 'Maneviyat ve gelişim', purpose: 'Kişisel gelişim, tesbih, salavat ve ilerleme takibi.', access: 'external_launcher' },
];
