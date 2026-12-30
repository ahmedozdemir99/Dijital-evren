import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, PlayCircle } from 'lucide-react';
import { TABS } from './videoData';

const card = 'rounded-xl border border-current/10 bg-white p-3 dark:bg-[#1C2633]';

const LAST_KEY = 'evren.siyer.son.v1';
const LESSONS = TABS[0].sections.flatMap(section => section.videos);

function readLast() {
  try { return localStorage.getItem(LAST_KEY); } catch { return null; }
}

/** Shows the preview picture; the player loads only when it is tapped. */
function Preview({ id, title, start, onPlay }: { id: string; title: string; start?: number; onPlay?: () => void }) {
  const [playing, setPlaying] = useState(false);
  return <figure className="min-w-0 overflow-hidden rounded-xl border border-current/10 bg-black/[0.025] dark:bg-white/[0.035]">
    <div className="relative">
      {playing
        ? <iframe className="aspect-video w-full" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1${start ? `&start=${start}` : ''}`} title={title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        : <button type="button" onClick={() => { setPlaying(true); onPlay?.(); }} aria-label={'Oynat: ' + title} className="relative block aspect-video w-full overflow-hidden bg-black/40">
            <img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
            <PlayCircle size={38} className="absolute inset-0 m-auto rounded-full bg-black/55 text-white" />
          </button>}
    </div>
    <figcaption className="flex min-h-[4.5rem] flex-col justify-between gap-1 p-2">
      <span className="line-clamp-2 text-xs font-semibold leading-4 sm:text-sm">{title}</span>
      <a href={'https://www.youtube.com/watch?v=' + id + (start ? '&t=' + start + 's' : '')} target="_blank" rel="noreferrer" className="text-[11px] underline opacity-70">YouTube’da aç</a>
    </figcaption>
  </figure>;
}

export function PropheticPathPage() {
  const [tab, setTab] = useState(TABS[0].name);
  const [last, setLast] = useState(readLast);
  const lastIndex = LESSONS.findIndex(([id]) => id === last);
  const watch = (id: string) => {
    setLast(id);
    try { localStorage.setItem(LAST_KEY, id); } catch { /* yalnız bu açılışta hatırlanır */ }
  };
  return <div className="mx-auto max-w-3xl space-y-4">
    <Link to="/" className="inline-flex min-h-9 items-center gap-2 text-sm font-medium opacity-70"><ArrowLeft size={16} /> Ana sayfa</Link>
    <header className="rounded-2xl bg-gradient-to-br from-[#172B3B] to-[#314C55] p-5 text-white">
      <h1 className="font-serif text-2xl font-semibold">Peygamberimizi Tanı ve Sünnetiyle Yaşa</h1>
    </header>
    <nav aria-label="Bölümler" className="grid grid-cols-3 gap-2">
      {TABS.map(item => <button key={item.name} type="button" aria-pressed={tab === item.name} onClick={() => setTab(item.name)}
        className={`flex min-h-11 min-w-0 items-center justify-center rounded-xl border border-current/15 px-2 py-2 text-center text-xs font-semibold leading-tight aria-pressed:bg-[#94713B] aria-pressed:text-white sm:text-sm`}>{item.name}</button>)}
    </nav>
    {tab === 'Siyer Dersleri' && <a href="https://www.youtube.com/playlist?list=PLYblxiEFBY-4nZ_iBF-8TC-gph1ithPSI" target="_blank" rel="noreferrer"
      className="flex min-h-11 items-center justify-center rounded-xl border border-[#94713B]/50 px-3 text-center text-sm font-semibold">M. Emin Yıldırım – serinin tamamı (YouTube)</a>}
    {tab === TABS[0].name && lastIndex >= 0 && <section className={card}>
      <h2 className="mb-2 font-serif text-lg font-semibold">Kaldığın yer</h2>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <Preview key={'son-' + last} id={LESSONS[lastIndex][0]} title={LESSONS[lastIndex][1]} />
        {LESSONS[lastIndex + 1] && <Preview key={'sonraki-' + LESSONS[lastIndex + 1][0]} id={LESSONS[lastIndex + 1][0]} title={'Sıradaki: ' + LESSONS[lastIndex + 1][1]} onPlay={() => watch(LESSONS[lastIndex + 1][0])} />}
      </div>
    </section>}
    {TABS.find(item => item.name === tab)!.sections.map(section => <section key={section.title} className={card + ' p-3 sm:p-4'}>
      <h2 className="mb-3 font-serif text-lg font-semibold">{section.title}</h2>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4">{section.videos.map(([id, title, start]) => <Preview key={`${id}-${start ?? 0}-${title}`} id={id} title={title} start={start} onPlay={tab === TABS[0].name ? () => watch(id) : undefined} />)}</div>
    </section>)}
  </div>;
}
