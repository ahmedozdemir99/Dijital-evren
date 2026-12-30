import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { duas } from './duaData';
import { programSections } from './programData';
import { PROGRAM_KEY, EZBER_KEY, readProgramData, collectCommand } from '../core/services/commandBackup';
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Plus,
  Feather,
  BookOpen,
  Headphones,
  Puzzle,
  Moon,
  ArrowUpRight,
  Trash2,
  ListChecks,
  RefreshCw,
  PenLine,
  CalendarDays,
  ChartNoAxesColumn,
  Download,
  Upload,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { applications } from './IntegrationsPage';
import { independentApplicationHref as path } from '../integrations/shared/liveApplications';
import {
  localDateIso as iso,
  buildCalendarEvents,
} from '../core/services/integrationService';
import { COMMAND_KEY as key, MAX_COMMAND_BYTES, parseCommandBackup, mergeCommandBackup,
  persistCommandBackup, readCommandLog as read, type Task } from '../core/services/commandBackup';
import { commandGames as games, commandMemory, commandMemoryTitle, commandPoem, commandPoemTitle, commandTaskLink } from '../core/services/commandLinks';
import { readTek, TEK_EVENT, type History } from '../core/services/tekamul';
import { dayScoreItems, prayerAndTekItems, readStoredLedger, markStoredPrayer, PRAYER_EVENT, PRAYER_RESTORE_EVENT, type PrayerLedger } from '../core/services/prayerLedger';
import { commandPoemTask, istanbulDay, useCommandDailyPoem } from '../core/services/commandDailyPoem';
import { useLibraryCloud } from '../core/services/libraryCloud';
import { stats } from '../core/services/tally';
import { hasReadyCommandApp, readyCommandTasks, fridaySalawatForDate, fridaySalawat } from '../core/services/commandReadyTasks';
import { talks } from './talks';
import { applyShare, readShare, EZBER_EVENT, MIHRAP_ORIGIN } from '../core/services/ezberLink';
import { encodeShare, parseShare } from '../core/services/ezberShare';
import { hadithOfDay, sunnahOfDay } from './sunnahData';
import { useSunnah } from './useSunnah';
import { toggle, updateSunnah, SUNNAH_EVENT } from '../core/services/sunnah';
import { TekamulPanel } from './TekamulPanel';
import { useTek, saveTekMemory, saveTekProgram } from '../core/services/tekamulLink';
import { localDateIso } from '../core/services/integrationService';
import { counted } from '../core/services/tekamul';
import './command.css';

const shelf = 'dijital-kutuphanem';
const make = (id: string, label: string, title: string, url = ''): Task => ({
  id,
  label,
  title,
  url,
  done: false,
});
const date = (s: string) => new Date(s + 'T12:00:00');
function shift(s: string, n: number) {
  let d = date(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}
const icons = { talk: Headphones, poem: Feather, game: Puzzle, memory: Moon };
const planKey = 'evren.localWeeklyPlan.v1';
const progressKey = 'evren.localPlanChecks.v1';
const weekNames = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const familyTitle = 'Ailemle Yetişiyorum';
const dailyRoutineIds = ['quran', 'meal', 'tafsir', 'vird', 'rabita', 'murakabe'];

// Older entries contain two schedules separated by a line of three dashes.
function familyText(value: string) {
  return value.replace(/\r/g, '').split(/^[ \t]*---[ \t]*$/m, 1)[0].trim();
}

function parseFamily(text: string) {
  const lines = text.split('\n').map(line => line.trim());
  return { days: lines.slice(0, 7), extras: lines.slice(7).filter(Boolean) };
}

function loadFamilyPlan() {
  try {
    const text = familyText(localStorage.getItem(planKey) || '');
    const keys: unknown = JSON.parse(localStorage.getItem(progressKey) || '[]');
    if (!Array.isArray(keys) || !keys.every(k => typeof k === 'string')) throw new Error();
    return { text, checks: new Set<string>(keys), failed: false };
  } catch {
    return { text: '', checks: new Set<string>(), failed: true };
  }
}

function FamilyPlan({ day, week }: { day: string; week: string[] }) {
  const [expanded, setExpanded] = useState(false);
  const [{ text, checks, failed }, update] = useState(loadFamilyPlan);
  const [draft, edit] = useState<string | null>(null);
  const [error, report] = useState('');
  const selected = (date(day).getDay() + 6) % 7;
  useEffect(() => {
    const refresh = () => update(loadFamilyPlan());
    window.addEventListener('evren-program', refresh);
    return () => window.removeEventListener('evren-program', refresh);
  }, []);
  if (failed) return <p role="alert" className="cm-box">Aile programı okunamadı. Tarayıcı depolamasını kontrol et.</p>;

  function save(value: string) {
    const { days } = parseFamily(value);
    if (value && (days.length !== 7 || days.some(d => !d))) {
      report('Yedi gün için birer satır gir. Boş günlere çizgi koy.');
      return;
    }
    try {
      if (value) localStorage.setItem(planKey, value);
      else {
        localStorage.removeItem(progressKey);
        localStorage.removeItem(planKey);
      }
      update({ text: value, checks: value ? checks : new Set<string>(), failed: false });
      edit(null);
      report('');
    } catch { report('Program kaydedilemedi. Tarayıcı depolamasını kontrol et.'); }
  }

  function toggle(id: string) {
    const next = new Set(checks);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    try {
      localStorage.setItem(progressKey, JSON.stringify([...next]));
      update({ text, checks: next, failed: false });
      report('');
    } catch { report('İşaret kaydedilemedi. Tarayıcı depolamasını kontrol et.'); }
  }

  const plan = parseFamily(text);
  const daily = plan.days.flatMap((line, i) => !line || line === '-' ? [] : [{
    id: JSON.stringify([week[i], 0, line]), title: line, index: i, initial: false,
  }]);
  const skills = plan.extras.flatMap(line => {
    const match = line.match(/^(.+?)\s*·\s*(.+)$/);
    const group = match?.[1].trim() || '';
    const parts = match ? match[2].split(',') : [line];
    return parts.map(part => part.trim()).filter(Boolean).map(part => {
      const name = part.replace(/^✅\s*/, '');
      return {
        id: JSON.stringify(['skill', group, name]),
        title: group ? group + ' · ' + name : name,
        initial: part.startsWith('✅'),
      };
    });
  });

  type Item = { id: string; title: string; initial: boolean; index?: number };
  function done(item: Item) {
    // A pre-marked skill starts complete. A stored check reverses its initial state.
    return checks.has(item.id) !== item.initial;
  }
  function meter(items: Item[], label: string) {
    const count = items.filter(done).length;
    const percent = items.length ? Math.round(100 * count / items.length) : 0;
    return (
      <div className="mt-2">
        <div className="cm-line text-sm" aria-live="polite">
          <strong>{label}</strong>
          <span className="font-semibold tabular-nums text-[var(--mint)]">{count}/{items.length} · %{percent}</span>
        </div>
        <progress aria-label={label} className="w-full" value={count} max={items.length || 1} />
      </div>
    );
  }
  function row(item: Item, n: number) {
    const checked = done(item);
    const isDay = item.index !== undefined;
    const icon = isDay ? item.title.match(/^(\p{Extended_Pictographic}\S*)\s+(?=\S)/u) : null;
    const columns = isDay ? '1.15em 6.8em 1.3em minmax(0, 1fr)' : '1.15em minmax(0, 1fr)';
    return (
      <label key={item.id + ':' + n}
        className="grid min-h-10 cursor-pointer items-start gap-x-1.5 py-2 leading-5"
        style={{ gridTemplateColumns: columns }}>
        <input type="checkbox" className="mt-0.5 size-4" checked={checked} onChange={() => toggle(item.id)} />
        {item.index !== undefined && <span className={item.index === selected ? 'font-semibold text-[var(--mint)]' : ''}>
          {weekNames[item.index]}
        </span>}
        {isDay && <span className="text-center">{icon?.[1]}</span>}
        <span className={checked ? 'min-w-0 line-through' : 'min-w-0'}>
          {icon ? item.title.slice(icon[0].length) : item.title}
        </span>
      </label>
    );
  }
  return (
    <section className="cm-box" aria-label="Aile programı">
      <div className="cm-line flex-wrap">
        <strong className="text-sm font-bold text-[var(--accent)]">Ailemle Yetişiyorum</strong>
        {draft === null && <button type="button" className="cm-soft" onClick={() => {
          edit(text);
        }}>{text ? 'Programı düzenle' : 'Programı ekle'}</button>}
      </div>
      {draft !== null ? (
        <div className="mt-3">
          <label htmlFor="local-plans">Pazartesiden pazara her gün için bir satır yaz. Boş günlere - koy. Sonraki satırlara becerileri tek tek yaz. Tamamlananlara ✅ ekleyebilirsin.</label>
          <textarea id="local-plans" rows={12} autoComplete="off" spellCheck={false}
            value={draft} onChange={e => { edit(e.target.value); report(''); }} />
          <p className="mb-3 text-sm">Program ve işaretler yalnızca bu tarayıcıda saklanır. Yedeğe girmez. Site verilerini temizlersen silinir.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="cm-gold" disabled={!familyText(draft)} onClick={() => save(familyText(draft))}>Kaydet</button>
            <button type="button" className="cm-soft" onClick={() => { edit(null); report(''); }}>Vazgeç</button>
            {text && <button type="button" className="cm-soft" onClick={() => {
              if (confirm('Aile programı ve işaretleri bu tarayıcıdan silinsin mi?')) save('');
            }}>Programı sil</button>}
          </div>
        </div>
      ) : (
        <div className="mt-3 break-words border-t border-[var(--line)] pt-3">
          <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
            className="flex w-full items-center justify-between gap-3 text-left font-semibold">
            <span className="flex-1 text-left!">Haftalık program</span>
            <ChevronRight aria-hidden="true" size={18} className={expanded ? 'rotate-90' : ''} />
          </button>
          {text ? (
            <>
              {meter(daily, 'Haftalık çetele')}
              {expanded ? (
                <>
                  {daily.map(row)}
                  <div className="mt-2 border-t border-[var(--line)] pt-2">
                    {skills.length ? (
                      <>{meter(skills, 'Beceri ve Gelişim')}{skills.map(row)}</>
                    ) : <p className="text-sm">Beceri ve Gelişim için programın yedinci satırından sonra becerilerini ekle.</p>}
                  </div>
                </>
              ) : daily.some(item => item.index === selected)
                ? daily.filter(item => item.index === selected).map(row)
                : <p className="mt-1 text-sm">Seçili gün için etkinlik yok.</p>}
            </>
          ) : <p className="mt-1 text-sm">Çeteleyi başlatmak için Programı ekle düğmesini kullan.</p>}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

const ezberStates = ['Çalışılıyor', 'Ezberlendi', 'Tekrar edildi'];
function readObject<T>(key: string): Record<string, T> {
  try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch { return {}; }
}
// This program line and the Sabah mark of the prayer ledger are one tick.
const fajrId = programSections[0].title + '|Sabah namazı';
/** False when the mark could not be stored. */
function markFajr(value: boolean, day: string) {
  try { markStoredPrayer('Sabah', value, day); } catch { return false; }
  // The open ledger panel reads the record again.
  window.dispatchEvent(new Event(PRAYER_RESTORE_EVENT));
  window.dispatchEvent(new Event(PRAYER_EVENT));
  return true;
}

function ProgramAccordion() {
  const [done, setDone] = useState(() => readObject<string[]>(PROGRAM_KEY));
  const [error, setError] = useState('');
  const day = localDateIso();
  const [synced, setSynced] = useState(false);
  useEffect(() => {
    const refresh = () => setDone(readObject<string[]>(PROGRAM_KEY));
    window.addEventListener('evren-program', refresh);
    return () => window.removeEventListener('evren-program', refresh);
  }, []);
  const today = JSON.stringify(done[day] ?? null);
  // Send the whole day, and keep trying until Tekâmül confirms it.
  useEffect(() => {
    const list: string[] | null = JSON.parse(today);
    setSynced(false);
    if (!list) return;
    let timer = 0;
    let stopped = false;
    const send = async () => {
      const ok = await saveTekProgram(day, list);
      if (stopped) return;
      if (ok) setSynced(true);
      else timer = window.setTimeout(send, 3000);
    };
    void send();
    return () => { stopped = true; window.clearTimeout(timer); };
  }, [day, today]);
  const fajr = usePrayerLedger().days[day]?.Sabah;
  // The ledger wins; a tick made here before the link existed is carried into it once.
  useEffect(() => {
    const all = readObject<string[]>(PROGRAM_KEY);
    const list = all[day] || [];
    const ticked = list.includes(fajrId);
    if (fajr === undefined) { if (ticked) markFajr(true, day); return; }
    if (fajr === ticked) return;
    const next = { ...all, [day]: fajr ? [...list, fajrId] : list.filter(item => item !== fajrId) };
    try { localStorage.setItem(PROGRAM_KEY, JSON.stringify(next)); } catch { return; }
    setDone(next);
    window.dispatchEvent(new Event('evren-program'));
  }, [day, fajr]);
  // The weekly program resets on Monday; a tick from an earlier day of the week stays visible.
  const noon = new Date(day + 'T12:00:00');
  const weekday = (noon.getDay() + 6) % 7;
  const earlier = new Set(Array.from({ length: weekday }, (_, i) => {
    const date = new Date(noon);
    date.setDate(date.getDate() - i - 1);
    return done[localDateIso(date)] || [];
  }).flat());
  // The family plan already holds a weekly schedule, so it is not listed twice.
  const hasFamilyPlan = !!loadFamilyPlan().text;
  const todayName = noon.toLocaleDateString('tr-TR', { weekday: 'long' });
  const toggle = (id: string) => {
    // The effect above copies the ledger's mark back into the program.
    if (id === fajrId) { setError(markFajr(!fajr, day) ? '' : 'İşaret kaydedilemedi.'); return; }
    const all = readObject<string[]>(PROGRAM_KEY);
    const list = all[day] || [];
    const next = { ...all, [day]: list.includes(id) ? list.filter(item => item !== id) : [...list, id] };
    try { localStorage.setItem(PROGRAM_KEY, JSON.stringify(next)); setError(''); }
    catch { setError('İşaret kaydedilemedi.'); }
    setDone(next);
    window.dispatchEvent(new Event('evren-program'));
  };
  return (
    <div className="grid gap-2">
      <p className="text-center text-sm font-semibold text-[var(--mint)]!">İlim • İbadet • Ahlak • Hizmet</p>
      {programSections.filter(section => !(hasFamilyPlan && section.title.startsWith('Haftalık'))).map(section => {
        const weekly = section.title.startsWith('Haftalık');
        const sport = section.title.startsWith('Spor');
        const rows = section.items.map(item => {
          const id = section.title + '|' + item;
          const before = weekly && earlier.has(id);
          return { item, id, before, checked: before || !!done[day]?.includes(id), isToday: weekly && item.startsWith(todayName + ':') };
        });
        const count = rows.filter(row => row.checked).length;
        return (
          <details key={section.title} name="program" className="rounded-lg border border-[var(--line)] p-3 open:border-[var(--mint)]">
            <summary className="cursor-pointer text-base! font-semibold text-[var(--ink)]!">
              {section.title} · {sport ? count + ' yapıldı' : count + '/' + rows.length}
            </summary>
            <ul className="mt-3 grid gap-2 text-base leading-7 text-[var(--ink)]">
              {rows.map(row => (
                <li key={row.item} className={'rounded-lg border-2 py-1 px-1 ' + (row.isToday ? 'border-[var(--mint)] font-bold' : 'border-transparent')}>
                  <label className="flex items-start gap-3">
                    <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[var(--mint)]"
                      checked={row.checked} disabled={row.before} onChange={() => toggle(row.id)} />
                    <span>{row.item}{row.isToday && ' (bugün)'}</span>
                  </label>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
      {error && <p role="alert">{error}</p>}
      {done[day] && <p role="status" className="text-sm">{synced ? 'Tekâmül’e işlendi.' : 'Tekâmül bağlantısı bekleniyor…'}</p>}
      <p className="text-center text-base! leading-7! text-[var(--ink)]!">
        “Rabbimiz! Bize dünyada iyilik, ahirette de iyilik ver ve bizi cehennem azabından koru.” (Bakara, 2/201)
      </p>
    </div>
  );
}

// The last status Tekâmül reported per dua, to tell its own changes from stale ones.
const tekSeenKey = 'evren.ezber.tek.v1';

function DuaAccordion() {
  const history = useTek();
  const [local, setLocal] = useState(() => readObject<string>(EZBER_KEY));
  const [notice, setNotice] = useState<{ title: string; text: string } | null>(null);
  // The newest day Tekâmül reported its memorisation list.
  const remote = Object.keys(history).sort().reverse().map(key => history[key].ezber).find(Boolean);
  const reported = JSON.stringify(remote?.filter(item => item.name.startsWith('Dua: ')) ?? null);
  useEffect(() => {
    const refresh = () => setLocal(readObject<string>(EZBER_KEY));
    window.addEventListener(EZBER_EVENT, refresh);
    window.addEventListener('storage', refresh);
    refresh();
    return () => { window.removeEventListener(EZBER_EVENT, refresh); window.removeEventListener('storage', refresh); };
  }, []);
  // Unsent marks are tried again while the list is open.
  const [retry, setRetry] = useState(0);
  useEffect(() => { const timer = window.setInterval(() => setRetry(n => n + 1), 5000); return () => window.clearInterval(timer); }, []);
  // A change made in Tekâmül comes in; a newer mark from here or Mihrap goes out to it.
  useEffect(() => {
    const list: { name: string; status: string }[] | null = JSON.parse(reported);
    if (!list) return;
    const seen = readObject<string>(tekSeenKey);
    const mine = readObject<string>(EZBER_KEY);
    const changed = list.filter(item => seen[item.name] !== item.status && mine[item.name] !== item.status
      && (seen[item.name] !== undefined || !mine[item.name]));
    if (changed.length) applyShare(parseShare(Object.fromEntries(changed.map(item => [item.name, [item.status, Date.now()]]))));
    try { localStorage.setItem(tekSeenKey, JSON.stringify(Object.fromEntries(list.map(item => [item.name, item.status])))); } catch { /* compared again next time */ }
    const now = readObject<string>(EZBER_KEY);
    const behind = Object.keys(now).find(name => list.find(item => item.name === name)?.status !== now[name]);
    // One at a time: the next report brings us back here for the following one.
    if (behind) void saveTekMemory(localDateIso(), behind, now[behind]);
  }, [reported, local, retry]);
  const mark = async (title: string, status: string) => {
    const name = ('Dua: ' + title).slice(0, 90);
    if (!applyShare({ [name]: [status, Date.now()] })) setLocal({ ...local, [name]: status });
    setNotice({ title, text: 'Tekâmül’e gönderiliyor…' });
    const ok = await saveTekMemory(localDateIso(), name, status);
    setNotice({ title, text: ok ? 'Tekâmül’e işlendi.' : 'Burada kaydedildi; Tekâmül bağlanınca gönderilir.' });
  };
  const openMihrap = () => {
    window.open(MIHRAP_ORIGIN + '/?ders=ezber' + encodeShare(readShare()), '_blank');
  };
  return (
    <div className="grid gap-2">
      <button type="button" onClick={openMihrap} className="cm-soft min-h-11 rounded-xl px-3 text-sm font-semibold">
        Ezberlerimi Mihrap ve Minber’de takip et
      </button>
      {duas.map((dua, index) => (
        <details key={dua.title} name="dua" className="rounded-lg border border-[var(--line)] p-3 open:border-[var(--mint)]"
          onToggle={event => {
            if (!event.currentTarget.open) event.currentTarget.querySelectorAll('audio').forEach(audio => audio.pause());
          }}>
          <summary className="cursor-pointer text-base! font-semibold text-[var(--ink)]!">{index + 1}. {dua.title}</summary>
          <div className="mt-3 grid gap-3 break-words">
            <p lang="ar" dir="rtl" style={{ fontFamily: "'Amiri', 'Scheherazade New', serif" }}
              className="text-center text-[2rem]! leading-[2.4]! text-[var(--mint)]!">{dua.arabic}</p>
            <p className="text-base! leading-7! text-[var(--ink)]!"><strong>Okunuşu:</strong> {dua.reading}</p>
            <p className="text-base! leading-7! text-[var(--ink)]!"><strong>Anlamı:</strong> {dua.meaning}</p>
            <p className="text-sm text-[var(--muted)]">{dua.source}</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label={dua.title + ' ezber durumu'}>
              {ezberStates.map(status => {
                const name = ('Dua: ' + dua.title).slice(0, 90);
                const current = local[name];
                return (
                  <button key={status} type="button" aria-pressed={current === status} onClick={() => void mark(dua.title, status)}
                    className={'min-h-11 rounded-xl border px-3 text-sm font-semibold ' + (current === status ? 'border-[var(--mint)] bg-[var(--mint)] text-[var(--paper)]' : 'border-[var(--line)] text-[var(--ink)]')}>
                    {status}
                  </button>
                );
              })}
            </div>
            {notice?.title === dua.title && <p role="status" className="text-sm">{notice.text}</p>}
            {dua.audio ? dua.audio.map(track => (
              <div key={track.src}>
                <p className="mb-1 text-sm">{track.label}</p>
                <audio className="block h-10 w-full" controls preload="none" src={track.src}
                  aria-label={dua.title + ' – ' + track.label} />
              </div>
            )) : <p className="text-sm text-[var(--muted)]">Ses kaydı yok</p>}
          </div>
        </details>
      ))}
    </div>
  );
}

function SunnahToday() {
  const state = useSunnah();
  const day = localDateIso();
  const [no, meaning, source] = hadithOfDay(day);
  const sunnah = sunnahOfDay(day);
  const [error, setError] = useState('');
  const tick = () => setError(updateSunnah(s => ({ ...s, days: { ...s.days, [day]: toggle(s.days[day] ?? [], sunnah.id) } })) ? '' : 'İşaret kaydedilemedi.');
  return (
    <div className="mt-3 grid gap-2 rounded-xl border border-[var(--line)] p-3">
      <p className="text-base! leading-7! text-[var(--ink)]!"><strong>Günün hadisi:</strong> {meaning}</p>
      <p className="text-sm text-[var(--muted)]">Kırk Hadis {no} · {source}</p>
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" className="size-5 shrink-0" checked={!!state.days[day]?.includes(sunnah.id)} onChange={tick} />
        <span><strong>Günün sünneti:</strong> {sunnah.title}</span>
      </label>
      {error && <p role="alert" className="text-sm">{error}</p>}
      <Link to="/peygamberimizi-tani" className="cm-soft inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-sm font-semibold">
        Peygamberimizi Tanı ve Sünnetiyle Yaşa
      </Link>
    </div>
  );
}


type ProgressLog = Record<string, { items: Task[] }>;
function usePrayerLedger() {
  const [ledger, setLedger] = useState(readLedgerView);
  useEffect(() => {
    const refresh = () => setLedger(readLedgerView());
    window.addEventListener(PRAYER_EVENT, refresh);
    window.addEventListener(PRAYER_RESTORE_EVENT, refresh);
    window.addEventListener('storage', refresh);
    refresh();
    return () => {
      window.removeEventListener(PRAYER_EVENT, refresh);
      window.removeEventListener(PRAYER_RESTORE_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);
  return ledger;
}
function readLedgerView() {
  return { days: readStoredLedger()?.days ?? {} };
}
type Period = 'day' | 'week' | 'month' | 'year';
const periodNames: Record<Period, string> = { day: 'Günlük', week: 'Haftalık', month: 'Aylık', year: 'Yıllık' };
function periodDates(period: Period, day: string, recorded: string[]) {
  const weekday = date(day).getDay();
  if (period === 'day') return [day];
  if (period === 'week') return Array.from({ length: 7 }, (_, i) => shift(day, i - ((weekday + 6) % 7)));
  return recorded.filter(value => value.startsWith(day.slice(0, period === 'month' ? 7 : 4)));
}
function ProgressReport({ log, tek, ledger, day }: { log: ProgressLog; tek: History; ledger: { days: PrayerLedger['days'] }; day: string }) {
  const [period, setPeriod] = useState<Period>('day');
  const [program, setProgram] = useState(() => readProgramData().program);
  useEffect(() => {
    const refresh = () => setProgram(readProgramData().program);
    window.addEventListener('evren-program', refresh);
    window.addEventListener('storage', refresh);
    return () => { window.removeEventListener('evren-program', refresh); window.removeEventListener('storage', refresh); };
  }, []);
  // Weekly and sports items are choices, not daily targets, so they are not scored.
  const programIds = programSections.filter(section => !/^(Haftalık|Spor)/.test(section.title))
    .flatMap(section => section.items.map(item => section.title + '|' + item))
    .filter(id => id !== fajrId); // already scored under the farz prayers
  const recorded = [...new Set([...Object.keys(log), ...Object.keys(tek), ...Object.keys(ledger.days), ...Object.keys(program)])].sort();
  const dates = periodDates(period, day, recorded);
  const report = (range: string[]) => {
    const groups = new Map<string, { total: number; done: number }>();
    const count = (label: string, finished: boolean) => {
      const group = groups.get(label) || { total: 0, done: 0 };
      group.total++;
      if (finished) group.done++;
      groups.set(label, group);
    };
    range.forEach(value => {
      (log[value]?.items || []).forEach(task => count(task.label || 'Diğer', task.done));
      const extra = prayerAndTekItems(ledger, value, counted(tek[value]));
      extra.farz.forEach(item => count('Farz namazlar', item.done));
      extra.tek.forEach(item => count('Tekâmül', item.done));
      const ticked = program[value];
      if (ticked?.length) programIds.forEach(id => count('Günlük yaşam programı', ticked.includes(id)));
    });
    const total = [...groups.values()].reduce((n, group) => n + group.total, 0);
    const done = [...groups.values()].reduce((n, group) => n + group.done, 0);
    return { total, done, percent: total ? Math.round(done * 100 / total) : 0,
      groups: [...groups.entries()].map(([label, value]) => ({ label, ...value, percent: Math.round(value.done * 100 / value.total) })).sort((a,b) => a.label.localeCompare(b.label, 'tr')) };
  };
  const value = report(dates);
  const periodTitle = periodNames[period];
  const long = (value: string) => date(value).toLocaleDateString('tr-TR');
  const periodText = period === 'day' ? long(dates[0])
    : period === 'week' ? long(dates[0]) + ' – ' + long(dates[6])
    : date(day).toLocaleDateString('tr-TR', period === 'month' ? { month: 'long', year: 'numeric' } : { year: 'numeric' });
  return <details className="cm-box">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
      <span><ChartNoAxesColumn className="inline mr-2" />İlerleme raporu</span>
      <span className="text-sm font-normal text-[var(--muted)]">Aç / Kapat</span>
    </summary>
    <div className="mt-3">
      <div className="cm-line flex-wrap gap-2">
        <label htmlFor="command-progress-period" className="text-sm">Rapor dönemi</label>
        <select id="command-progress-period" className="cm-soft" value={period} onChange={event => setPeriod(event.target.value as Period)}>
          <option value="day">Gün</option>
          <option value="week">Hafta</option>
          <option value="month">Ay</option>
          <option value="year">Yıl</option>
        </select>
      </div>
      <div className="cm-stat mt-3">
        <div className="cm-line flex-wrap"><strong>{periodTitle} ilerleme · {periodText}</strong><b className="tabular-nums">%{value.percent} · {value.done}/{value.total}</b></div>
        <progress max={100} value={value.percent} />
        {value.groups.length ? <div className="mt-2 grid gap-2">{value.groups.map(group =>
          <div key={group.label}>
            <div className="cm-line text-sm"><span>{group.label}</span><span className="tabular-nums">%{group.percent} · {group.done}/{group.total}</span></div>
            <progress max={100} value={group.percent} />
          </div>)}</div> : <p className="mt-2 text-sm">Bu dönem için henüz çetele kaydı yok.</p>}
      </div>
    </div>
  </details>;
}

const labels = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
export default function CommandPage() {
  const store = useAppStore();
  const cloud = useLibraryCloud();
  const { books, moduleSettings, moduleRecords, preferences, initialized } =
    store;
  // The command panel must use the same local library records as Digital Library.
  // Cloud records are merged as a fallback/additional source, without duplicates.
  const localActive = books
    .filter((b) => !b.isDemo && !b.isArchived && b.status === 'okunuyor' &&
      b.totalPages > 0 && b.currentPage < b.totalPages)
    .map((b) => ({
      id: b.id,
      title: b.title,
      currentPage: b.currentPage,
      totalPages: b.totalPages,
      status: 'okunuyor' as const,
    }));
  const localBookKeys = new Set(localActive.map((b) =>
    (b.title.trim() + '|' + b.totalPages).toLocaleLowerCase('tr-TR')));
  const cloudActive = cloud.books
    .filter((b) => b.status === 'reading' && b.currentPage < b.totalPages)
    .filter((b) => !localBookKeys.has(
      (b.title.trim() + '|' + b.totalPages).toLocaleLowerCase('tr-TR')));
  const active = [...localActive, ...cloudActive];
  const [restoreStatus, setRestoreStatus] = useState('');
  const [readyApp, setReadyApp] = useState('');
  const [picked, setPicked] = useState<{day: string; id: string}>({day: '', id: ''});
  const [added, setAdded] = useState<{day: string; title: string}>({day: '', title: ''});
  const [addError, setAddError] = useState<{day: string; message: string}>({day: '', message: ''});
  const [today, clock] = useState(() => iso()),
    [day, setDay] = useState(() => iso()),
    [log, setLog] = useState(read);
  const [poemToday, setPoemToday] = useState(istanbulDay);
  const [text, write] = useState(''),
    [mod, choose] = useState(''),
    [filter, show] = useState(false),
    [error, warn] = useState('');
  const enabled = (id: string) =>
    !moduleSettings.some((s) => s.moduleId === id && !s.enabled);
  const modules = applications
    .map((m) => ({ id: m.appId, name: m.name }))
    .filter((m) => enabled(m.id));
  const poemEnabled = enabled('siir-deryasi');
  const poem = useCommandDailyPoem(day === today ? poemToday : day, poemToday, poemEnabled);
  const syncPoem = (task: Task) => commandPoemTask(task, day, today, poem);
  const num = Math.floor(Date.parse(day) / 86400000) + 1000000;
  function defaults(offset = 0) {
    const pick = <T,>(list: T[]) =>
      list[(((num + offset) % list.length) + list.length) % list.length];
    const [title, url] = pick(talks), [game, gameRoute] = pick([...games]);
    const isFriday = date(day).getDay() === 5;
    const tasks = [
      make('quran', 'Kur’an', 'Günlük 1 hizb oku'),
      make('meal', 'Kur’an meali', 'Günlük meal oku'),
      make('tafsir', 'Tefsir ve tefekkür', 'Anlamını derinleştirmek istediğin ayetleri tefsirden incele'),
      make('vird', isFriday ? 'Cuma salavatı' : 'Günlük vird', isFriday ? fridaySalawat[fridaySalawatForDate(day)] : 'Günlük virdini tamamla'),
      make('rabita', 'Günlük rabıta', 'Günlük rabıta çalışmanı tamamla', path('tekamul-yolunda-v4') + '#zikir'),
      make('murakabe', 'Günlük murakabe', 'Günlük murakabe çalışmanı tamamla', path('tekamul-yolunda-v4') + '#zikir'),
      make('talk', 'Günün sohbeti', title, url),
      make('memory', 'Günün ezberi', commandMemoryTitle, commandMemory),
      make('game', 'Günün oyunu', game + ' · Bir tur oyna', path('oyun-kulubu') + gameRoute),
    ];
    if (poemEnabled)
      tasks.splice(1, 0, make('poem', 'Günün şiiri', commandPoemTitle, commandPoem));
    return tasks;
  }
  const entry = log[day] || { items: [], note: '' };
  const { items: savedItems, note } = entry;
  const items = savedItems.map(commandTaskLink).map(syncPoem);
  function save(list: Task[], memo = note, onError: (message: string) => void = warn) {
    const current = read();
    const all = { ...current, [day]: { ...current[day], items: list, note: memo } };
    try {
      localStorage.setItem(key, JSON.stringify(all));
      setLog(all);
      warn('');
      return true;
    } catch {
      onError('Görev kaydedilemedi. Tarayıcı depolamasını kontrol et.');
      return false;
    }
  }
  useEffect(() => {
    const refresh = () => setLog(read());
    const refreshDay = () => {
      const now = iso();
      setPoemToday(istanbulDay());
      if (today !== now) {
        clock(now);
        setDay((d) => (d === today ? now : d));
      }
    };
    const timer = setInterval(refreshDay, 15000);
    const onVisible = () => { if (!document.hidden) refreshDay(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('storage', refresh);
    window.addEventListener('evren:command-updated', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('evren:command-updated', refresh);
    };
  }, [today]);
  useEffect(() => {
    if (!initialized || day !== today) return;
    const current = read()[day];
    if (!current) { save(defaults()); return; }
    const existing = new Set(current.items.map(task => task.id));
    const routines = defaults().filter(task => dailyRoutineIds.includes(task.id) && !existing.has(task.id) && !current.excluded?.includes(task.id));
    if (routines.length) save([...current.items, ...routines], current.note);
  }, [initialized, today, day]);
  const tek = useTek();
  const ledger = usePrayerLedger();
  const forDay = (date: string) => dayScoreItems(ledger, date, today, log[date]?.items || [], counted(tek[date]));
  const total = stats(forDay(day)),
    monday = shift(day, -((date(day).getDay() + 6) % 7));
  const week = labels.map((_, i) => shift(monday, i));
  const days = Array.from(new Set([...Object.keys(log),...Object.keys(tek),...Object.keys(ledger.days)]));
  const periods = [
    ['Seçili hafta', week],
    ['Seçili ay', days.filter((s) => s.startsWith(day.slice(0, 7)))],
    ['Tüm zamanlar', days],
  ] as const;
  const present = (t: Task) => items.some((x) => x.id === t.id);
  const suggestions = defaults().filter((t) => !present(t)).map(syncPoem);
  const events = buildCalendarEvents({
    books: books.filter((b) => !b.isDemo),
    moduleRecords: moduleRecords.filter((r) => !r.isDemo),
    moduleSettings,
    preferences,
    centerColors: {},
  })
    .filter((e) => e.date === day && !items.some((t) => t.id === e.id))
    .map((e) => make(e.id, e.moduleName, e.title, e.route));
  const extras = [
    make(
      'quote',
      'Günün alıntısı',
      'Okuduğun kitaptan bir cümle seç',
      path('alinti-defterim'),
    ),
  ].filter((t) => !present(t) && enabled('alinti-defterim'));
  const readyApps = modules.filter((module) => hasReadyCommandApp(module.id));
  const selectedApp = readyApps.some((module) => module.id === readyApp) ? readyApp : '';
  const ready = readyCommandTasks([...suggestions, ...extras], items, enabled, selectedApp, day);
  const selectedReady = picked.day === day ? ready.find(task => task.id === picked.id) : undefined;
  function addTask(task: Task) {
    setAdded({day, title: ''});
    setAddError({day, message: ''});
    const latest = read()[day];
    const latestItems = latest?.items ?? savedItems;
    if (latestItems.some(existing => existing.id === task.id)) {
      setLog(read());
      setAddError({day, message: 'Bu görev zaten çetelede.'});
      return false;
    }
    if (!save([...latestItems, task], latest?.note ?? note, message => setAddError({day, message}))) return false;
    setAdded({day, title: task.title});
    show(false);
    return true;
  }
  function change(t: Task, patch: Partial<Task>) {
    save(items.map((x) => (x === t ? { ...x, ...patch } : x)));
  }
  function swap(t: Task) {
    for (let i = 1; i <= 50; i++) {
      const next = defaults(i).find(
        (x) => x.id === t.id && x.title !== t.title,
      );
      if (next) {
        change(t, next);
        return;
      }
    }
    warn('Bu öneri için başka seçenek yok.');
  }
  function download() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(collectCommand(), null, 2)], { type: 'application/json' }),
    );
    a.download = 'Komuta-Merkezi-Yedek-' + today + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function restore(file: File) {
    setRestoreStatus('');
    if (file.size > MAX_COMMAND_BYTES) {
      warn('Yedek dosyası 10 MB sınırını aşıyor. Kayıtlar değişmedi.');
      return;
    }
    try {
      const raw = await file.text();
      const incoming = parseCommandBackup(raw);
      const before = collectCommand();
      const merged = mergeCommandBackup(before, incoming);
      persistCommandBackup(merged);
      setLog(merged.log);
      window.dispatchEvent(new Event(TEK_EVENT));
      window.dispatchEvent(new Event(PRAYER_RESTORE_EVENT));
      window.dispatchEvent(new Event(EZBER_EVENT));
      window.dispatchEvent(new Event(SUNNAH_EVENT));
      window.dispatchEvent(new Event('evren-program'));
      warn('');
      setRestoreStatus('Yedek birleştirildi. Aynı görev veya tarih için mevcut kayıtların korundu.');
    } catch {
      warn('Yedek açılamadı veya kaydedilemedi. Dosyayı ve tarayıcıdaki boş alanı kontrol et.');
    }
  }
  function addRow(t: Task) {
    return (
      <button
        key={t.id}
        className="cm-add"
        onClick={() => {
          addTask(t);
        }}
      >
        <Plus size={16} />
        <span>
          <b>{t.label}</b>
          {t.title}
        </span>
      </button>
    );
  }
  return (
    <div className="cm">
      <header
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 65% 135%,#386568 0%,transparent 65%),linear-gradient(115deg,#0b1626,#203953 63%,#10192d)',
        }}
      >
        <div>
          <small>
            {date(day).toLocaleDateString('tr-TR', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
          </small>
          <h1>Komuta Merkezi</h1>
          <p aria-live="polite">
            {total.n
              ? total.d +
                ' / ' +
                total.n +
                ' tamamlandı  ·  ' +
                (total.n - total.d) +
                ' kaldı'
              : 'Bu gün için henüz görev yok'}
          </p>
        </div>
        <div
          className="cm-ring"
          style={{
            background: 'conic-gradient(#f3ce8d ' + total.p + '%,#ffffff29 0)',
          }}
        >
          <div>
            <strong>%{total.p}</strong>Günlük
          </div>
        </div>
      </header>
      <div className="cm-box cm-week">
        <div className="cm-calendar-controls" role="group" aria-label="Takvim gezinmesi">
          <button
            type="button"
            className="cm-soft cm-calendar-arrow"
            aria-label="Önceki hafta"
            onClick={() => setDay(shift(day, -7))}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <div className="cm-calendar-date">
            <span aria-hidden="true">{day.split('-').reverse().join('.')}</span>
            <CalendarDays size={14} aria-hidden="true" />
            <input
              aria-label="Tarih seç"
              type="date"
              value={day}
              onClick={(e) => {
                // The input remains the control, even on browsers without showPicker().
                try { e.currentTarget.showPicker?.(); } catch { /* native picker handles the tap */ }
              }}
              onChange={(e) => {
                if (e.target.value) setDay(e.target.value);
              }}
            />
          </div>
          <button type="button" className="cm-soft cm-calendar-today" onClick={() => setDay(today)}>
            Bugün
          </button>
          <button
            type="button"
            className="cm-soft cm-calendar-arrow"
            aria-label="Sonraki hafta"
            onClick={() => setDay(shift(day, 7))}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="cm-days">
          {week.map((s, i) => {
            let a = stats(forDay(s));
            return (
              <button
                key={s}
                aria-pressed={s === day}
                onClick={() => {
                  setDay(s);
                  show(false);
                }}
              >
                {labels[i]}
                <strong>{date(s).getDate()}</strong>
                <span>{a.n ? '%' + a.p : '—'}</span>
              </button>
            );
          })}
        </div>
      </div>
      <FamilyPlan day={day} week={week} />
      <ProgressReport log={log} tek={tek} ledger={ledger} day={day} />
      {error && (
        <p role="alert" className="cm-box">
          {error}
        </p>
      )}
      <section className="cm-box">
        <div className="cm-line flex-wrap">
          <h2>
            <BookOpen /> Okumakta olduğum kitaplar
          </h2>
          {cloud.signedIn ? (
            <button className="cm-soft" onClick={cloud.disconnect}>
              Bağlantıyı kes
            </button>
          ) : (
            cloud.status !== 'loading' && (
              <button className="cm-gold" onClick={cloud.connect}>
                Google ile bağlan
              </button>
            )
          )}
        </div>
        {active.length === 0 && (
          <p className="mt-2" role="status">
            {cloud.message}
          </p>
        )}
        {cloud.signedIn && cloud.status === 'error' && (
          <button className="cm-soft" onClick={cloud.connect}>
            Yeniden dene
          </button>
        )}
        {active.map((b) => (
          <div className="cm-stat" key={b.id}>
            <div className="cm-line flex-wrap">
              <strong className="break-words min-w-0">{b.title}</strong>
              <span>
                <b className="mr-2 text-[var(--mint)]">Okunuyor</b>
                {b.currentPage} / {b.totalPages} sayfa ·{' '}
                <b>%{Math.round((100 * b.currentPage) / b.totalPages)}</b>
              </span>
            </div>
            <progress value={b.currentPage} max={b.totalPages} />
          </div>
        ))}
      </section>
      <TekamulPanel data={tek[day]} day={day} today={today}/>
      <fieldset className="cm-cols">
        <div>
          <section className="cm-box">
            <div className="cm-line">
              <h2>
                <ListChecks /> Günlük çetele
              </h2>
              <button className="cm-soft" onClick={() => show(!filter)}>
                {filter ? 'Tümü' : 'Kalanlar'} (
                {filter ? items.length : items.filter(t=>!t.done).length})
              </button>
            </div>
            <form
              className="cm-form cm-task-form"
              onSubmit={(e) => {
                e.preventDefault();
                const title = text.trim();
                if (!title) return;
                if (addTask(make(
                  typeof crypto.randomUUID === 'function'
                    ? crypto.randomUUID()
                    : 'personal-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
                  modules.find((m) => m.id === mod)?.name || 'Kişisel',
                  title,
                  mod ? path(mod) : '',
                ))) write('');
              }}
            >
              <input
                aria-label="Yeni görev"
                placeholder="Yeni görev yaz…"
                value={text}
                maxLength={400}
                onChange={(e) => write(e.target.value)}
              />
              <select
                aria-label="Görev modülü"
                value={mod}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="">Kişisel</option>
                {modules.map((m) => (
                  <option value={m.id} key={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <button type="submit" disabled={!text.trim()} className="cm-gold disabled:opacity-50" aria-label="Görev ekle">
                <Plus size={18} /> Ekle
              </button>
            </form>
            {readyApps.length > 0 && (
              <form className="cm-ready-form mt-3 grid min-w-0 gap-2"
                aria-label="Hazır görev ekleme" onSubmit={(e) => {
                  e.preventDefault();
                  if (selectedReady && addTask(selectedReady)) setPicked({day, id: ''});
                }}>
                <label className="col-span-2 grid min-w-0 gap-1">
                  <span className="text-sm font-semibold">Hazır görevler · Uygulama</span>
                  <select className="w-full min-w-0" aria-label="Hazır görev uygulaması"
                    value={selectedApp} onChange={(e) => {
                      setReadyApp(e.target.value);
                      setPicked({day, id: ''});
                    }}>
                    <option value="">Tüm uygulamalar</option>
                    {readyApps.map((module) => <option key={module.id} value={module.id}>{module.name}</option>)}
                  </select>
                </label>
                <select className="w-full min-w-0" aria-label="Hazır görev seç" disabled={!ready.length}
                  value={selectedReady?.id ?? ''}
                  onChange={(e) => setPicked({day, id: e.target.value})}>
                  <option value="">{ready.length ? 'Hazır görev seç…' : 'Bu uygulamanın görevleri çetelede'}</option>
                  {ready.map((task) => <option key={task.id} value={task.id}>{task.label} · {task.title}</option>)}
                </select>
                <button type="submit" className="cm-soft disabled:opacity-50"
                  aria-label="Seçilen hazır görevi ekle" disabled={!selectedReady}>
                  <Plus size={16} /> Ekle
                </button>
              </form>
            )}
            <p role="status">{added.day === day && added.title ? 'Çeteleye eklendi: ' + added.title : ''}</p>
            {addError.day === day && addError.message && <p role="alert">{addError.message}</p>}
            {!items.length && (
              <button className="cm-soft" onClick={() => save(defaults())}>
                Günlük önerilerle başla
              </button>
            )}
            {filter && items.length > 0 && items.every(t=>t.done) && (
              <p>Çeteledeki tüm görevler tamamlandı.</p>
            )}
            {items
              .filter((t) => !filter || !t.done)
              .map((t) => {
                const Icon = icons[t.id as keyof typeof icons] || PenLine;
                const link = (
                  <>
                    {t.title} {t.url && <ArrowUpRight size={15} />}
                  </>
                );
                return (
                  <article key={t.id} className={t.done ? 'finished' : ''}>
                    <button
                      className="cm-check"
                      role="checkbox"
                      aria-checked={t.done}
                      aria-label={t.title}
                      onClick={() => change(t, { done: !t.done })}
                    >
                      {t.done && <Check size={17} />}
                    </button>
                    <div className="cm-body">
                      <div className="cm-tag">
                        <Icon size={15} />
                        {t.label}
                      </div>
                      {/^https?:/i.test(t.url) ? (
                        <a href={t.url} target="_blank" rel="noreferrer">
                          {link}
                        </a>
                      ) : t.url ? (
                        <Link to={t.url}>{link}</Link>
                      ) : (
                        <span>{link}</span>
                      )}
                    </div>
                    <div className="cm-tools">
                      {t.id in icons && !t.done && t.id !== 'memory' && t.id !== 'poem' && (
                        <button
                          title="Öneriyi değiştir"
                          onClick={() => swap(t)}
                        >
                          <RefreshCw size={15} />
                        </button>
                      )}
                      {t.id !== 'poem' && <button
                        title="Görevi düzenle"
                        onClick={() => {
                          const title = prompt('Görev metni', t.title);
                          if (title?.trim()) change(t, { title: title.trim() });
                        }}
                      >
                        <PenLine size={15} />
                      </button>}
                      <button
                        title="Çeteleden çıkar"
                        onClick={() => {
                          if (confirm('Bu madde çeteleden çıkarılsın mı?'))
                          {
                            const current = read();
                            if ((t.id.startsWith('rt-') || dailyRoutineIds.includes(t.id)) && current[day]) {
                              current[day] = { ...current[day], excluded: [...(current[day].excluded ?? []), t.id] };
                              try { localStorage.setItem(key, JSON.stringify(current)); } catch { warn('Görev kaydedilemedi.'); return; }
                            }
                            save(items.filter((x) => x !== t));
                          }
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </article>
                );
              })}
            <div className="cm-foot">
              <a href={path(shelf)} target="_blank" rel="noreferrer">
                Dijital Kütüphanem ↗
              </a>
              <a href={path('sohbet-arsivi')} target="_blank" rel="noreferrer">
                Sohbet Arşivi ↗
              </a>
            </div>
          </section>
        </div>
        <aside>
          <section className="cm-box">
            <h2>
              <ChartNoAxesColumn /> Toplam ilerleme
            </h2>
            {periods.map(([label, dates]) => {
              const a = stats(dates.flatMap(forDay));
              return (
                <div className="cm-stat" key={label}>
                  {label === 'Seçili ay' && <small>Görev tamamlanan gün: {days.filter((d) => d.startsWith(day.slice(0, 7)) && forDay(d).some((t) => t.done)).length}</small>}
                  <div className="cm-line">
                    {label}
                    <span>
                      {a.d} / {a.n}　<b>%{a.p}</b>
                    </span>
                  </div>
                  <progress max={100} value={a.p} />
                </div>
              );
            })}
            <p>
              Her madde bir puan. Yüzde, işaretlenen madde sayısının toplam
              madde sayısına oranıdır.
            </p>
            <div className="cm-actions">
              <button type="button" className="cm-soft" onClick={download}>
                <Download size={16} /> Yedek indir
              </button>
              <label className="cm-soft cm-file-action cursor-pointer focus-within:outline focus-within:outline-2">
                <Upload size={16} /> Yedeği geri yükle
                <input type="file" accept=".json,application/json" className="sr-only"
                  aria-label="Yedeği geri yükle" onChange={(e) => {
                    const file = e.currentTarget.files?.[0];
                    e.currentTarget.value = '';
                    if (file) void restore(file);
                  }} />
              </label>
            </div>
            <p className="mt-2">Günlük çetele, farz, nafile ve kaza namazı işaretleri ile buraya aktarılmış Tekâmül özetleri dahildir. Geri yükleme kayıtları birleştirir; Tekâmül uygulamasındaki sayaçları değiştirmez. Kitap dosyaları dahil değildir.</p>
            {restoreStatus && <p role="status">{restoreStatus}</p>}
          </section>
          <section className="cm-box">
            <h2>
              <CalendarDays /> Tarihli kayıtlar
            </h2>
            {events.length ? (
              events.map(addRow)
            ) : (
              <p>Çeteleye eklenecek başka kayıt yok.</p>
            )}
          </section>
        </aside>
      </fieldset>
    </div>
  );
}
