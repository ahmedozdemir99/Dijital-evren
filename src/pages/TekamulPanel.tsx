import { useEffect, useState } from 'react';
import { REPEATS_PER_ROUND, tesbihDisplay } from '../core/services/tesbihDisplay';
import { ArrowUpRight, Check, Focus, Moon, RefreshCw, Sprout } from 'lucide-react';
import {
  dailyCounts,
  suggestions,
  goals,
  saveTek,
  type Summary,
} from '../core/services/tekamul';
import { openTek, refreshTekConnection, stepTek, useConnection } from '../core/services/tekamulLink';
import { TekamulFocusCounter, type FocusTarget } from './TekamulFocusCounter';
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
type PrayerLedger = { days: Record<string, Record<string, boolean>>; qaza: Array<{ id: string; date: string; prayer: string; completed: boolean }>; lastSweep: string };
const farzNames = ['Sabah', 'Öğle', 'İkindi', 'Akşam', 'Yatsı'] as const;
const nafileNames = ['Evvabin', 'Teheccüd', 'Duha', 'Kuşluk'] as const;
const localDay = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); };
const moveDay = (day: string, amount: number) => { const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate()+amount); return localDayFromDate(d); };
const localDayFromDate = (d: Date) => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
const PRAYER_LEDGER_KEY = 'evren.farz-qaza.v1';
function readPrayerLedger(): PrayerLedger {
  try { const value = JSON.parse(localStorage.getItem(PRAYER_LEDGER_KEY) || 'null');
    if (value && typeof value === 'object' && value.days && Array.isArray(value.qaza)) return { days: { ...value.days, [localDay()]: value.days[localDay()] || {} }, qaza: value.qaza, lastSweep: typeof value.lastSweep === 'string' ? value.lastSweep : localDay() };
  } catch { /* start with an empty ledger */ }
  return { days: { [localDay()]: {} }, qaza: [], lastSweep: localDay() };
}
function PrayerLedgerPanel({ day, today, onCountChange }: { day: string; today: string; onCountChange: (count: number) => void }) {
  const [ledger, setLedger] = useState<PrayerLedger>(readPrayerLedger);
  const [clockDay, setClockDay] = useState(localDay);
  useEffect(() => { const timer = window.setInterval(() => setClockDay(localDay()), 30000); return () => window.clearInterval(timer); }, []);
  useEffect(() => {
    setLedger(previous => {
      if (previous.lastSweep >= clockDay) return previous;
      const qaza = [...previous.qaza];
      const known = new Set(qaza.map(item => item.id));
      const days = { ...previous.days };
      for (let cursor = previous.lastSweep; cursor < clockDay; cursor = moveDay(cursor, 1)) {
        days[cursor] = days[cursor] || {};
        farzNames.forEach(prayer => {
          const id = cursor + '-' + prayer;
          if (previous.days[cursor] && !previous.days[cursor][prayer] && !known.has(id)) qaza.push({ id, date: cursor, prayer, completed: false });
        });
      }
      days[clockDay] = days[clockDay] || {};
      return { ...previous, days, qaza, lastSweep: clockDay };
    });
  }, [clockDay]);
  useEffect(() => { try { localStorage.setItem(PRAYER_LEDGER_KEY, JSON.stringify(ledger)); window.dispatchEvent(new Event('evren-prayer-ledger')); } catch { /* visible state remains available */ } }, [ledger]);
  useEffect(() => { const sync = (event: StorageEvent) => { if (event.key === PRAYER_LEDGER_KEY) setLedger(readPrayerLedger()); }; window.addEventListener('storage', sync); return () => window.removeEventListener('storage', sync); }, []);
  const toggle = (prayer: string) => setLedger(previous => ({ ...previous, days: { ...previous.days, [day]: { ...(previous.days[day] || {}), [prayer]: !previous.days[day]?.[prayer] } } }));
  const toggleQaza = (id: string) => setLedger(previous => ({ ...previous, qaza: previous.qaza.map(item => item.id === id ? { ...item, completed: !item.completed } : item) }));
  const completed = farzNames.filter(prayer => ledger.days[day]?.[prayer]).length;
  const nafileCompleted = nafileNames.filter(prayer => ledger.days[day]?.['nafile:' + prayer]).length;
  useEffect(() => { onCountChange(completed); }, [completed, onCountChange]);
  const pending = ledger.qaza.filter(item => !item.completed);
  return <div className="cm-stat">
    <div className="cm-line flex-wrap"><strong>Beş vakit farz namaz</strong><b>{completed}/5</b></div>
    <div className="mt-2 grid grid-cols-2 sm:grid-cols-5 gap-2">{farzNames.map(prayer => <label key={prayer} className="flex items-center gap-2 rounded-xl border border-[var(--line)] p-2 text-sm"><input type="checkbox" checked={!!ledger.days[day]?.[prayer]} disabled={day !== today} onChange={() => toggle(prayer)} />{prayer}</label>)}</div>
    <details className="mt-3" open>
      <summary className="cursor-pointer font-medium">Nafileler · {nafileCompleted}/4</summary>
      <div className="mt-2 grid grid-cols-2 gap-2">{nafileNames.map(prayer => {
        const key = 'nafile:' + prayer;
        return <label key={prayer} className="flex items-center gap-2 rounded-xl border border-[var(--line)] p-2 text-sm">
          <input type="checkbox" checked={!!ledger.days[day]?.[key]} disabled={day !== today} onChange={() => setLedger(previous => ({ ...previous, days: { ...previous.days, [day]: { ...(previous.days[day] || {}), [key]: !previous.days[day]?.[key] } } }))} />
          {prayer}
        </label>;
      })}</div>
    </details>
    {day !== today && <p className="mt-1 text-xs">Geçmiş gün kayıtları burada görüntülenir; düzenleme yalnızca bugün için açıktır.</p>}
    {pending.length > 0 && <div role="alert" className="mt-3 rounded-xl border-2 border-red-500 bg-red-50 p-3 text-red-800 dark:bg-red-950/30 dark:text-red-200"><strong>⚠ Kaza namazları · {pending.length} eksik</strong><p className="mt-1 text-xs">Gün sonunda işaretlenmeyen farz namazlar otomatik olarak buraya eklenir.</p><div className="mt-2 grid gap-2">{pending.map(item => <label key={item.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={item.completed} onChange={() => toggleQaza(item.id)} className="accent-red-600" /><span>{item.prayer} · {new Date(item.date + 'T12:00:00').toLocaleDateString('tr-TR')}</span></label>)}</div></div>}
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
  const [focusDay, setFocusDay] = useState<string>();
  const [farzCount, setFarzCount] = useState(() => farzNames.filter(prayer => readPrayerLedger().days[day]?.[prayer]).length);
  useEffect(() => { if (focusDay && (focusDay !== day || day !== today)) setFocusDay(undefined); }, [focusDay, day, today]);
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
      </div>
    ) : null;
  const counts = s ? dailyCounts(s) : null;
  const full = s?.targets.length === 3;
  const items =
    day === today
      ? suggestions(day).map((name, i) => {
          const actual = full
            ? s?.targets[i]
            : friday
              ? i === 2
                ? s?.targets[0]
                : undefined
              : i < 2
                ? s?.targets[i]
                : undefined;
          return actual || { name, count: null, goal: 0 };
        })
      : friday ? s?.targets || [] : (s?.targets || []).slice(0, 2);
  const focusTargets: FocusTarget[] = [
    ...(items.length === 3 ? items.map((entry, slot) => ({
      slot, name: entry.name, count: entry.count, goal: entry.goal,
      label: slot === 2 ? 'Salavat' : 'Esmâ ' + (slot + 1),
    })) : []),
    { slot: 3, name: 'Günlük vird', label: 'Vird', count: counts?.vird ?? null, goal: 0 },
  ];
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
      <div className="cm-actions">
        <button type="button" className="cm-soft" onClick={() => launch('zikir')}>
          Tekâmül’ü aç <ArrowUpRight size={16} aria-hidden="true" />
        </button>
        {day === today && <button type="button" className="cm-gold tek-focus-entry" onClick={() => setFocusDay(day)}>
          <Focus size={16} aria-hidden="true" /> Odak Sayacı
        </button>}
      </div>
      <div className="cm-sync-row">
        <p role="status">
        {online && day === today
          ? 'Sayaçlar eşitleniyor. Buradaki değişiklikler Tekâmül Yolunda’ya da işlenir.'
          : s
            ? 'Son aktarım · ' +
              new Date(s.saved).toLocaleString('tr-TR', {
                day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
              })
            : day === today ? 'Sayaçlar kontrol ediliyor…' : 'Bu tarih için aktarılmış kayıt yok.'}
        </p>
        <div ref={host} hidden={!showPermission} className="cm-sync-icon" />
        {!showPermission && (
          <button type="button" className="cm-soft cm-sync-icon cm-sync-refresh"
            aria-label="Tekâmül sayaçlarını yenile" title="Tekâmül sayaçlarını yenile" onClick={refreshTekConnection}>
            <RefreshCw size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      {showPermission && state === 'blocked' && <p className="mt-1">İzin verilmiyorsa Tekâmül’ü bu tarayıcıda açık tut.</p>}
      {focusDay === day && day === today && <TekamulFocusCounter day={day} targets={focusTargets}
        online={online} inlineSaving={saving} onClose={() => setFocusDay(undefined)} />}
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
                    {(items.length === 3 ? i === 2 : friday)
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
                {t.count !== null &&
                  items.length === 3 &&
                  controls(i, t.name, t.count)}
              </div>
            ))
          ) : (
            <p className="mt-3">Bu tarih için sayaç kaydı yok.</p>
          )}
          <div className="cm-stat">
            <div className="cm-line flex-wrap">
              <strong>Günlük vird</strong>
              <span>
                {counts ? tesbihDisplay(counts.vird).repeats : '—'}
              </span>
            </div>
            {counts && <p className="mt-1">Çekilen: {tesbihDisplay(counts.vird).rounds}</p>}
            {counts && controls(3, 'Vird', counts.vird)}
          </div>
        </div>
        <div>
          <button className="tek-title" onClick={() => launch('checklist')}>
            Vakit namazları{' '}
            {'· ' + farzCount + '/5'}{' '}
            <ArrowUpRight size={14} />
          </button>
          <PrayerLedgerPanel day={day} today={today} onCountChange={setFarzCount} />
          <details>
            <summary>
              Nafileler ·{' '}
              {s ? s.amounts.slice(5, 9).filter(Boolean).length + '/4' : '—'}
            </summary>
            <p>
              {prayers
                .slice(5)
                .map((p, i) => (s?.amounts[i + 5] ? '✓ ' : '○ ') + p)
                .join(' · ')}
            </p>
          </details>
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
