# Dijital Evrenim

**Slogan:** *Bilgiden düşünceye, düşünceden hayata.*

Edebiyat, şiir, tarih, felsefe, mantık, matematik, bilim, sanat, maneviyat, kişisel gelişim ve günlük yaşam alanlarını bir araya getiren Türkçe kişisel dijital ekosistem.

## Mimari özeti

- **9 etkin yerleşik modül**, üç ana alanda düzenlenir:
  - **Zihin:** Şiir Deryası, Dijital Kütüphanem, Alıntı Defterim ve Sohbet Arşivi.
  - **Keşif:** AutoMusicPro.
  - **Yaşam:** Mihrap ve Minber, Namaz Yolculuğum, Karadeniz Asistanı ve Bugün Ne Yesem.
- **Uygulamalar alanı:** Yerleşik modüllere ek olarak bağımsız yayınlara ait kartlar içerir. Kartlar, ilgili uygulamanın kendi canlı adresini yeni sekmede açar.
- **Kalıcı yerel depolama:** IndexedDB (`DijitalEvrenimDB`, şema v3) kullanılır. Kullanıcı kayıtları tarayıcıda saklanır; Ayarlar bölümünden JSON yedeği dışa aktarılabilir ve desteklenen kaynak yedekleri içe alınabilir.
- **Bulut yedekleme:** Supabase üzerindeki `dijital_evren_backups` tablosu kullanıcı kimliğine göre RLS ile korunur. Bulut yedeklemesi kullanıcı oturumu ve açık kullanıcı işlemi gerektirir.

## PWA ve çevrimdışı kullanım

Vite PWA eklentisi üretim derlemesinde web uygulama manifestini ve servis çalışanını oluşturur. Kurulum simgeleri `public/icons/` altında bulunur:

- `evrenim-orbit-180.png` — iOS ana ekran simgesi
- `evrenim-orbit-192.png` — standart PWA simgesi
- `evrenim-orbit-512.png` — yüksek çözünürlüklü PWA simgesi
- `evrenim-orbit-maskable-512.png` — maskable PWA simgesi

Uygulama içindeki **Ana Ekrana Ekle / Uygulamayı Kur** düğmesi, tarayıcının sunduğu kurulum akışını veya cihazın kurulum yönergelerini açar. Çevrimdışı kullanım, önbelleğe alınmış uygulama kabuğu ve yerel IndexedDB kayıtlarıyla sınırlıdır; sunucuya bağlı özellikler internet gerektirir.

## Kurulum ve çalıştırma

```bash
bun install --frozen-lockfile
bun run dev
```

Üretim derlemesi, tip kontrolü ve testler:

```bash
bun run lint
bun run test
bun run build
```

## Yayın ve doğrulama

Cloudflare Pages üretim yapılandırması `CLOUDFLARE.md` içinde açıklanır. GitHub Actions, pull request'lerde ve `main` dalına yapılan gönderimlerde tip kontrolü, test ve üretim derlemesini çalıştırır.

Kaynak kodu testlerinin başarılı olması, Cloudflare Pages dağıtımının veya Supabase oturumunun uçtan uca çalıştığını tek başına kanıtlamaz. Canlı yayın sonrası manifest, doğrudan sayfa adresleri, `/api/health`, bulut yedekleme ve çevrimdışı kurulum ayrıca doğrulanmalıdır.

[Cloudflare ve Supabase kurulum belgesi](CLOUDFLARE.md)
