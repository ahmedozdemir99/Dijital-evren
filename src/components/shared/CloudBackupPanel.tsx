import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Cloud } from 'lucide-react';
import { listBackups, readBackup, supabase, writeBackup, type CloudBackup } from '../../core/services/supabaseAdapter';
import { CLOUD_BACKUP_WARN_BYTES, metadataBackup, missingOnDevice, validateCloudUpload } from '../../core/services/backupPolicy';
import { requestBackupDownload } from '../../core/services/backupFolder';
import { useAppStore } from '../../store/useAppStore';

const button = 'min-h-11 rounded-lg border border-current/20 px-4 py-2 text-sm font-medium disabled:opacity-50';

export function CloudBackupPanel() {
  const client = supabase;
  const [registering, setRegistering] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [history, setHistory] = useState<CloudBackup[]>([]);
  const [selected, setSelected] = useState(0);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [nearLimit, setNearLimit] = useState(false);
  const [error, setError] = useState('');
  const { exportBundle, mergeCloudBackup } = useAppStore();

  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, [client]);

  const userId = session?.user.id;
  useEffect(() => {
    let active = true;
    setHistory([]);
    setNearLimit(false);
    setSelected(0);
    if (userId) listBackups().then((backups) => {
      if (active) setHistory(backups);
    }).catch((err: Error) => {
      if (active) setError(err.message);
    });
    return () => { active = false; };
  }, [userId]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bulut işlemi tamamlanamadı.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border border-black/10 bg-white p-5 dark:border-white/10 dark:bg-[#1C2633]" aria-labelledby="cloud-backup-heading">
      <h2 id="cloud-backup-heading" className="flex items-center gap-2 text-xl font-semibold"><Cloud size={20} /> Bulut yedeği</h2>
      {!client ? <p className="mt-2 text-sm">Bu yayında bulut yedeği kullanılamıyor. Dosya yedeğini aşağıdan alabilirsin.</p> :
        !ready ? <p className="mt-2 text-sm">Oturum kontrol ediliyor…</p> : session ? (
          <div className="mt-3 space-y-4">
            <p className="break-all text-sm">{session.user.email}</p>
            <p className="max-w-3xl text-sm">
              Kitap listesi, notlar ve diğer küçük arşiv kayıtları hesabına kaydedilir. Yeni bulut yedeğine dosya ekleri dahil edilmez.
              Geri yükleme kayıtları birleştirir; bu cihazdaki arşivi silmez.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={button} disabled={busy} onClick={() => run(async () => {
                const current = metadataBackup(await exportBundle('full'));
                setNearLimit(validateCloudUpload(current) >= CLOUD_BACKUP_WARN_BYTES);
                const backups = await listBackups();
                const revision = backups[0]?.revision ?? 0;
                if (revision) {
                  const cloud = metadataBackup(await readBackup(revision));
                  const missing = missingOnDevice(cloud, current);
                  // Merging without asking would bring deleted records back.
                  // Without missing records, the daily marks stay as they are here: an older copy would re-tick them.
                  if (!missing) await mergeCloudBackup({ ...cloud, komuta: undefined });
                  else if (window.confirm(`Son bulut yedeğinde bu cihazda olmayan ${missing} kayıt var.\n\nTamam: bu cihaza geri getir (başka cihazda eklediklerin).\nİptal: silinmiş say, yalnız bu cihazdakileri yedekle. Eski bulut sürümleri korunur.`))
                    await mergeCloudBackup(cloud);
                }
                const bundle = metadataBackup(await exportBundle('full'));
                setNearLimit(validateCloudUpload(bundle) >= CLOUD_BACKUP_WARN_BYTES);
                await writeBackup(bundle, revision);
                setHistory([{ revision: revision + 1, created_at: bundle.exportedAt }, ...backups].slice(0, 20));
                setSelected(0);
                setFeedback('Kayıtlar buluta yedeklendi. Önceki yedekler korundu.');
              })}>Buluta Yedekle</button>
              <button type="button" className={button} disabled={!history.length || busy} onClick={() => run(async () => {
                const revision = selected || history[0]?.revision;
                if (!revision) throw new Error('Geri yüklenecek bulut yedeği yok.');
                await mergeCloudBackup(await readBackup(revision));
                setFeedback('Bulut yedeğindeki kayıtlar bu cihazla birleştirildi.');
              })}>Buluttan Geri Yükle</button>
              <button type="button" className={button} disabled={busy} onClick={() => run(async () => {
                const result = await client.auth.signOut({ scope: 'local' });
                if (result.error) throw new Error('Oturum kapatılamadı.');
              })}>Çıkış yap</button>
            </div>
            {history.length > 0 && <div className="flex flex-wrap items-end gap-2">
              <label className="text-sm">Bulut yedek sürümü
                <select className="mt-1 block min-h-11 max-w-full rounded-lg border border-current/20 bg-transparent px-3" value={selected} disabled={busy}
                  onChange={(event) => setSelected(Number(event.target.value))}>
                  <option value={0}>Son yedek</option>
                  {history.map((backup) => <option key={backup.revision} value={backup.revision}>
                    {backup.revision} · {new Date(backup.created_at).toLocaleString('tr-TR')}
                  </option>)}
                </select>
              </label>
              <button type="button" className={button} disabled={busy} onClick={() => run(async () => {
                const revision = selected || history[0]?.revision;
                if (!revision) throw new Error('İndirilecek bulut yedeği yok.');
                const bundle = await readBackup(revision);
                requestBackupDownload(new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }), `Dijital-Evrenim-Bulut-${revision}.json`);
                setFeedback('Bulut kayıtları için indirme başlatıldı.');
              })}>Bulut Yedeğini İndir</button>
            </div>}
          </div>
        ) : <div className="mt-3 space-y-3">
          <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const data = new FormData(form);
            void run(async () => {
              const credentials = {
                email: String(data.get('email')).trim(),
                password: String(data.get('password')),
              };
              if (registering) {
                const result = await client.auth.signUp({
                  ...credentials, options: { emailRedirectTo: window.location.origin + '/ayarlar' },
                });
                if (result.error) throw new Error('Hesap oluşturulamadı. Supabase projesinde e-posta almaya yetkili adresinizi kullanın ve daha sonra tekrar deneyin.');
                if (!result.data.session) {
                  setRegistering(false);
                  setFeedback('E-postanızdaki onay bağlantısını açın, ardından burada oturum açın.');
                }
              } else {
                const result = await client.auth.signInWithPassword(credentials);
                if (result.error) throw new Error('Oturum açılamadı. E-posta, parola ve e-posta onayını kontrol edin.');
              }
              form.reset();
            });
          }}>
            <label className="text-sm">E-posta
              <input className="mt-1 block min-h-11 w-full rounded-lg border border-current/20 bg-transparent px-3" name="email" type="email" autoComplete="username" required />
            </label>
            <label className="text-sm">Parola
              <input className="mt-1 block min-h-11 w-full rounded-lg border border-current/20 bg-transparent px-3" name="password" type="password"
                minLength={registering ? 12 : undefined} autoComplete={registering ? 'new-password' : 'current-password'} required />
            </label>
            <button type="submit" className={button} disabled={busy}>{registering ? 'Hesabı oluştur' : 'Oturum aç'}</button>
          </form>
          {registering && <p className="text-sm">Supabase projesinde e-posta almaya yetkili adresinizi ve en az 12 karakterli bir parola kullanın.</p>}
          <button type="button" className="min-h-10 text-sm underline" disabled={busy}
            onClick={() => { setRegistering((value) => !value); setFeedback(''); setError(''); }}>
            {registering ? 'Oturum açmaya dön' : 'İlk kez bulut hesabı aç'}
          </button>
        </div>}
      {nearLimit && <p className="mt-2 text-sm text-amber-900 dark:text-amber-200" role="status">Bu yedek, uygulamanın 7 MB boyut sınırının en az %80’ini kullanıyor. Bu, projenin toplam kotası değildir.</p>}
      {busy && <p className="mt-2 text-sm" role="status">Bulut işlemi sürüyor…</p>}
      {feedback && <p className="mt-2 text-sm" role="status">{feedback}</p>}
      {error && <p className="mt-2 text-sm text-red-700 dark:text-red-300" role="alert">{error}</p>}
    </section>
  );
}
