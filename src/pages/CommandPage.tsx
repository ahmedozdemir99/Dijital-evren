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
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { applications } from './IntegrationsPage';
import { independentApplicationHref as path } from '../integrations/shared/liveApplications';
import { useLibraryCloud, recordPages } from '../core/services/libraryCloud';
import {
  localDateIso as iso,
  buildCalendarEvents,
  getRecordRoute,
} from '../core/services/integrationService';
import { key } from './CommandShortcut';
import { stats, lastPage, activeTasks } from '../core/services/tally';
import { talks } from './talks';
import './command.css';

type Task = {
  id: string;
  title: string;
  label: string;
  url: string;
  done: boolean;
  book?: string;
  pages?: number;
  startPage?: number;
};
type Log = Record<string, { items: Task[]; note: string; excluded?: string[] }>;
function read(): Log {
  const log: Log = JSON.parse(localStorage.getItem(key) || '{}');
  for (const entry of Object.values(log))
    entry.items = activeTasks(entry.items);
  return log;
}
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
const suras = [
  [1, 'Fâtiha'],
  [112, 'İhlâs'],
  [113, 'Felak'],
  [114, 'Nâs'],
  [105, 'Fîl'],
  [106, 'Kureyş'],
  [107, 'Mâûn'],
  [108, 'Kevser'],
  [109, 'Kâfirûn'],
  [110, 'Nasr'],
  [111, 'Tebbet'],
];
const games = ['Sudoku', 'Kendoku', 'Apartman', 'Resfebe'];
const poems = [
  'Yunus Emre · Bana Seni Gerek Seni',
  'Orhan Veli · İstanbul’u Dinliyorum',
  'Karacaoğlan · İncecikten Bir Kar Yağar',
  'Mehmet Âkif · Bülbül',
  'Ahmet Hâşim · Merdiven',
  'Nedim · Bu Şehr-i İstanbul',
  'Orhan Veli · Anlatamıyorum',
];
const icons = { talk: Headphones, poem: Feather, game: Puzzle, memory: Moon };
const labels = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
export default function CommandPage() {
  const store = useAppStore();
  const {
    books,
    moduleSettings,
    moduleRecords,
    preferences,
    updateBook,
    initialized,
  } = store;
  const [today, clock] = useState(() => iso()),
    [day, setDay] = useState(() => iso()),
    [log, setLog] = useState(read);
  const [text, write] = useState(''),
    [mod, choose] = useState(''),
    [filter, show] = useState(false),
    [busy, lock] = useState(false),
    [error, warn] = useState('');
  const enabled = (id: string) =>
    !moduleSettings.some((s) => s.moduleId === id && !s.enabled);
  const modules = applications
    .map((m) => ({ id: m.appId, name: m.name }))
    .filter((m) => enabled(m.id));
  const cloud = useLibraryCloud();
  const active = cloud.books.filter(
    (b) => b.status === 'reading' && b.currentPage < b.totalPages,
  );
  function findBook(t: Task) {
    return (
      cloud.books.find((b) => b.id === t.book) ??
      books.find((b) => b.id === t.book)
    );
  }
  const records = moduleRecords.filter(
    (r) => !r.isArchived && r.privacyDomain === 'genel' && enabled(r.moduleId),
  );
  const num = Math.floor(Date.parse(day) / 86400000) + 1000000;
  function defaults(offset = 0) {
    const pick = <T,>(list: T[]) =>
      list[(((num + offset) % list.length) + list.length) % list.length];
    const [title, url] = pick(talks),
      [id, name] = pick(suras);
    const pool = records
      .filter((r) => r.entityType === 'poem' && !r.isDemo)
      .sort((a, b) => a.id.localeCompare(b.id));
    const poem = pool.length ? pick(pool) : undefined;
    const tasks = [
      make('talk', 'Günün sohbeti', title, url),
      make(
        'memory',
        'Günün ezberi',
        name + ' suresini oku ve ezberden tekrarla',
        path('namaz-yolculugum') + '#sure-' + id,
      ),
      make(
        'game',
        'Günün oyunu',
        pick(games) + ' · Bir tur oyna',
        path('zeka-pro-ligi'),
      ),
    ];
    if (enabled('siir-deryasi'))
      tasks.splice(
        1,
        0,
        poem
          ? make(
              'poem',
              'Günün şiiri',
              poem.title + (poem.subtitle ? ' · ' + poem.subtitle : ''),
              getRecordRoute('siir-deryasi', poem.id),
            )
          : make('poem', 'Günün şiiri', pick(poems), path('siir-deryasi')),
      );
    return tasks;
  }
  const reading: Task[] = active.map((b) => ({
    ...make('book-' + b.id, 'Günün okuması', b.title),
    book: b.id,
    startPage: b.currentPage,
  }));
  const entry = log[day] || { items: [], note: '' };
  const { items, note } = entry;
  function save(list: Task[], memo = note) {
    const excluded = [
      ...(log[day]?.excluded || []),
      ...items
        .filter((t) => t.book && !list.some((x) => x.id === t.id))
        .map((t) => t.id),
    ];
    const all = { ...read(), [day]: { items: list, note: memo, excluded } };
    try {
      localStorage.setItem(key, JSON.stringify(all));
      setLog(all);
      warn('');
    } catch {
      warn('Kayıt için tarayıcıda yeterli alan yok.');
    }
  }
  useEffect(() => {
    const refresh = () => setLog(read());
    const timer = setInterval(() => {
      const now = iso();
      if (today !== now) {
        clock(now);
        setDay((d) => (d === today ? now : d));
      }
    }, 15000);
    window.addEventListener('storage', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('storage', refresh);
    };
  }, [today]);
  useEffect(() => {
    if (!initialized || day !== today || busy) return;
    if (!log[day]) {
      save([...defaults(), ...reading]);
      return;
    }
    if (cloud.status !== 'ready') return;
    const next = items.flatMap((t): Task[] => {
      if (!t.book) return [t];
      if (!t.book.startsWith('cloud:')) {
        const local = books.find((b) => b.id === t.book);
        const match =
          local &&
          active.find(
            (b) =>
              b.title.trim() === local.title.trim() &&
              b.totalPages === local.totalPages,
          );
        if (!match) return [t];
        if (items.some((other) => other.book === match.id))
          return t.done ? [t] : [];
        return [
          {
            ...t,
            id: 'book-' + match.id,
            book: match.id,
            title: match.title,
            url: '',
            startPage: match.currentPage - (t.pages || 0),
          },
        ];
      }
      const b = cloud.books.find((b) => b.id === t.book);
      if (!b) return t.done ? [t] : [];
      const pages = Math.max(0, b.currentPage - (t.startPage ?? b.currentPage));
      if (pages > (t.pages || 0)) return [{ ...t, pages, done: true }];
      if (b.status === 'completed' && !t.done) return [];
      return [t];
    });
    for (const t of reading) {
      if (!entry.excluded?.includes(t.id) && !next.some((x) => x.id === t.id))
        next.push(t);
    }
    if (next.length !== items.length || next.some((t, i) => t !== items[i]))
      save(next);
  }, [initialized, today, day, cloud.books, busy, books]);
  const total = stats(items),
    monday = shift(day, -((date(day).getDay() + 6) % 7));
  const week = labels.map((_, i) => shift(monday, i));
  const days = Object.keys(log);
  const periods = [
    ['Seçili hafta', week],
    ['Seçili ay', days.filter((s) => s.startsWith(day.slice(0, 7)))],
    ['Tüm zamanlar', days],
  ] as const;
  const present = (t: Task) => items.some((x) => x.id === t.id);
  const suggestions = defaults()
    .concat(reading)
    .filter((t) => !present(t));
  const events = buildCalendarEvents({
    books: books.filter((b) => !b.isDemo),
    moduleRecords: moduleRecords.filter((r) => !r.isDemo),
    moduleSettings,
    preferences,
    centerColors: {},
  })
    .filter(
      (e) =>
        e.date === day &&
        !items.some((t) => t.id === e.id || 'cal-book-' + t.book === e.id),
    )
    .map((e) => make(e.id, e.moduleName, e.title, e.route));
  const extras = [
    make(
      'quote',
      'Günün alıntısı',
      'Okuduğun kitaptan bir cümle seç',
      path('alinti-defterim'),
    ),
  ].filter((t) => !present(t));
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
    warn('Başka şiir seçmek için Şiir Deryası’na yeni bir şiir ekle.');
  }
  async function advance(t: Task, form: HTMLFormElement) {
    const b = findBook(t);
    if (day !== iso()) {
      warn('Bugünün çetelesini aç.');
      return;
    }
    if (!b || busy) return;
    const data = new FormData(form),
      amount = Number(data.get('pages'));
    const last = lastPage(
      b.currentPage,
      b.totalPages,
      amount,
      data.get('mode') === 'add',
    );
    if (last === null) {
      warn(
        'Son sayfa ' +
          (b.currentPage + 1) +
          ' ile ' +
          b.totalPages +
          ' arasında olmalı.',
      );
      return;
    }
    lock(true);
    try {
      if ('remoteId' in b) await recordPages(b, last, day);
      else await updateBook(b.id, { currentPage: last });
      change(t, { pages: (t.pages || 0) + last - b.currentPage, done: true });
      form.reset();
    } catch {
      warn(
        'Sayfa kaydedilemedi. Bağlantıyı ve kitabın güncel sayfasını kontrol et.',
      );
    } finally {
      lock(false);
    }
  }
  function download() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(log, null, 2)], { type: 'application/json' }),
    );
    a.download = 'cetele-' + today + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function addRow(t: Task) {
    return (
      <button
        key={t.id}
        className="cm-add"
        onClick={() => {
          save([...items, t]);
          show(false);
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
        <div className="cm-line">
          <button
            aria-label="Önceki hafta"
            onClick={() => setDay(shift(day, -7))}
          >
            <ChevronLeft />
          </button>
          <input
            aria-label="Tarih seç"
            type="date"
            value={day}
            onChange={(e) => {
              if (e.target.value) setDay(e.target.value);
            }}
          />
          <button className="cm-soft" onClick={() => setDay(today)}>
            Bugün
          </button>
          <button
            aria-label="Sonraki hafta"
            onClick={() => setDay(shift(day, 7))}
          >
            <ChevronRight />
          </button>
        </div>
        <div className="cm-days">
          {week.map((s, i) => {
            let a = stats(log[s]?.items || []);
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
            <button
              className="cm-soft"
              disabled={busy}
              onClick={cloud.disconnect}
            >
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
        {cloud.status === 'out' && (
          <p className="mt-2">
            Buluttaki kitap adları ve günlük ilerlemen bu tarayıcıdaki çeteleye
            kaydedilir.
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
                {b.currentPage} / {b.totalPages} sayfa ·{' '}
                <b>%{Math.round((100 * b.currentPage) / b.totalPages)}</b>
              </span>
            </div>
            <progress value={b.currentPage} max={b.totalPages} />
          </div>
        ))}
        {active.length > 0 && (
          <p className="mt-3">
            Bugünkü çeteleye okuduğun sayfa sayısını gir. Kaydettiğinde Dijital
            Kütüphanem’deki bulut kaydı da güncellenir.
          </p>
        )}
      </section>
      <fieldset disabled={busy} className="cm-cols">
        <div>
          <section className="cm-box">
            <div className="cm-line">
              <h2>
                <ListChecks /> Günlük çetele
              </h2>
              <button className="cm-soft" onClick={() => show(!filter)}>
                {filter ? 'Tümü' : 'Kalanlar'} (
                {filter ? total.n : total.n - total.d})
              </button>
            </div>
            <form
              className="cm-form"
              onSubmit={(e) => {
                e.preventDefault();
                if (text.trim()) {
                  save([
                    ...items,
                    make(
                      crypto.randomUUID(),
                      modules.find((m) => m.id === mod)?.name || 'Kişisel',
                      text.trim(),
                      mod ? path(mod) : '',
                    ),
                  ]);
                  write('');
                  show(false);
                }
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
              <button className="cm-gold" aria-label="Görev ekle">
                <Plus size={18} /> Ekle
              </button>
            </form>
            {!items.length && (
              <button
                className="cm-soft"
                onClick={() => save([...defaults(), ...reading])}
              >
                Günlük önerilerle başla
              </button>
            )}
            {filter && total.n > 0 && total.n === total.d && (
              <p>Günün tüm görevleri tamamlandı.</p>
            )}
            {items
              .filter((t) => !filter || !t.done)
              .map((t) => {
                const Icon =
                  icons[t.id as keyof typeof icons] ||
                  (t.book ? BookOpen : PenLine);
                const b = findBook(t);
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
                        {t.book && !t.book.startsWith('cloud:')
                          ? ' · Yerel'
                          : ''}
                      </div>
                      {t.url.startsWith('https:') ? (
                        <a href={t.url} target="_blank" rel="noreferrer">
                          {link}
                        </a>
                      ) : t.url ? (
                        <Link to={t.url}>{link}</Link>
                      ) : (
                        <span>{link}</span>
                      )}
                      {t.pages ? <p>Bu gün okunan · {t.pages} sayfa</p> : null}
                      {b && (
                        <div className="cm-book">
                          <p>
                            {b.author} · {b.currentPage} / {b.totalPages} sayfa
                            · %
                            {b.totalPages
                              ? Math.round((100 * b.currentPage) / b.totalPages)
                              : 0}
                          </p>
                          <progress
                            value={b.currentPage}
                            max={b.totalPages || 1}
                          />
                          {day === today && b.currentPage < b.totalPages && (
                            <form
                              className="cm-form"
                              onSubmit={(e) => {
                                e.preventDefault();
                                advance(t, e.currentTarget);
                              }}
                            >
                              <select aria-label="Sayfa giriş türü" name="mode">
                                <option value="add">Okuduğum sayfa</option>
                                <option value="last">Son sayfam</option>
                              </select>
                              <input
                                type="number"
                                name="pages"
                                min="1"
                                max={b.totalPages}
                                required
                                placeholder="Sayı"
                                aria-label={b.title + ' sayfa sayısı'}
                              />
                              <button className="cm-soft">
                                {busy ? 'Kaydediliyor…' : 'Kaydet'}
                              </button>
                            </form>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="cm-tools">
                      {t.id in icons && !t.done && (
                        <button
                          title="Öneriyi değiştir"
                          onClick={() => swap(t)}
                        >
                          <RefreshCw size={15} />
                        </button>
                      )}
                      <button
                        title="Görevi düzenle"
                        onClick={() => {
                          const title = prompt('Görev metni', t.title);
                          if (title?.trim()) change(t, { title: title.trim() });
                        }}
                      >
                        <PenLine size={15} />
                      </button>
                      <button
                        title="Çeteleden çıkar"
                        onClick={() => {
                          if (
                            confirm(
                              'Bu madde çeteleden çıkarılsın mı? Kütüphane kayıtları korunur.',
                            )
                          )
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
              const a = stats(dates.flatMap((s) => log[s]?.items || []));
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
            <p className="mt-3">
              <button onClick={download}>
                <Download size={14} /> Tüm günleri indir
              </button>
            </p>
          </section>
          {!!suggestions.length && (
            <section className="cm-box">
              <h2>
                <BookOpen /> Günün önerileri
              </h2>
              {suggestions.map(addRow)}
            </section>
          )}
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
          {extras.length > 0 && (
            <section className="cm-box">
              <h2>
                <Plus /> Planı genişlet
              </h2>
              {extras.map(addRow)}
            </section>
          )}
        </aside>
      </fieldset>
    </div>
  );
}
