import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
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
import { COMMAND_KEY as key, COMMAND_FORMAT, MAX_COMMAND_BYTES, parseCommandBackup, mergeCommandBackup,
  persistCommandBackup, readCommandLog as read, type Task } from '../core/services/commandBackup';
import { commandGames as games, commandMemory, commandMemoryTitle, commandPoem, commandPoemTitle, commandTaskLink } from '../core/services/commandLinks';
import { readTek, TEK_EVENT } from '../core/services/tekamul';
import { commandPoemTask, istanbulDay, useCommandDailyPoem } from '../core/services/commandDailyPoem';
import { useLibraryCloud } from '../core/services/libraryCloud';
import { stats } from '../core/services/tally';
import { hasReadyCommandApp, readyCommandTasks } from '../core/services/commandReadyTasks';
import { talks } from './talks';
import { TekamulPanel } from './TekamulPanel';
import { KulliyatProgressPanel } from './KulliyatProgressPanel';
import { useTek } from '../core/services/tekamulLink';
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
const weeklyPlanKey = 'evren.localWeeklyPlan.v1';
const weekdayNames = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

function splitPlan(value: string) {
  const lines = value.replace(/\r/g, '').trim().split('\n');
  return { days: lines.slice(0, 7).map(line => line.trim()), notes: lines.slice(7).join('\n').trim() };
}

function LocalWeeklyPlan({ selected }: { selected: number }) {
  const [value, setValue] = useState(() => {
    try { return localStorage.getItem(weeklyPlanKey) ?? ''; }
    catch { return ''; }
  });
  const [draft, edit] = useState<string | null>(null);
  const [problem, report] = useState('');
  const { days, notes } = splitPlan(value);

  function savePlan(text: string) {
    const plan = splitPlan(text);
    if (text && (plan.days.length !== 7 || plan.days.some(line => !line))) {
      report('Pazartesiden pazara yedi satır gir. Boş günler için çizgi kullan.');
      return;
    }
    try {
      if (text) localStorage.setItem(weeklyPlanKey, text);
      else localStorage.removeItem(weeklyPlanKey);
      setValue(text);
      edit(null);
      report('');
    } catch {
      report('İşlem yapılamadı. Tarayıcının yerel depolama iznini kontrol et.');
    }
  }

  return (
    <section className="cm-box" aria-labelledby="weekly-plan-heading">
      <div className="cm-line flex-wrap">
        <h2 id="weekly-plan-heading"><CalendarDays /> Ailemle Birlikte Yetişiyorum</h2>
        {draft === null && (
          <button type="button" className="cm-soft" onClick={() => edit(value)}>
            {value ? 'Planı düzenle' : 'Haftalık plan ekle'}
          </button>
        )}
      </div>
      {draft !== null ? (
        <div className="mt-3">
          <label htmlFor="weekly-plan">Pazartesiden pazara her gün için bir satır yaz. Sonraki satırlar haftalık notlara eklenir.</label>
          <textarea id="weekly-plan" rows={11} autoComplete="off" spellCheck={false}
            value={draft} onChange={e => { edit(e.target.value); report(''); }} />
          <p className="mb-3 text-sm">Yalnızca bu tarayıcıda saklanır. Yedeğe dahil edilmez. Site verilerini temizlersen plan silinir.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="cm-gold" disabled={!draft.trim()} onClick={() => savePlan(draft.trim())}>Kaydet</button>
            <button type="button" className="cm-soft" onClick={() => { edit(null); report(''); }}>Vazgeç</button>
            {value && <button type="button" className="cm-soft" onClick={() => {
              if (confirm('Haftalık plan bu tarayıcıdan silinsin mi?')) savePlan('');
            }}>Planı sil</button>}
          </div>
          {problem && <p role="alert">{problem}</p>}
        </div>
      ) : value && (
        <div className="mt-3 break-words">
          <p className="rounded-xl bg-[var(--tint)] p-3">
            <strong className="mr-2 text-[var(--mint)]">{weekdayNames[selected]}</strong>{days[selected]}
          </p>
          <details className="mt-3">
            <summary className="cursor-pointer font-semibold">Haftalık program ve notlar</summary>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
              {days.map((line, i) => (
                <div key={weekdayNames[i]} className="contents">
                  <dt className="font-semibold">{weekdayNames[i]}</dt>
                  <dd className="min-w-0">{line}</dd>
                </div>
              ))}
            </dl>
            {notes && <p className="mt-3 whitespace-pre-wrap border-t border-[var(--line)] pt-3">{notes}</p>}
          </details>
        </div>
      )}
    </section>
  );
}

const labels = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
export default function CommandPage() {
  const store = useAppStore();
  const cloud = useLibraryCloud();
  const active = cloud.books.filter(
    (b) => b.status === 'reading' && b.currentPage < b.totalPages,
  );
  const { books, moduleSettings, moduleRecords, preferences, initialized } =
    store;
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
    const tasks = [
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
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('storage', refresh);
    };
  }, [today]);
  useEffect(() => {
    if (initialized && day === today && !log[day]) save(defaults());
  }, [initialized, today, day]);
  const tek = useTek();
  const forDay = (date:string):{done:boolean}[] => [...(log[date]?.items || []), ...counted(tek[date])];
  const total = stats(forDay(day)),
    monday = shift(day, -((date(day).getDay() + 6) % 7));
  const week = labels.map((_, i) => shift(monday, i));
  const days = Array.from(new Set([...Object.keys(log),...Object.keys(tek)]));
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
  const ready = readyCommandTasks([...suggestions, ...extras], items, enabled, selectedApp);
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
      new Blob([JSON.stringify({ format: COMMAND_FORMAT, log: read(), tek: readTek() }, null, 2)], { type: 'application/json' }),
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
      const incoming = parseCommandBackup(await file.text());
      const before = { log: read(), tek: readTek() };
      const merged = mergeCommandBackup(before, incoming);
      persistCommandBackup(merged);
      setLog(merged.log);
      window.dispatchEvent(new Event(TEK_EVENT));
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
      <LocalWeeklyPlan selected={week.indexOf(day)} />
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
        <p className="mt-2" role="status">
          {cloud.message}
        </p>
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
                {b.currentPage} / {b.totalPages} sayfa ·{' '}
                <b>%{Math.round((100 * b.currentPage) / b.totalPages)}</b>
              </span>
            </div>
            <progress value={b.currentPage} max={b.totalPages} />
          </div>
        ))}
      </section>
      <KulliyatProgressPanel today={today} />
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
                            save(items.filter((x) => x !== t));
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
            <p className="mt-2">Günlük çetele ve buraya aktarılmış Tekâmül özetleri dahildir. Geri yükleme kayıtları birleştirir; Tekâmül uygulamasındaki sayaçları değiştirmez. Kitap dosyaları dahil değildir.</p>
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
