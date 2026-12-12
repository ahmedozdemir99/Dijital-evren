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
  NotebookPen,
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
import { readLibraryFile } from '../core/services/readingImport';
import {
  localDateIso as iso,
  buildCalendarEvents,
  getRecordRoute,
} from '../core/services/integrationService';
import { key } from './CommandShortcut';
import { stats, lastPage } from '../core/services/tally';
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
};
type Log = Record<string, { items: Task[]; note: string; excluded?: string[] }>;
const read = (): Log => JSON.parse(localStorage.getItem(key) || '{}');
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
  const active = books.filter(
    (b) => enabled(shelf) && !b.isArchived && b.status === 'okunuyor',
  );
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
  const reading = active
    .filter((b) => !b.isDemo)
    .map((b) => ({
      ...make(
        'book-' + b.id,
        'Günün okuması',
        b.title + (b.isDemo ? ' · Demo' : ''),
        getRecordRoute(shelf, b.id),
      ),
      book: b.id,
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
    if (!initialized || day !== today) return;
    if (!log[day]) save([...defaults(), ...reading]);
    else {
      const more = reading.filter(
        (t) =>
          !entry.excluded?.includes(t.id) && !items.some((x) => x.id === t.id),
      );
      if (more.length) save([...items, ...more]);
    }
  }, [initialized, today, day, books]);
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
      'word',
      'Günün kelimesi',
      'Yeni bir kelimeyi örnek cümlesiyle kaydet',
      path('alinti-defterim'),
    ),
    make(
      'idea',
      'Günün düşüncesi',
      'Bugün fikrini değiştiren bir şeyi yaz',
      path('tekamul-yolunda'),
    ),
    make(
      'quote',
      'Günün alıntısı',
      'Okuduğun kitaptan bir cümle seç',
      path('alinti-defterim'),
    ),
    make(
      'cards',
      'Günün tekrarı',
      'Beş konu kartını gözden geçir',
      path('konu-kartlari'),
    ),
    make(
      'dream',
      'Günün hayali',
      'Bir fikrini çiz veya anlat',
      path('hayal-defteri'),
    ),
    make(
      'lesson',
      'Günün dersi',
      'Bir konuyu seçip tekrar et',
      path('bilge-akademi'),
    ),
  ].filter((t) => !present(t));
  const [report, describe] = useState('');
  async function importBooks(file: File) {
    lock(true);
    try {
      const incoming = (await readLibraryFile(file)).books.filter(
        (b) => b.reading && b.total > b.page,
      );
      if (!incoming.length) {
        describe(
          'Yedekte sayfa bilgisi olan ve okunmakta olan kitap bulunamadı.',
        );
        return;
      }
      if (
        !confirm(
          incoming.length +
            ' kitap yerel kütüphaneyle birleştirilsin mi? Mevcut sayfalar geriye alınmaz.',
        )
      )
        return;
      for (const b of incoming) {
        const existing = useAppStore
          .getState()
          .books.find(
            (x) =>
              !x.isDemo &&
              !x.isArchived &&
              x.title.trim() === b.title.trim() &&
              x.totalPages === b.total,
          );
        if (existing) {
          if (existing.status !== 'okundu')
            await updateBook(existing.id, {
              currentPage: Math.max(b.page, existing.currentPage),
              status: 'okunuyor',
            });
        } else
          await store.addBook({
            title: b.title,
            author: '',
            category: 'Dijital Kütüphanem',
            currentPage: b.page,
            totalPages: b.total,
            status: 'okunuyor',
          });
      }
      describe(
        'Aktarım tamamlandı. Günün okuması bugünkü çetelede yer alıyor.',
      );
    } catch {
      describe(
        'Aktarım tamamlanamadı. Dijital Kütüphanem JSON veya ZIP yedeğini kontrol et.',
      );
    } finally {
      lock(false);
    }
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
    warn('Başka şiir seçmek için Şiir Deryası’na yeni bir şiir ekle.');
  }
  async function advance(t: Task, form: HTMLFormElement) {
    const b = books.find((b) => b.id === t.book);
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
      await updateBook(b.id, { currentPage: last });
      change(t, { pages: (t.pages || 0) + last - b.currentPage, done: true });
      form.reset();
    } catch {
      warn('Sayfa kaydedilemedi. Kütüphaneyi kontrol et.');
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
                const b = books.find((b) => b.id === t.book);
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
                              <button className="cm-soft">Kaydet</button>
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
              <Link to="/modul/dijital-kutuphanem">Yerel kitaplık ↗</Link>
              <a href={path(shelf)} target="_blank" rel="noreferrer">
                Dijital Kütüphanem ↗
              </a>
              <a href={path('sohbet-arsivi')} target="_blank" rel="noreferrer">
                Sohbet Arşivi ↗
              </a>
            </div>
            <details className="mt-4">
              <summary className="cursor-pointer font-semibold">
                Kitap ekle veya yedekten aktar
              </summary>
              <p className="my-3">
                Yerel kitaplıkta “Okunuyor” olarak işaretlediğin kitaplar burada
                görünür. Sayfalar bu sitedeki kitaplığa kaydedilir. Ayrı açılan
                Dijital Kütüphanem ile otomatik eşitleme yoktur.
              </p>
              <Link
                className="cm-soft inline-block"
                to="/modul/dijital-kutuphanem"
              >
                Kitaplığa git
              </Link>
              <label className="block mt-3">
                Dijital Kütüphanem yedeği (JSON veya ZIP)
                <input
                  type="file"
                  className="block w-full mt-2"
                  accept=".zip,.json"
                  onChange={(e) => {
                    let f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) importBooks(f);
                  }}
                />
              </label>
              <p role="status">{report}</p>
            </details>
          </section>
          <section className="cm-box">
            <h2>
              <NotebookPen /> Günce
            </h2>
            <textarea
              aria-label="Günce"
              rows={4}
              placeholder="Bugün ne öğrendim? Yarın nereden devam edeceğim?"
              value={note}
              onChange={(e) => save(items, e.target.value)}
            />
            <p>
              Çetele ve günce bu tarayıcıda otomatik kaydedilir.{' '}
              <button onClick={download}>
                <Download size={14} /> Tüm günleri indir
              </button>
            </p>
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
          <section className="cm-box">
            <h2>
              <Plus /> Planı genişlet
            </h2>
            {extras.map(addRow)}
          </section>
        </aside>
      </fieldset>
    </div>
  );
}
