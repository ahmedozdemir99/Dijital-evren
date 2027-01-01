import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { ArrowLeft, PlayCircle, X } from 'lucide-react';
import { TABS } from './videoData';

const card = 'rounded-xl border border-current/10 bg-white p-3 dark:bg-[#1C2633]';

const LAST_KEY = 'evren.siyer.son.v1';
const LESSONS = TABS[0].sections.flatMap(section => section.videos);

function readLast() {
  try { return localStorage.getItem(LAST_KEY); } catch { return null; }
}

/** Full-screen in-app player; the phone's back button closes it. */
function Player({ id, title, start, onClose }: { id: string; title: string; start?: number; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (window.history.state?.video !== true) window.history.pushState({ ...window.history.state, video: true }, '');
    let entered = false;
    const screenOrientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    box.current?.requestFullscreen?.()
      .then(() => { entered = true; return screenOrientation.lock?.('landscape'); })
      .catch(() => { /* desteklenmiyorsa oynatıcı sayfayı kaplar */ });
    // Leaving full screen (the phone's back button) closes the player.
    const changed = () => { if (entered && !document.fullscreenElement) { entered = false; window.history.back(); } };
    document.addEventListener('fullscreenchange', changed);
    const back = () => close.current();
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') window.history.back(); };
    window.addEventListener('popstate', back);
    window.addEventListener('keydown', key);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('fullscreenchange', changed);
      entered = false;
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
      window.removeEventListener('popstate', back);
      window.removeEventListener('keydown', key);
      document.body.style.overflow = overflow;
    };
  }, []);
  return createPortal(<div ref={box} role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[100] flex flex-col bg-black text-white">
    <div className="flex items-center gap-2 p-2">
      <p className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</p>
      <button type="button" onClick={() => window.history.back()} aria-label="Kapat" className="grid size-11 place-items-center rounded-lg border border-white/30"><X size={20} /></button>
    </div>
    <div className="flex min-h-0 flex-1 items-center bg-black">
      <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0${start ? `&start=${start}` : ''}`} title={title}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
    </div>
  </div>, document.body);
}

/** Shows the preview picture; the player opens only when it is tapped. */
type Video = { id: string; title: string; start?: number };

function Preview({ id, title, onPlay }: { id: string; title: string; onPlay: () => void }) {
  return <figure className="min-w-0 overflow-hidden rounded-xl border border-current/10 bg-black/[0.025] dark:bg-white/[0.035]">
    <button type="button" onClick={onPlay} aria-label={'Oynat: ' + title} className="relative block aspect-video w-full overflow-hidden bg-black/40">
      <img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
      <PlayCircle size={38} className="absolute inset-0 m-auto rounded-full bg-black/55 text-white" />
    </button>
    <figcaption className="min-h-12 p-2"><span className="line-clamp-2 text-xs font-semibold leading-4 sm:text-sm">{title}</span></figcaption>
  </figure>;
}

export function PropheticPathPage() {
  const [tab, setTab] = useState(TABS[0].name);
  const [last, setLast] = useState(readLast);
  // The player lives here so it stays open when the cards behind it change.
  const [playing, setPlaying] = useState<Video | null>(null);
  const lastIndex = LESSONS.findIndex(([id]) => id === last);
  const watch = (id: string) => {
    setLast(id);
    try { localStorage.setItem(LAST_KEY, id); } catch { /* yalnız bu açılışta hatırlanır */ }
  };
  return <div className="mx-auto max-w-3xl space-y-4">
    <Link to="/" className="inline-flex min-h-9 items-center gap-2 text-sm font-medium opacity-70"><ArrowLeft size={16} /> Ana sayfa</Link>
    <header className="rounded-2xl bg-gradient-to-br from-[#172B3B] to-[#314C55] p-5 text-white">
      <h1 className="font-serif text-2xl font-semibold">Peygamberimizi (s.a.v.) Tanı ve Sünnetiyle Yaşa</h1>
    </header>
    <nav aria-label="Bölümler" className="grid grid-cols-3 gap-2">
      {TABS.map(item => <button key={item.name} type="button" aria-pressed={tab === item.name} onClick={() => setTab(item.name)}
        className={`flex min-h-11 min-w-0 items-center justify-center rounded-xl border border-current/15 px-2 py-2 text-center text-xs font-semibold leading-tight aria-pressed:bg-[#94713B] aria-pressed:text-white sm:text-sm`}>{item.name}</button>)}
    </nav>
    {tab === TABS[0].name && lastIndex >= 0 && <section className={card}>
      <h2 className="mb-2 font-serif text-lg font-semibold">Kaldığın yer</h2>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <Preview key={'son-' + last} id={LESSONS[lastIndex][0]} title={LESSONS[lastIndex][1]} onPlay={() => setPlaying({ id: LESSONS[lastIndex][0], title: LESSONS[lastIndex][1] })} />
        {LESSONS[lastIndex + 1] && <Preview key={'sonraki-' + LESSONS[lastIndex + 1][0]} id={LESSONS[lastIndex + 1][0]} title={'Sıradaki: ' + LESSONS[lastIndex + 1][1]} onPlay={() => { setPlaying({ id: LESSONS[lastIndex + 1][0], title: LESSONS[lastIndex + 1][1] }); watch(LESSONS[lastIndex + 1][0]); }} />}
      </div>
    </section>}
    {TABS.find(item => item.name === tab)!.sections.map(section => <section key={section.title} className={card + ' p-3 sm:p-4'}>
      <h2 className="mb-3 font-serif text-lg font-semibold">{section.title}</h2>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4">{section.videos.map(([id, title, start]) => <Preview key={`${id}-${start ?? 0}-${title}`} id={id} title={title} onPlay={() => { setPlaying({ id, title, start }); if (tab === TABS[0].name) watch(id); }} />)}</div>
    </section>)}
    {playing && <Player {...playing} onClose={() => setPlaying(null)} />}
  </div>;
}
