import { useEffect, useState } from 'react';
import { REPEATS_PER_ROUND, tesbihDisplay } from '../core/services/tesbihDisplay';
import { ArrowUpRight, Check, Moon, RefreshCw, Sprout } from 'lucide-react';
import {
  dailyCounts,
  suggestions,
  goals,
  saveTek,
  type Summary,
} from '../core/services/tekamul';
import { openTek, refreshTekConnection, stepTek, useConnection } from '../core/services/tekamulLink';
import { localDateIso } from '../core/services/integrationService';
import { farzNames, nafileNames, markPrayer, nextDay, removeManualQaza, keepUnreadableLedger, purgeMistakenQaza, sweepLedger, readStoredLedger, PRAYER_LEDGER_KEY, PRAYER_EVENT, PRAYER_RESTORE_EVENT, type PrayerLedger } from '../core/services/prayerLedger';
const prayers = [
  'Sabah',
  'Öğle',
  'İkindi',
  'Akşam',
  'Yatsı',
  'Evvabin',
  'Teheccüd',
  'Duha',
  'Kuşluk',
];
const localDay = () => localDateIso();
function readPrayerLedger(): PrayerLedger {
  purgeMistakenQaza();
  const stored = readStoredLedger();
  if (stored) return { ...stored, days: { ...stored.days, [localDay()]: stored.days[localDay()] || {} } };
  keepUnreadableLedger();
  return { days: { [localDay()]: {} }, qaza: [], lastSweep: localDay() };
}
function PrayerLedgerPanel({ day, today, onCountChange }: { day: string; today: string; onCountChange: (count: number) => void }) {
  const [ledger, setLedger] = useState<PrayerLedger>(readPrayerLedger);
  const [clockDay, setClockDay] = useState(localDay);
  useEffect(() => { const timer = window.setInterval(() => setClockDay(localDay()), 30000); return () => window.clearInterval(timer); }, []);
  useEffect(() => { setLedger(previous => sweepLedger(previous, clockDay)); }, [clockDay]);
  useEffect(() => { try { localStorage.setItem(PRAYER_LEDGER_KEY, JSON.stringify(ledger)); window.dispatchEvent(new Event(PRAYER_EVENT)); } catch { /* visible state remains available */ } }, [ledger]);
  useEffect(() => { const sync = (event: StorageEvent) => { if (event.key === PRAYER_LEDGER_KEY) setLedger(readPrayerLedger()); }; const restored = () => setLedger(sweepLedger(readPrayerLedger(), localDay())); window.addEventListener('storage', sync); window.addEventListener(PRAYER_RESTORE_EVENT, restored); return () => { window.removeEventListener('storage', sync); window.removeEventListener(PRAYER_RESTORE_EVENT, restored); }; }, []);
  const toggle = (key: string) => setLedger(previous => markPrayer(previous, day, key, !previous.days[day]?.[key], today));
  // Yesterday stays editable, for a late Yatsı or a forgotten mark.
  const editable = day === today || nextDay(day) === today;
  const toggleQaza = (id: string) => setLedger(previous => ({ ...previous, qaza: previous.qaza.map(item => item.id === id ? { ...item, completed: !item.completed } : item) }));
  const addQaza = (prayer: string) => setLedger(previous => ({
    ...previous,
    qaza: [...previous.qaza, { id: 'manual-' + localDay() + '-' + prayer + '-' + Date.now(), date: localDay(), prayer, completed: false }],
  }));
  const undoQaza = (prayer: string) => setLedger(previous => removeManualQaza(previous, prayer));
  const completed = farzNames.filter(prayer => ledger.days[day]?.[prayer]).length;
  const nafileCompleted = nafileNames.filter(prayer => ledger.days[day]?.['nafile:' + prayer]).length;
  useEffect(() => { onCountChange(completed); }, [completed, onCountChange]);
  const pending = ledger.qaza.filter(item => !item.completed);
  return <div className="cm-stat">
    <div className="cm-line flex-wrap"><strong>Beş vakit farz namaz</strong><b>{completed}/5</b></div>
    <div className="mt-2 grid grid-cols-2 sm:grid-cols-5 gap-2">{farzNames.map(prayer => <label key={prayer} className="flex items-center gap-2 rounded-xl border border-[var(--line)] p-2 text-sm"><input type="checkbox" checked={!!ledger.days[day]?.[prayer]} disabled={!editable} onChange={() => toggle(prayer)} /><span className={ledger.days[day]?.[prayer] ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}>{prayer}</span></label>)}</div>
    <details className="mt-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-semibold">
        <span>Kaza Namazları</span><span className="text-sm text-[var(--muted)]">{pending.length} bekleyen</span>
      </summary>
      <div className="mt-2">
        <p className="text-xs text-[var(--muted)]">Her vakti o anda işaretlemek zorunda değilsin. Akşam beş vakti topluca işaretleyebilirsin. Gün bitene kadar hiçbir vakit kazaya yazılmaz; gün değiştiğinde hâlâ işaretlenmemiş farzlar kazaya eklenir. Sonradan dünkü işaretlerini düzeltirsen kaza kaydı da güncellenir.</p>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {farzNames.map(prayer => {
            const prayerPending = pending.filter(item => item.prayer === prayer);
            const next = prayerPending.slice().sort((a, b) => a.date.localeCompare(b.date))[0];
            return <div key={prayer} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-2">
              <span className="text-sm font-semibold">{prayer}</span>
              <div className="flex items-center gap-2">
                <b className="min-w-6 text-center tabular-nums">{prayerPending.length}</b>
                <button type="button" onClick={() => addQaza(prayer)}
                  className="cm-soft rounded-lg px-2 py-1 text-xs font-semibold">
                  Kaza ekle
                </button>
                {prayerPending.some(item => item.id.startsWith('manual-')) && (
                  <button type="button" onClick={() => undoQaza(prayer)} aria-label={prayer + ' için elle eklenen kazayı geri al'}
                    className="cm-soft rounded-lg px-2 py-1 text-xs font-semibold">
                    Geri al
                  </button>
                )}
                <button type="button" disabled={!next} onClick={() => next && toggleQaza(next.id)}
                  className="cm-soft rounded-lg px-2 py-1 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40">
                  Kıldım
                </button>
              </div>
            </div>;
          })}
        </div>
        {pending.length === 0 && <p className="mt-2 text-xs text-[var(--muted)]">Bekleyen kaza namazı yok.</p>}
      </div>
    </details>
    <details className="mt-3" open>
      <summary className="cursor-pointer font-medium">Nafileler · {nafileCompleted}/4</summary>
      <div className="mt-2 grid grid-cols-2 gap-2">{nafileNames.map(prayer => {
        const key = 'nafile:' + prayer;
        return <label key={prayer} className="flex items-center gap-2 rounded-xl border border-[var(--line)] p-2 text-sm">
          <input type="checkbox" checked={!!ledger.days[day]?.[key]} disabled={!editable} onChange={() => toggle(key)} />
          {prayer}
        </label>;
      })}</div>
    </details>
    {day !== today && <p className="mt-1 text-xs">{editable ? 'Dünün işaretlerini düzeltebilirsin; kaza listesi buna göre güncellenir.' : 'Geçmiş gün kayıtları burada görüntülenir; düzenleme bugün ve dün için açıktır.'}</p>}

    {ledger.qaza.some(item => item.completed) && <details className="mt-2 text-sm"><summary>Tamamlanan kazalar ({ledger.qaza.filter(item => item.completed).length})</summary><div className="mt-2 grid gap-1">{ledger.qaza.filter(item => item.completed).map(item => <label key={item.id} className="flex items-center gap-2"><input type="checkbox" checked onChange={() => toggleQaza(item.id)} /><span className="line-through">{item.prayer} · {new Date(item.date + 'T12:00:00').toLocaleDateString('tr-TR')}</span></label>)}</div></details>}
  </div>;
}

export function TekamulPanel({
  data: s,
  day,
  today,
}: {
  data?: Summary;
  day: string;
  today: string;
}) {
  const { online, state, host } = useConnection();
  const showPermission = day === today && !online && (state === 'permission' || state === 'blocked');
  const [warning, warn] = useState('');
  const [saving, setSaving] = useState(false);
  const [sent, setSent] = useState(false);
  const [farzCount, setFarzCount] = useState(() => farzNames.filter(prayer => readPrayerLedger().days[day]?.[prayer]).length);
  useEffect(() => {
    const error = () => warn('Bu tarayıcıya ilerleme kaydedilemedi.');
    window.addEventListener('tekamul-storage-error', error);
    return () => window.removeEventListener('tekamul-storage-error', error);
  }, []);
  const launch = (tab: string) =>
    warn(
      openTek(tab)
        ? ''
        : 'Tekâmül Yolunda için yeni sekme açılmasına izin ver.',
    );
  const friday = new Date(day + 'T12:00:00').getDay() === 5;
  const controls = (slot: number, name: string, count: number) =>
    day === today && online ? (
      <div className="tek-step-row" role="group" aria-label={name + ' sayaç düğmeleri'}>
        {[-1, 1, 10, REPEATS_PER_ROUND].map((n) => (
          <button
            key={n}
            type="button"
            className="cm-soft tek-step"
            title={n === REPEATS_PER_ROUND ? '1 tam tesbih = 100 tekrar' : undefined}
            disabled={saving || (n < 0 && count <= 0)}
            aria-label={
              name + (n === REPEATS_PER_ROUND ? ' 1 tam tesbih (100 tekrar) artır' : n > 0 ? ' ' + n + ' tekrar artır' : ' 1 tekrar azalt')
            }
            onClick={async () => {
              if (saving) return;
              setSaving(true);
              setSent(false);
              warn('');
              try {
                if (await stepTek(day, slot, name, n)) setSent(true);
                else warn('Tekâmül kaydı doğrulanamadı. Tekrar artırmadan önce sayının güncellenmesini bekle veya Tekâmül’ü aç.');
              } finally { setSaving(false); }
            }}
          >
            {n === REPEATS_PER_ROUND ? '+1 tesbih' : n > 0 ? '+' + n : '−1'}
          </button>
        ))}
        <form className="flex w-full gap-2" onSubmit={event => {
          event.preventDefault();
          const form = event.currentTarget;
          const amount = Number(new FormData(form).get('amount'));
          if (!Number.isInteger(amount) || amount < 1 || amount > 10000) return warn('1 ile 10.000 arasında bir sayı gir.');
          form.reset();
          void addCount(slot, name, amount);
        }}>
          <input name="amount" type="number" inputMode="numeric" min={1} max={10000} placeholder="Sayı gir"
            aria-label={name + ' için sayı'} disabled={saving}
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3" />
          <button type="submit" className="cm-soft tek-step" disabled={saving}>Ekle</button>
        </form>
      </div>
    ) : null;
  const addCount = async (slot: number, name: string, total: number) => {
    if (saving) return;
    setSaving(true);
    setSent(false);
    warn('');
    let left = total;
    try {
      // Tekâmül accepts fixed steps only, so a typed number is sent as 100s, 10s and 1s.
      for (const step of [100, 10, 1]) {
        while (left >= step && await stepTek(day, slot, name, step)) left -= step;
      }
      if (left) warn((total - left) + ' tekrar işlendi, ' + left + ' tekrar işlenemedi. Sayıyı kontrol edip kalanı yeniden gir.');
      else setSent(true);
    } finally { setSaving(false); }
  };
  const counts = s ? dailyCounts(s) : null;
  const full = s?.targets.length === 3;
  // Tekâmül keeps two Esmâ counters and a salavat counter every day, so show all three.
  const items = full
    ? s?.targets || []
    : day === today
      ? suggestions(day).map(name => ({ name, count: null, goal: 0 }))
      : s?.targets || [];
  const goalList = goals(s);
  const tiles = [
    ['Farz', farzCount, 'vakit'],
    ['Salavat', counts?.salavat, 'tekrar'],
    ['Esmâ', counts?.esma, 'tekrar'],
    ['Kur’an', counts?.quran, 'sayfa'],
    ['Ezber', s?.memory[1], 'kayıt'],
    ['Tekrar', s?.memory[2], 'kayıt'],
  ];
  return (
    <section className="cm-box tek">
      <h2><Sprout aria-hidden="true" /> Tekâmül Yolunda</h2>
      <div className="tek-open-row">
        <button type="button" className="cm-soft" onClick={() => launch('zikir')}>
          Tekâmül’ü aç <ArrowUpRight size={16} aria-hidden="true" />
        </button>
        <div ref={host} hidden={!showPermission} className="cm-sync-icon" />
        {!showPermission && (
          <button type="button" className="cm-soft cm-sync-icon cm-sync-refresh"
            aria-label="Tekâmül sayaçlarını yenile" title="Tekâmül sayaçlarını yenile" onClick={refreshTekConnection}>
            <RefreshCw size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      <p className="mt-2" role="status">
        {online && day === today
          ? 'Sayaçlar eşitleniyor. Buradaki değişiklikler Tekâmül Yolunda’ya da işlenir.'
          : s
            ? 'Son aktarım · ' +
              new Date(s.saved).toLocaleString('tr-TR', {
                day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
              })
            : day === today ? 'Sayaçlar kontrol ediliyor…' : 'Bu tarih için aktarılmış kayıt yok.'}
      </p>
      {showPermission && state === 'blocked' && <p className="mt-1">İzin verilmiyorsa Tekâmül’ü bu tarayıcıda açık tut.</p>}
      {!online && !showPermission && day === today && (
        <p aria-live="polite">{
          state === 'visit' ? 'Önce Tekâmül Yolunda’yı bu tarayıcıda bir kez aç, sonra buraya dön.' :
          state === 'unsupported' ? 'Bu tarayıcı arka planda eşitlemeye izin vermiyor. Tekâmül sekmesi açıkken sayaçları buradan da kullanabilirsin.' :
          'Komuta Merkezi bağlantıyı kendisi yeniden deniyor.'
        }</p>
      )}
      {warning && <p role="alert">{warning}</p>}
      <div aria-live="polite" className="sr-only">{saving ? 'Tekâmül’e kaydediliyor.' : sent ? 'Sayaç Tekâmül’e kaydedildi.' : ''}</div>
      <div className="tek-grid">
        <div>
          <button className="tek-title" onClick={() => launch('zikir')}>
            <Moon size={16} />
            Günün Esmâları ve salavatı <ArrowUpRight size={14} />
          </button>
          <p className="mt-2">Her kart kendi zikrini sayar. 1 tesbih, o zikri 100 kez söylemektir.</p>
          {items.length ? (
            items.map((t, i) => (
              <div className="cm-stat" key={i}>
                <div className="cm-line flex-wrap">
                  <strong>
                    {(full ? i === 2 : friday && i === items.length - 1)
                      ? 'Salavat'
                      : 'Esmâ ' + (i + 1)}{' '}
                    · {t.name}
                  </strong>
                  {t.count === null ? (
                    <span>Günün önerisi</span>
                  ) : (
                    <span>
                      {t.count.toLocaleString('tr-TR')}{' '}
                      {t.goal > 0
                        ? '/ ' +
                          tesbihDisplay(t.goal).repeats +
                          ' · %' +
                          Math.min(100, Math.floor((100 * t.count) / t.goal))
                        : 'tekrar'}
                    </span>
                  )}
                </div>
                {t.count !== null && (
                  <p className="mt-1">Çekilen: {tesbihDisplay(t.count).rounds}</p>
                )}
                {t.count !== null && t.goal > 0 && (
                  <>
                    <progress
                      aria-label={t.name}
                      value={Math.min(t.count, t.goal)}
                      max={t.goal}
                    />
                    <p className="mt-1">
                      <span>Hedef: {tesbihDisplay(t.goal).rounds} = {t.goal.toLocaleString('tr-TR')} kez {t.name}</span>
                      {' · '}
                      <span>{t.count >= t.goal ? 'Tamamlandı' : tesbihDisplay(t.goal - t.count).repeats + ' kaldı'}</span>
                    </p>
                  </>
                )}
                {t.count !== null && full && controls(i, t.name, t.count)}
              </div>
            ))
          ) : (
            <p className="mt-3">Bu tarih için sayaç kaydı yok.</p>
          )}
        </div>
        <div>
          <button className="tek-title" onClick={() => launch('checklist')}>
            Vakit namazları{' '}
            {'· ' + farzCount + '/5'}{' '}
            <ArrowUpRight size={14} />
          </button>
          <PrayerLedgerPanel day={day} today={today} onCountChange={setFarzCount} />
        </div>
      </div>
      <div className="tek-tiles">
        {tiles.map(([label, n, unit]) => (
          <button
            key={label}
            onClick={() =>
              launch(
                ['Kur’an', 'Ezber', 'Tekrar'].includes(String(label))
                  ? 'progress'
                  : label === 'Salavat' || label === 'Esmâ'
                    ? 'zikir'
                    : 'checklist',
              )
            }
          >
            <span>{label}</span>
            <strong>{n ?? '—'}</strong>
            <span>{unit}</span>
          </button>
        ))}
      </div>
      {s && (
        <>
          <p>
            Çalışılan ezber · {s.memory[0]}　Kitap ·{' '}
            {Math.max(s.books, s.amounts[10])} sayfa
          </p>
          <label className="tek-opt">
            <input
              type="checkbox"
              checked={s.include}
              onChange={(e) => {
                try {
                  saveTek({ ...s, include: e.target.checked });
                } catch {
                  warn('Ayar kaydedilemedi.');
                }
              }}
            />{' '}
            Beş vakti ve hedefli sayaçları toplam ilerlemeye kat (
            {goalList.filter((g) => g.done).length}/{goalList.length})
          </label>
          <p>
            Çetele ve sayaç aynı çalışmayı gösteriyorsa yüksek değer kullanılır.
            Günlük sayılar bu tarayıcıda saklanır.
          </p>
        </>
      )}
    </section>
  );
}
