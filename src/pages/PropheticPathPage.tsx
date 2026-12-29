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
  const [expandedLesson, setExpandedLesson] = useState<string | null>(null);
  const entry = entries[active] ?? { checked: [], reflection: '' };
  const completed = entry.checked.length;
  const percent = Math.round(completed / topics.length * 100);
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); } catch { /* Keep the page usable if storage is unavailable. */ } }, [entries]);
  const update = (patch: Partial<Entry>) => setEntries(current => ({ ...current, [active]: { ...(current[active] ?? { checked: [], reflection: '' }), ...patch } }));
  const historyCount = useMemo(() => Object.values(entries).filter(item => item.checked.length > 0 || item.reflection.trim()).length, [entries]);
  return <div className="mx-auto max-w-4xl space-y-6">
    <Link to="/" className="inline-flex min-h-10 items-center gap-2 text-sm font-medium opacity-75 hover:opacity-100"><ArrowLeft size={16}/> Ana sayfa</Link>
    <header className="rounded-3xl border border-[#B99A62]/30 bg-gradient-to-br from-[#172B3B] to-[#314C55] p-6 text-white sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E8C98E]">İlim • Muhabbet • Güzel ahlâk • Amel</p>
      <h1 className="mt-3 font-serif text-3xl font-semibold sm:text-4xl">Peygamberimizi Tanı ve Sünnetiyle Yaşa</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-200">Resûlullah’ın (s.a.v.) hayatını, örnek ahlâkını ve sünnetini güvenilir kaynaklardan öğren; öğrendiğini günlük davranışına dönüştür.</p>
      <div className="mt-6 flex flex-wrap gap-4 text-sm text-slate-100"><span className="inline-flex items-center gap-2"><BookOpen size={17}/> 6 öğrenme alanı</span><span className="inline-flex items-center gap-2"><CalendarDays size={17}/> {historyCount} kayıtlı çalışma günü</span></div>
    </header>
    <section className="rounded-2xl border border-current/10 bg-white p-4 dark:bg-[#1C2633] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Günlük öğrenme ve uygulama</h2><p className="mt-1 text-xs opacity-70">İşaretlemeler bu cihazda saklanır.</p></div><input aria-label="Çalışma tarihi" type="date" value={active} max={today()} onChange={e => setActive(e.target.value)} className="min-h-10 rounded-lg border border-current/20 bg-transparent px-3 text-sm"/></div>
      <div className="mt-4 flex items-center justify-between text-sm"><strong>{completed}/{topics.length} alan tamamlandı</strong><span className="tabular-nums">%{percent}</span></div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10"><div className="h-full rounded-full bg-[#B99A62] transition-all" style={{width: percent + '%'}}/></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {topics.map((topic, index) => <article key={topic.id} className="rounded-xl border border-current/10 p-4">
          <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" checked={entry.checked.includes(topic.id)} onChange={e => update({checked: e.target.checked ? [...entry.checked, topic.id] : entry.checked.filter(id => id !== topic.id)})} className="mt-1 size-4 accent-[#94713B]"/><span className="min-w-0"><span className="block font-semibold">{index + 1}. {topic.title}</span><span className="mt-0.5 block text-xs opacity-70">{topic.subtitle}</span></span></label>
          <p className="mt-3 text-sm leading-6 opacity-85">{topic.detail}</p>
        </article>)}
      </div>
      <label className="mt-5 block text-sm font-semibold" htmlFor="daily-reflection">Günün muhasebesi</label>
      <textarea id="daily-reflection" rows={4} maxLength={2000} value={entry.reflection} onChange={e => update({reflection:e.target.value})} placeholder="Bugün öğrendiğim, uyguladığım ve geliştirmek istediğim davranış..." className="mt-2 w-full rounded-xl border border-current/15 bg-transparent p-3 text-sm leading-6"/>
      <p className="mt-2 text-xs opacity-65">Notların ve işaretlemelerin otomatik olarak bu cihazdaki tarayıcıya kaydedilir. Cihazlar arasında eşitleme henüz etkin değildir.</p>
    </section>
    <section className="space-y-4">
      <div><h2 className="flex items-center gap-2 text-xl font-semibold"><BookMarked size={20}/> Kaynaklı günlük dersler</h2><p className="mt-1 text-sm opacity-70">Dersi açmak için başlığına dokun. Ayet ve hadis kaynakları dersin içinde gösterilir.</p></div>
      <div className="grid gap-3 sm:grid-cols-2">
        {PROPHETIC_LESSONS.map(lesson => {
          const isOpen = expandedLesson === lesson.id;
          return <article key={lesson.id} className="overflow-hidden rounded-xl border border-current/10 bg-white dark:bg-[#1C2633]">
            <button type="button" aria-expanded={isOpen} onClick={() => setExpandedLesson(isOpen ? null : lesson.id)} className="flex min-h-14 w-full items-center justify-between gap-3 p-4 text-left hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#B99A62] dark:hover:bg-white/5">
              <span className="font-semibold">{lesson.title}</span>
              <ChevronDown size={18} className={`shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}/>
            </button>
            {isOpen && <div className="border-t border-current/10 px-4 pb-4 pt-3">
              <p className="text-sm leading-6">{lesson.summary}</p>
              <p className="mt-3 rounded-lg bg-[#B99A62]/10 p-3 text-sm leading-6"><strong>Bugünün uygulaması:</strong> {lesson.practice}</p>
              <div className="mt-3">
                <h4 className="text-xs font-semibold uppercase tracking-wide opacity-65">Kaynaklar</h4>
                <ul className="mt-2 space-y-1 text-sm opacity-80">{lesson.refs.map(ref => <li key={ref}>{ref}</li>)}</ul>
              </div>
            </div>}
          </article>;
        })}
      </div>
    </section>
    <section className="rounded-2xl border border-[#B99A62]/25 p-5">
      <h2 className="flex items-center gap-2 font-semibold"><HeartHandshake size={19}/> Kaynak ve doğruluk ilkesi</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 opacity-85">
        <li>Kur’an, güvenilir siyer eserleri ve hadis kaynakları esas alınır.</li>
        {PROPHETIC_SOURCE_GUIDE.map(item => <li key={item}>{item}</li>)}
        <li>Hadis aktarılırken kaynak ve biliniyorsa sıhhat derecesi belirtilir; zayıf rivayet sahihmiş gibi sunulmaz.</li>
        <li>Şemail ve tarihî ayrıntılarda rivayet farklılıkları varsa açıkça belirtilir.</li>
        <li>Farz, sünnet, müstehap ve kültürel gelenek birbirinden ayrılır; hiçbir takip kutusu dinî hüküm yerine geçmez.</li>
      </ul>
      <div className="mt-4 flex items-start gap-2 rounded-xl bg-black/5 p-3 text-sm dark:bg-white/5"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#94713B]"/> Amaç bir puan toplamak değil; doğru bilgiyi öğrenmek ve güzel ahlâkı hayatın içinde yaşatmaktır.</div>
    </section>
  </div>;
}
