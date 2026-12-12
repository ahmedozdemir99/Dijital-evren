import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, CircleCheck, Gamepad2, MoonStar, Sparkles } from 'lucide-react';
import { independentApplicationHref as app } from '../integrations/shared/liveApplications';
import {
  GUNCE_KEY, emptyDay, emptyJournal, growthPrompt, gunceDayLabel, gunceGame, gunceToday, journalHatim, mergeJournal,
  moveDay, readJournal, serializeJournal, type DayLog, type Journal, type Kind, type Plan,
} from '../core/services/gunce';

import { dailyEsma, esmaSource } from '../core/services/gunceEsma';
import { libraryForDay, mergeReading, readLibraryFile } from '../core/services/gunceLibrary';

const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-black/15 px-3 text-sm font-semibold hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-white/20 dark:hover:bg-white/10';
const primary = button + ' !border-[#B49768] !bg-[#E8CF9E] !text-[#282016] hover:!bg-[#F0DBB3]';
const field = 'min-h-11 w-full min-w-0 rounded-lg border border-black/20 bg-transparent px-3 text-sm dark:border-white/25';
const note = 'text-sm text-slate-600 dark:text-slate-300';
const link = 'inline-flex min-h-11 items-center text-sm font-semibold text-[#755225] underline underline-offset-4 dark:text-[#E8CF9E]';
const planInfo: Record<Kind, {title:string; item:string; count:string; empty:string}> = {
  ezber: {title:'Günlük ezberler', item:'Ezber adı', count:'', empty:'Çalışacağın sûre, dua veya dersi ekle.'},
  tesbih: {title:'Tesbihler', item:'Tesbih adı', count:'adet', empty:'Günlük tesbihini ve hedef adedini ekle.'},
  kitap: {title:'Kitaplar', item:'Kitap adı', count:'sayfa', empty:'Okumakta olduğun kitapları ekle. Sayfa sayısını her gün ayrı kaydet.'},
};
type Check = keyof DayLog['checks'];
const load = () => {
  try {
    const raw = localStorage.getItem(GUNCE_KEY);
    return {journal:raw ? readJournal(raw) : emptyJournal(), error:''};
  } catch {
    return {journal:emptyJournal(), error:'Günce kayıtları açılamadı. Var olan kaydın üzerine yazılmadı.'};
  }
};

function Card({ title, icon, children }: {title:string; icon:ReactNode; children:ReactNode}) {
  return <section className="min-w-0 rounded-2xl border border-black/10 bg-white p-4 dark:border-white/10 dark:bg-[#1C2633] sm:p-5">
    <h2 className="mb-3 flex items-center gap-2 font-serif text-2xl font-semibold">{icon}{title}</h2>{children}
  </section>;
}

function CountForm({ label, value, max, onSave }: {label:string; value:number|undefined; max:number; onSave:(n:number)=>boolean}) {
  const [draft, setDraft] = useState(value?.toString() ?? '');
  useEffect(() => setDraft(value?.toString() ?? ''), [value]);
  return <form onSubmit={e => { e.preventDefault(); if (draft !== '' && Number.isInteger(Number(draft)) && +draft >= 0 && +draft <= max) onSave(+draft); }} className="flex flex-wrap items-end gap-2">
    <label className="min-w-0 flex-1 space-y-1 text-sm font-medium">{label}
      <input type="number" inputMode="numeric" min={0} max={max} required value={draft} onChange={e=>setDraft(e.target.value)} className={field} />
    </label>
    <button className={button} type="submit">Kaydet</button>
  </form>;
}

export function GuncePage() {
  const [initial] = useState(load);
  const [journal, setJournal] = useState(initial.journal);
  const [today, setToday] = useState(gunceToday);
  const [day, setDay] = useState(today);
  const [notice, setNotice] = useState('');
  const [failure, setFailure] = useState('');
  const [kind, setKind] = useState<Kind|null>(null);
  const [editing, setEditing] = useState<Plan|null>(null);
  const [title, setTitle] = useState('');
  const [goal, setGoal] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const libraryFile = useRef<HTMLInputElement>(null);
  const [libraryBusy,setLibraryBusy]=useState(false);
  const [libraryStatus,setLibraryStatus]=useState('');
  useEffect(() => {
    const tick = () => {
      const now = gunceToday();
      if (today !== now) { setToday(now); setDay(current => current === today ? now : current); }
    };
    const timer = window.setInterval(tick, 1000);
    window.addEventListener('focus', tick);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', tick); };
  }, [today]);

  const log = journal.days[day] ?? emptyDay();
  const current = day === today;
  const game = gunceGame(day);
  const esma = dailyEsma(day);
  const reading=libraryForDay(journal.library,day,today);
  const hatim = journalHatim(journal, day);
  const dayPlans = journal.plans.filter(p => current ? !p.archived || Object.hasOwn(log.values,p.id) : Object.hasOwn(log.values,p.id));
  const pages = journal.plans.filter(p=>p.kind==='kitap').reduce((sum,p)=>sum+(log.values[p.id] ?? 0),0);
  const save = (recipe: (base:Journal)=>Journal, message = 'Kaydedildi.') => {
    try {
      const base = load();
      if(base.error) throw Error(base.error);
      const next = recipe(base.journal);
      const raw = serializeJournal(next);
      readJournal(raw);
      localStorage.setItem(GUNCE_KEY, raw);
      setJournal(next);
      setNotice(message);
      setFailure('');
      return true;
    } catch(e) { setFailure(e instanceof Error ? e.message : 'Kayıt kaydedilemedi.'); return false; }
  };
  const patchDay = (patch:(row:DayLog)=>DayLog) => save(base => ({
    ...base, days:{...base.days,[day]:patch(base.days[day] ?? emptyDay())},
  }));
  const setValue = (id:string,n:number) => patchDay(row => ({...row,values:{...row.values,[id]:n}}));
  const toggle = (key:Check) => patchDay(row => ({...row,checks:{...row.checks,[key]:!row.checks[key]}}));
  const openPlan = (k:Kind,p?:Plan) => { setKind(k);setEditing(p??null);setTitle(p?.title??'');setGoal(p?.goal ? String(p.goal):k==='tesbih'?'33':''); };
  const closePlan = () => {setKind(null);setEditing(null);};
  function submitPlan(e:FormEvent) {
    e.preventDefault();
    if(!kind || !title.trim()) return;
    const n=kind==='ezber'?0:Number(goal);
    if(!Number.isInteger(n)||n<0||n>9999||(kind==='tesbih'&&n===0)) return;
    const value:Plan={id:editing?.id??crypto.randomUUID(),kind,title:title.trim(),goal:n};
    if(save(base=>({...base,plans:editing?base.plans.map(p=>p.id===value.id?value:p):[...base.plans,value]}))) closePlan();
  }
  const exportBackup = () => {
    const url=URL.createObjectURL(new Blob([serializeJournal(journal)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='Evrenim-Gunce-'+today+'.json';a.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),10000);
  };
  const importBackup = async (selected:File) => {
    try {
      if(selected.size>1_000_000) throw Error('Günce yedeği çok büyük.');
      const incoming=readJournal(await selected.text());
      save(base=>mergeJournal(base,incoming),'Yedek birleştirildi. Mevcut kayıtlar korundu.');
    } catch(e) {setFailure(e instanceof Error ? e.message : 'Yedek açılamadı.');}
  };
  const importLibrary = async (selected:File) => {
    setLibraryBusy(true);setLibraryStatus('');
    try {
      const reading=await readLibraryFile(selected);
      if(save(base=>({...base,library:mergeReading(base.library,reading)}))) setLibraryStatus('Kütüphanem kayıtları güncellendi.');
    } catch(e) {setFailure(e instanceof Error ? e.message : 'Kütüphanem yedeği okunamadı.');}
    finally{setLibraryBusy(false);}
  };
  const check = (key:Check, name:string) => <button type="button" className={button} aria-pressed={!!log.checks[key]} onClick={()=>toggle(key)}>{log.checks[key] ? <><CircleCheck size={16} aria-hidden="true"/> {name} · Geri al</> : name}</button>;
  const renderPlans = (type:Kind) => {
    const meta=planInfo[type];
    const list=dayPlans.filter(p=>p.kind===type);
    return <div className="space-y-3">
      {!list.length && <p className={note}>{current ? meta.empty : 'Bu gün için kayıt yok.'}</p>}
      {list.map(plan=>{
        const value=log.values[plan.id] ?? 0;
        return <div key={plan.id} className="space-y-2 rounded-xl border border-black/10 p-3 dark:border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <strong className="break-words [overflow-wrap:anywhere]">{plan.title}</strong>
            {current && !plan.archived && <button type="button" className={button} onClick={()=>openPlan(type,plan)}>Düzenle</button>}
          </div>
          {type==='ezber'
            ? <button type="button" className={button} aria-pressed={value > 0} onClick={()=>setValue(plan.id,value?0:1)}>{value?'Tamamlandı · Geri al':'Tamamlandı olarak işaretle'}</button>
            : <>
              <p className={note} aria-live="polite">{value}{plan.goal ? ' / '+plan.goal : ''} {meta.count}{plan.goal && value >= plan.goal ? ' · Hedef tamamlandı' : ''}</p>
              {plan.goal>0 && <progress className="w-full accent-[#B49768]" value={Math.min(value,plan.goal)} max={plan.goal} aria-label={plan.title+' hedefi'} />}
              <CountForm key={day+plan.id} label={type==='kitap'?'Bu gün okunan sayfa':'Bu gün çekilen adet'} value={log.values[plan.id]} max={99999} onSave={n=>setValue(plan.id,n)}/>
              {type==='tesbih' && <button type="button" className={button} onClick={()=>patchDay(r=>({...r,values:{...r.values,[plan.id]:Math.min(99999,(r.values[plan.id]??0)+1)}}))}>+1 tesbih</button>}
            </>}
        </div>;
      })}
      {current && <button type="button" className={button} onClick={()=>openPlan(type)}>{type==='ezber'?'Ezber ekle':type==='kitap'?'Kitap ekle':'Tesbih ekle'}</button>}
      {kind===type && current && <form onSubmit={submitPlan} className="space-y-3 rounded-xl border border-[#B49768]/60 p-3">
        <label className="block space-y-1 text-sm">{meta.item}<input required className={field} value={title} maxLength={100} onChange={e=>setTitle(e.target.value)} /></label>
        {type!=='ezber' && <label className="block space-y-1 text-sm">{type==='kitap'?'Günlük hedef (isteğe bağlı)':'Günlük hedef (adet)'}<input className={field} type="number" inputMode="numeric" min={type==='tesbih'?1:0} max={9999} required={type==='tesbih'} value={goal} onChange={e=>setGoal(e.target.value)}/></label>}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={primary}>Kaydet</button><button type="button" className={button} onClick={closePlan}>Vazgeç</button>
          {editing && <button type="button" className={button} onClick={()=>{ const id=editing.id;if(save(base=>({...base,plans:base.plans.map(p=>p.id===id?{...p,archived:true}:p)}),'Günlük plandan çıkarıldı. Önceki kayıtlar duruyor.')) closePlan(); }}>Günlük plandan çıkar</button>}
        </div>
      </form>}
    </div>;
  };

  return <div className="space-y-4">
    <header className="rounded-3xl border border-[#B49768]/40 bg-[#F1E6D2] p-5 dark:bg-[#26252A] sm:p-7">
      <p className="flex items-center gap-2 text-xs font-semibold tracking-widest uppercase"><CalendarDays size={16} aria-hidden="true"/> {current?'Bugün':'Geçmiş kayıt'}</p>
      <h1 className="my-1 font-serif text-5xl font-semibold">Günce</h1>
      <p className={note}>Ezber, okuma ve günlük alışkanlıkların bir arada.</p>
      <nav aria-label="Gün seçimi" className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className={button} aria-label="Önceki gün" onClick={()=>{closePlan();setDay(moveDay(day,-1));}}><ArrowLeft size={17} /></button>
        <time dateTime={day} className="text-sm font-semibold">{gunceDayLabel(day)}</time>
        {!current && <><button type="button" className={button} aria-label="Sonraki gün" onClick={()=>setDay(moveDay(day,1))}><ArrowRight size={17} /></button><button type="button" className={button} onClick={()=>setDay(today)}>Bugüne dön</button></>}
      </nav>
    </header>
    <div className="sticky top-16 z-20 empty:hidden rounded-lg text-sm" aria-live="polite">
      {failure || initial.error ? <p className="rounded-lg bg-red-100 p-2 text-red-950" role="alert">{failure || initial.error}</p> : notice && <p className="sr-only">{notice}</p>}
    </div>
    <div className="grid min-w-0 gap-3 sm:grid-cols-2">
      <Card title={planInfo.ezber.title} icon={<BookOpen size={19} aria-hidden="true"/>}>
        <p className={note}>Mihrap ve Minber · Ezber Rotası</p>
        <a className={link} href={app('mihrap-ve-minber')+'?ders=ezber'}>Mihrap ve Minber’de ezbere devam et</a>
        <div>{check('mihrap','Ezberimi çalıştım')}</div>
        <details className="mt-3 space-y-2"><summary className="cursor-pointer text-sm font-semibold">Kendi ezber planım</summary>{renderPlans('ezber')}</details>
      </Card>
      <Card title="Günün iki esması" icon={<CircleCheck size={19} aria-hidden="true"/>}>
        <ol className="grid gap-2">
          {esma.map((name,i)=> <li key={name} className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-black/10 px-3 py-2 dark:border-white/10">
            <strong>{name}</strong>{check(i===0?'esma1':'esma2','Çektim')}
          </li>)}
        </ol>
        <div className="flex flex-wrap gap-x-4">
          <a className={link} href={app('tekamul-yolunda')}>Tekâmül Yolunda · Vird ve amel</a>
          <a className={link} href={esmaSource} target="_blank" rel="noreferrer">Esma kaynağı</a>
        </div>
        <details className="mt-1 space-y-2"><summary className="cursor-pointer text-sm font-semibold">Kendi tesbih sayacım</summary>{renderPlans('tesbih')}</details>
      </Card>
      <Card title="Dijital Kütüphanem" icon={<BookOpen size={19} aria-hidden="true"/>}>
        {journal.library && <>
          <p className="font-semibold" aria-live="polite">Kütüphanem’de okunan: {reading.total} sayfa</p>
          {reading.books.length>0?<ul className="my-2 grid gap-2">
            {reading.books.map(b=><li key={b.id} className="min-w-0 rounded-xl border border-black/10 p-2 [overflow-wrap:anywhere] dark:border-white/10">
              <strong>{b.title}</strong><p className={note}>{current && b.page>0 ? b.page+'. sayfada · ' : ''}Bu gün {b.dailyPages} sayfa</p>
            </li>)}
          </ul>:<p className={note}>Seçili günde okuma kaydı yok.</p>}
          <p className={note}>Son aktarım: {new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'short'}).format(new Date(journal.library.importedAt))}</p>
        </>}
        {!journal.library&&<p className={note}>Aktif kitaplarını ve okuduğun sayfaları Kütüphanem yedeğinden al.</p>}
        <a className={link} href={app('dijital-kutuphanem')+'?tab=today'}>Kütüphanem’de okumaya devam et</a>
        <div className="space-y-2">
          <button type="button" className={button} disabled={libraryBusy} onClick={()=>libraryFile.current?.click()}>{libraryBusy?'Yedek okunuyor…':'Kütüphanem yedeğinden güncelle'}</button>
          <input ref={libraryFile} type="file" accept=".zip,.json,application/zip,application/json" hidden onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f) void importLibrary(f);}}/>
          <p className={note} role="status">{libraryStatus}</p>
          <details><summary className="cursor-pointer text-sm font-semibold">Yedeği nereden alırım?</summary>
            <p className={'mt-2 '+note}>Dijital Kütüphanem → Profil → Yedekleme ve Geri Yükleme → Tam Yedek İndir (.ZIP). Günce yalnızca kitap ve okuma kayıtlarını alır, dosyalar yüklenmez. Yeni okumaları görmek için yeniden aktar.</p>
          </details>
        </div>
        <details className="mt-3 space-y-2"><summary className="cursor-pointer text-sm font-semibold">Günce’ye elle yazdığım kitaplar{pages?' · '+pages+' sayfa':''}</summary>{renderPlans('kitap')}</details>
      </Card>
      <Card title="Hatim ilerlemesi" icon={<MoonStar size={19} aria-hidden="true"/>}>
        <p className="font-semibold" aria-live="polite">{hatim===undefined?'Henüz cüz kaydı yok.':hatim+' / 30 cüz · %'+Math.round(hatim*100/30)}</p>
        {hatim!==undefined && <progress className="w-full accent-[#B49768]" max={30} value={hatim} aria-label="Hatim ilerlemesi" />}
        <CountForm key={day} label="Toplam tamamlanan cüz" max={30} value={hatim} onSave={n=>patchDay(r=>({...r,hatim:n}))}/>
        <a className={link} href={app('dijital-kutuphanem')+'?tab=explore&sub=quran'}>Kur’an bölümünü aç</a>
      </Card>
      <Card title="Günün şiiri" icon={<BookOpen size={19} aria-hidden="true"/>}>
        {current ? <a className={link} href={app('siir-deryasi')+'#gunun-siiri'}>Bugünün şiirini aç</a> : <p className={'mb-2 '+note}>Geçmiş okuma işareti.</p>}
        <div>{check('poem','Okudum')}</div>
      </Card>
      <Card title="Günün oyunu" icon={<Gamepad2 size={19} aria-hidden="true"/>}>
        <p className="font-semibold">{game.title}</p>
        <a className={link} href={app('oyun-kulubu')+game.path}>{game.title} oyna</a>
        <div>{check('game','Oynadım')}</div>
      </Card>
      <Card title="Tekâmül ve şahsiyet" icon={<Sparkles size={19} aria-hidden="true"/>}>
        <p>{growthPrompt(day)}</p>
        <a className={link} href={app('tekamul-yolunda')}>Tekâmül Yolunda’yı aç</a>
        <div>{check('growth','Yaptım')}</div>
      </Card>
    </div>
    <details className="rounded-2xl border border-black/10 p-4 dark:border-white/10">
      <summary className="cursor-pointer font-semibold">Günce yedeği</summary>
      <p className={'my-3 '+note}>Günce kayıtları bu tarayıcıda kalır. Kütüphanem kayıtları yalnızca yedek aktardığında güncellenir. Cüz ve Günce işaretleri bu ekranda kaydedilir. Cihaz değiştirirken Günce yedeğini kullan.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} onClick={exportBackup}>Günce yedeğini indir</button>
        <button type="button" className={button} onClick={()=>file.current?.click()}>Yedeği birleştir</button>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f) void importBackup(f);}} />
      </div>
    </details>
  </div>;
}
