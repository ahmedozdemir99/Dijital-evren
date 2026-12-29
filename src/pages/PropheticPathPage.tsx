import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, HeartHandshake, CheckCircle2, CalendarDays, ArrowLeft, ChevronDown, PlayCircle } from 'lucide-react';
import { PROPHETIC_LESSONS, PROPHETIC_SOURCE_GUIDE } from './propheticLearningData';

type Entry = { checked: string[]; reflection: string };
const STORAGE_KEY = 'evren.propheticPath.daily.v1';
const topics = [
  { id: 'siyer', group: 'know', title: 'Siyer', subtitle: 'Hayatı ve risalet dönemi', detail: 'Doğumu, çocukluğu, gençliği, ilk vahiy, Mekke dönemi, hicret, Medine dönemi ve Veda Hutbesi.', videos: [{title:'Hz. Muhammed’in Hayatı – Diyanet Dijital',url:'https://www.youtube.com/watch?v=8jhcbvOYPjc'},{title:'Peygamberimizin İzinde – Diyanet TV bölümleri',url:'https://www.diyanet.tv/peygamberimizin-izinde/bolumler'}] },
  { id: 'shamail', group: 'know', title: 'Şemâil ve şahsiyeti', subtitle: 'Güzel yaşayışı ve kişisel özellikleri', detail: 'Görünüşü, konuşması, sade yaşayışı, güvenilirliği, merhameti ve insanlarla ilişkileri; rivayetler kaynaklarıyla değerlendirilir.', videos: [{title:'Peygamberimizin örnek kişiliği ve özellikleri',url:'https://www.youtube.com/watch?v=8jhcbvOYPjc'}] },
  { id: 'akhlaq', group: 'live', title: 'Ahlâkı', subtitle: 'Merhamet, doğruluk, sabır ve tevazu', detail: 'Merhamet, doğruluk, adalet, yumuşaklık, sabır, affedicilik ve öfkeyi kontrol etme.', videos: [{title:'İslam adalettir, insanlıktır, nezakettir – Diyanet TV',url:'https://www.diyanet.tv/peygamberimizin-izinde/video/islam-adalettir-insanliktir-nezakettir'}] },
  { id: 'worship', group: 'live', title: 'İbadet hayatı', subtitle: 'Namaz, dua, zikir ve Kur’an', detail: 'Resûlullah’ın namazı, duası, Kur’an tilaveti, orucu ve ibadetlerde devamlılığı.', videos: [{title:'Peygamberimizin ibadet ve kulluk hayatı – Diyanet TV',url:'https://www.diyanet.tv/yeni-gune-merhaba/video/peygamberimizin-s-a-s-ibadet-ve-kulluk-hayati--yeni-gune-merhaba-1616-bolum'}] },
  { id: 'family', group: 'live', title: 'Aile ve insan ilişkileri', subtitle: 'Aile, komşu, çocuk, yetim ve toplum', detail: 'Aile fertlerine muamele, komşuluk, çocuklara şefkat, yetimlerin korunması, kardeşlik ve toplumsal ilişkiler.', videos: [{title:'Peygamberimizin örnek aile hayatı – Diyanet TV',url:'https://www.diyanet.tv/bereket-vakti/video/hz-peygamberin-sas-ornek-aile-hayati-hatice-kahyaoglu'}] },
  { id: 'sunnah', group: 'live', title: 'Günlük sünnetler', subtitle: 'Bilgiden davranışa', detail: 'Günlük hayatta uygulanabilecek sünnetler; rivayetlerin kaynağı ve sıhhat derecesi dikkate alınarak öğrenilir.', videos: [{title:'Sünnet nedir? – Diyanet TV',url:'https://www.diyanet.tv/guncel-dini-meseleler/video/sunnet-nedir'}] },
];
const learningGroups = [{id:'know',title:'Peygamberimizi Tanı',subtitle:'Hayatı, şahsiyeti ve risaleti'},{id:'live',title:'Sünnetiyle Yaşa',subtitle:'Ahlâkı, ibadeti ve günlük hayatı'}];
const today = () => new Date().toLocaleDateString('sv-SE');
function readEntries(): Record<string, Entry> {
  try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) as Record<string, Entry> : {}; }
  catch { return {}; }
}
export function PropheticPathPage() {
  const [entries, setEntries] = useState<Record<string, Entry>>(readEntries);
  const [active, setActive] = useState(today());
  const [expandedTopic, setExpandedTopic] = useState<string | null>(null);
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const [expandedLesson, setExpandedLesson] = useState<string | null>(null);
  const [showSourceGuide, setShowSourceGuide] = useState(false);
  const entry = entries[active] ?? { checked: [], reflection: '' };
  const completed = entry.checked.length;
  const percent = Math.round(completed / topics.length * 100);
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); } catch { /* Keep the page usable if storage is unavailable. */ } }, [entries]);
  const update = (patch: Partial<Entry>) => setEntries(current => ({ ...current, [active]: { ...(current[active] ?? { checked: [], reflection: '' }), ...patch } }));
  const historyCount = useMemo(() => Object.values(entries).filter(item => item.checked.length > 0 || item.reflection.trim()).length, [entries]);
  return <div className="mx-auto max-w-3xl space-y-5">
    <Link to="/" className="inline-flex min-h-9 items-center gap-2 text-sm font-medium opacity-70 hover:opacity-100"><ArrowLeft size={16}/> Ana sayfa</Link>
    <header className="rounded-2xl border border-[#B99A62]/25 bg-gradient-to-br from-[#172B3B] to-[#314C55] p-5 text-white sm:p-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E8C98E]">İlim • Muhabbet • Güzel ahlâk • Amel</p>
      <h1 className="mt-2 font-serif text-2xl font-semibold sm:text-3xl">Peygamberimizi Tanı ve Sünnetiyle Yaşa</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200">Güvenilir kaynaklardan öğren, öğrendiğini günlük hayatına taşı.</p>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-200"><span className="inline-flex items-center gap-1.5"><BookOpen size={15}/> 6 öğrenme alanı</span><span className="inline-flex items-center gap-1.5"><CalendarDays size={15}/> {historyCount} çalışma günü</span></div>
    </header>
    <section className="rounded-2xl border border-current/10 bg-white p-4 dark:bg-[#1C2633]">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Günlük takip</h2><p className="mt-0.5 text-xs opacity-65">İşaretlemeler bu cihazda saklanır.</p></div><input aria-label="Çalışma tarihi" type="date" value={active} max={today()} onChange={e => setActive(e.target.value)} className="min-h-9 rounded-lg border border-current/20 bg-transparent px-2.5 text-sm"/></div>
      <div className="mt-3 flex items-center justify-between text-sm"><strong>{completed}/6 tamamlandı</strong><span className="tabular-nums">%{percent}</span></div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10"><div className="h-full rounded-full bg-[#B99A62] transition-all" style={{width: percent + '%'}}/></div>
      <h3 className="mb-2 mt-4 text-sm font-semibold">Öğrenme programı</h3>
      <div className="space-y-2">
        {learningGroups.map(group => {
          const groupOpen = expandedGroup === group.id;
          const groupTopics = topics.filter(topic => topic.group === group.id);
          return <div key={group.id} className="overflow-hidden rounded-xl border border-current/10">
            <button type="button" aria-expanded={groupOpen} onClick={() => setExpandedGroup(groupOpen ? null : group.id)} className="flex min-h-14 w-full items-center justify-between gap-3 px-3 py-2 text-left">
              <span><span className="block text-sm font-semibold">{group.title}</span><span className="block text-xs opacity-60">{group.subtitle}</span></span>
              <ChevronDown size={18} className={groupOpen ? 'rotate-180' : ''}/>
            </button>
            {groupOpen && <div className="border-t border-current/10 px-3">
              {groupTopics.map(topic => {
                const isOpen = expandedTopic === topic.id;
                const isChecked = entry.checked.includes(topic.id);
                return <div key={topic.id} className="border-b border-current/10 py-2 last:border-0">
                  <div className="flex items-center gap-2">
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 py-1"><input type="checkbox" checked={isChecked} onChange={e => update({checked: e.target.checked ? [...entry.checked, topic.id] : entry.checked.filter(id => id !== topic.id)})} className="size-4 shrink-0 accent-[#94713B]"/><span className="min-w-0"><span className="block text-sm font-medium">{topic.title}</span><span className="block text-xs opacity-60">{topic.subtitle}</span></span></label>
                    <button type="button" aria-label={topic.title + ' ayrıntıları'} aria-expanded={isOpen} onClick={() => setExpandedTopic(isOpen ? null : topic.id)} className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-black/5 dark:hover:bg-white/5"><ChevronDown size={17} className={isOpen ? 'rotate-180' : ''}/></button>
                  </div>
                  {isOpen && <div className="ml-7 space-y-2 pb-2 pt-1"><p className="text-sm leading-6 opacity-80">{topic.detail}</p><div><p className="mb-1 text-xs font-semibold uppercase tracking-wide opacity-60">İlgili videolar</p>{topic.videos.map(video => <a key={video.url} href={video.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 py-1.5 text-sm text-[#B58A4B] hover:underline"><PlayCircle size={16} className="shrink-0"/>{video.title}</a>)}</div></div>}
                </div>;
              })}
              {group.id === 'live' && <div className="py-2"><p className="mb-1 text-xs font-semibold uppercase tracking-wide opacity-60">Kaynaklı günlük dersler</p>{PROPHETIC_LESSONS.map((lesson,index) => {const isOpen=expandedLesson===lesson.id;return <div key={lesson.id} className="border-t border-current/10"><button type="button" aria-expanded={isOpen} onClick={() => setExpandedLesson(isOpen?null:lesson.id)} className="flex min-h-10 w-full items-center justify-between gap-2 text-left text-sm"><span>{String(index+1).padStart(2,'0')} · {lesson.title}</span><ChevronDown size={16} className={isOpen?'rotate-180':''}/></button>{isOpen && <div className="pb-3 pl-4 text-sm leading-6"><p>{lesson.summary}</p><p className="mt-1"><strong>Uygulama:</strong> {lesson.practice}</p><p className="mt-1 text-xs opacity-65"><strong>Kaynaklar:</strong> {lesson.refs.join(' • ')}</p>{'videos' in lesson && lesson.videos.length > 0 && <div className="mt-3 rounded-lg bg-black/[0.035] p-3 dark:bg-white/[0.04]"><p className="mb-1.5 text-xs font-semibold uppercase tracking-wide opacity-65">İlgili videolar</p><div className="space-y-1.5">{lesson.videos.map(video => <a key={video.url} href={video.url} target="_blank" rel="noreferrer" className="flex items-start gap-2 text-sm text-[#A77C3D] hover:underline"><PlayCircle size={16} className="mt-0.5 shrink-0"/><span>{video.title}</span></a>)}</div></div>}</div>}</div>})}</div>}
            </div>}
          </div>;
        })}
      </div>
    </section>
    <section className="rounded-2xl border border-current/10 bg-white dark:bg-[#1C2633]">
      <button type="button" aria-expanded={showSourceGuide} onClick={() => setShowSourceGuide(!showSourceGuide)} className="flex min-h-12 w-full items-center justify-between gap-3 px-4 text-left text-sm font-semibold"><span className="flex items-center gap-2"><HeartHandshake size={17}/> Kaynak ve doğruluk ilkesi</span><ChevronDown size={17} className={showSourceGuide ? 'rotate-180' : ''}/></button>
      {showSourceGuide && <div className="border-t border-current/10 px-4 py-3 text-sm leading-6 opacity-80"><ul className="list-disc space-y-1 pl-5">{PROPHETIC_SOURCE_GUIDE.map(item => <li key={item}>{item}</li>)}<li>Hadis aktarılırken kaynak ve biliniyorsa sıhhat derecesi belirtilir; zayıf rivayet sahihmiş gibi sunulmaz.</li><li>Şemail ve tarihî ayrıntılarda rivayet farklılıkları açıkça belirtilir.</li><li>Farz, sünnet, müstehap ve kültürel gelenek birbirinden ayrılır.</li></ul><p className="mt-3 flex items-start gap-2 text-xs"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#94713B]"/> Amaç puan toplamak değil; doğru bilgiyi öğrenmek ve güzel ahlâkı yaşamaktır.</p></div>}
    </section>
    <p className="px-1 text-xs opacity-55">Günlük işaretlemeler ve notlar bu cihazdaki tarayıcıda saklanır; cihazlar arasında eşitlenmez.</p>
  </div>;
}
