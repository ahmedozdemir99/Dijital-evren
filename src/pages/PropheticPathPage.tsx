import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, HeartHandshake, CheckCircle2, CalendarDays, ArrowLeft, BookMarked, ChevronDown } from 'lucide-react';
import { PROPHETIC_LESSONS, PROPHETIC_SOURCE_GUIDE } from './propheticLearningData';

type Entry = { checked: string[]; reflection: string };
const STORAGE_KEY = 'evren.propheticPath.daily.v1';
const topics = [
  { id: 'siyer', title: 'Siyer', subtitle: 'Hayatı ve risalet dönemi', detail: 'Mekke ve Medine dönemlerini kronolojik olarak öğren. Olayları tarih, bağlam ve güvenilir siyer kaynaklarıyla birlikte incele.' },
  { id: 'shamail', title: 'Şemâil', subtitle: 'Güzel yaşayışı ve kişisel özellikleri', detail: 'Peygamberimizin görünüşü, konuşması, sade yaşayışı ve günlük alışkanlıkları hakkındaki rivayetleri kaynaklarıyla oku.' },
  { id: 'akhlaq', title: 'Ahlâkı', subtitle: 'Merhamet, doğruluk, sabır ve tevazu', detail: 'Her gün bir ahlâk başlığı seç. O gün bu değeri ailede, okulda veya günlük ilişkilerinde bilinçli biçimde uygula.' },
  { id: 'worship', title: 'İbadet hayatı', subtitle: 'Namaz, dua, zikir ve Kur’an', detail: 'İbadetlerle ilgili sahih rivayetleri öğren; farzları, mevcut ibadet düzenini ve kişisel sorumluluklarını birbirine karıştırmadan takip et.' },
  { id: 'family', title: 'Aile ve insan ilişkileri', subtitle: 'Aile, komşu, çocuk, yetim ve toplum', detail: 'Aile hukukunu, komşuluk adabını, çocuklara şefkati ve farklı insanlarla adaletli muameleyi örneklerle çalış.' },
  { id: 'sunnah', title: 'Günlük sünnetler', subtitle: 'Bilgiden davranışa', detail: 'Bir sünnet veya güzel davranış seç. Uygulama imkânını ve rivayetin sıhhat derecesini kontrol ederek hayatına taşı.' },
];
const today = () => new Date().toLocaleDateString('sv-SE');
function readEntries(): Record<string, Entry> {
  try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) as Record<string, Entry> : {}; }
  catch { return {}; }
}
export function PropheticPathPage() {
  const [entries, setEntries] = useState<Record<string, Entry>>(readEntries);
  const [active, setActive] = useState(today());
  const [expandedTopic, setExpandedTopic] = useState<string | null>(null);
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
      <h3 className="mb-2 mt-4 text-sm font-semibold">Öğrenme alanları</h3>
      <div className="divide-y divide-current/10">
        {topics.map((topic, index) => {
          const isOpen = expandedTopic === topic.id;
          const isChecked = entry.checked.includes(topic.id);
          return <div key={topic.id} className="py-1">
            <div className="flex items-center gap-2">
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 py-2"><input type="checkbox" checked={isChecked} onChange={e => update({checked: e.target.checked ? [...entry.checked, topic.id] : entry.checked.filter(id => id !== topic.id)})} className="size-4 shrink-0 accent-[#94713B]"/><span className="min-w-0"><span className="block text-sm font-medium">{topic.title}</span><span className="block text-xs opacity-60">{topic.subtitle}</span></span></label>
              <button type="button" aria-label={topic.title + ' açıklaması'} aria-expanded={isOpen} onClick={() => setExpandedTopic(isOpen ? null : topic.id)} className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#B99A62] dark:hover:bg-white/5"><ChevronDown size={17} className={isOpen ? 'rotate-180' : ''}/></button>
            </div>
            {isOpen && <p className="mb-2 ml-7 pr-2 text-sm leading-6 opacity-75">{topic.detail}</p>}
          </div>;
        })}
      </div>
      <label className="mt-4 block text-sm font-semibold" htmlFor="daily-reflection">Günün muhasebesi</label>
      <textarea id="daily-reflection" rows={2} maxLength={2000} value={entry.reflection} onChange={e => update({reflection:e.target.value})} placeholder="Bugün öğrendiğim ve uyguladığım..." className="mt-2 w-full rounded-xl border border-current/15 bg-transparent p-3 text-sm leading-6"/>
    </section>
    <section className="rounded-2xl border border-current/10 bg-white p-4 dark:bg-[#1C2633]">
      <div className="mb-3"><h2 className="flex items-center gap-2 font-semibold"><BookMarked size={18}/> Kaynaklı günlük dersler</h2><p className="mt-1 text-xs opacity-65">Bir dersi seçerek özetini, uygulamasını ve kaynaklarını gör.</p></div>
      <div className="divide-y divide-current/10">
        {PROPHETIC_LESSONS.map((lesson, index) => {
          const isOpen = expandedLesson === lesson.id;
          return <div key={lesson.id}>
            <button type="button" aria-expanded={isOpen} onClick={() => setExpandedLesson(isOpen ? null : lesson.id)} className="flex min-h-11 w-full items-center justify-between gap-3 py-2.5 text-left text-sm font-medium hover:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#B99A62]"><span><span className="mr-2 text-xs opacity-45">{String(index + 1).padStart(2, '0')}</span>{lesson.title}</span><ChevronDown size={17} className={`shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}/></button>
            {isOpen && <div className="pb-3 pl-6"><p className="text-sm leading-6 opacity-85">{lesson.summary}</p><p className="mt-2 text-sm leading-6"><strong>Bugünün uygulaması:</strong> {lesson.practice}</p><p className="mt-2 text-xs leading-5 opacity-65"><strong>Kaynaklar:</strong> {lesson.refs.join(' • ')}</p></div>}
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
