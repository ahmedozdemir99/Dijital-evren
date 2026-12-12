import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BookMarked, RefreshCw } from 'lucide-react';
import { independentApplicationHref } from '../integrations/shared/liveApplications';

const root = independentApplicationHref('kulliyat-gunlugum');
const origin = new URL(root).origin;
const link = root + '?evren-ilerleme=1';
const compactLink = link + '&evren-izin=simge';
const key = 'evren.kulliyat-progress.v1';
type Count = {read:number;total:number};
type Snapshot = { day:string;mode:'risale'|'rabbani';current:{title:string;read:boolean};risale:Count;rabbani:Count;saved:number };
const object = (v:unknown):v is Record<string,unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
function count(v:unknown):Count|null {
  if (!object(v) || typeof v.total !== 'number' || typeof v.read !== 'number' ||
      !Number.isInteger(v.total) || !Number.isInteger(v.read) || v.total < 1 || v.total > 10000 ||
      v.read < 0 || v.read > v.total) return null;
  return {read:v.read,total:v.total};
}
function parse(v:unknown):Omit<Snapshot,'saved'>|null {
  if (!object(v) || typeof v.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v.day) ||
      (v.mode !== 'risale' && v.mode !== 'rabbani') || !object(v.current) ||
      typeof v.current.title !== 'string' || !v.current.title.trim() || v.current.title.length>200 ||
      typeof v.current.read !== 'boolean') return null;
  const risale=count(v.risale), rabbani=count(v.rabbani);
  return risale && rabbani ? {day:v.day,mode:v.mode,current:{title:v.current.title,read:v.current.read},risale,rabbani} : null;
}
function initial():Snapshot|null {
  try {
    const raw:unknown=JSON.parse(localStorage.getItem(key)||'null');
    const progress=parse(raw);
    return progress && object(raw) && typeof raw.saved==='number' && Number.isFinite(raw.saved)
      ? {...progress,saved:raw.saved} : null;
  } catch { return null; }
}
type Status = 'loading'|'online'|'permission'|'blocked'|'unsupported'|'visit'|'offline';

export function KulliyatProgressPanel({ today }:{today:string}) {
  const [snapshot,setSnapshot] = useState(initial);
  const [status,setStatus] = useState<Status>('loading');
  const [warning,warn] = useState('');
  const frame = useRef<HTMLIFrameElement>(null);
  const popup = useRef<Window|null>(null);
  const last = useRef(0);
  const snapshotRef = useRef(snapshot);
  const request = (target:Window|null|undefined) => {
    if(target && !target.closed) target.postMessage({type:'evren.kulliyat-progress.v1'},origin);
  };
  useEffect(() => {
    const sync = () => {
      request(frame.current?.contentWindow);
      request(popup.current);
      if(Date.now()-last.current>17000) setStatus(s=>s==='online'||s==='loading'?'offline':s);
    };
    const message = (e:MessageEvent) => {
      if(e.origin !== origin || !e.source || (e.source!==frame.current?.contentWindow && e.source!==popup.current))return;
      if(e.data?.type === 'kulliyat.progress.v1'){
        const summary=parse(e.data.progress);
        if(!summary)return;
        last.current=Date.now();
        setStatus('online');
        const existing=snapshotRef.current;
        if(existing && last.current-existing.saved<60000 &&
          JSON.stringify(summary)===JSON.stringify({day:existing.day,mode:existing.mode,current:existing.current,risale:existing.risale,rabbani:existing.rabbani}))return;
        const next={...summary,saved:last.current};
        snapshotRef.current=next;
        setSnapshot(next);
        try{localStorage.setItem(key,JSON.stringify(next));warn('');}
        catch{warn('İlerleme görüntülendi, ancak bu tarayıcıya son aktarım olarak kaydedilemedi.');}
      }else if(e.source===frame.current?.contentWindow && e.data?.type === 'kulliyat.progress-status.v1' &&
        ['permission','blocked','unsupported','visit'].includes(e.data.state) && Date.now()-last.current>17000)
        setStatus(e.data.state as Status);
    };
    const visible=()=>{if(!document.hidden)sync();};
    window.addEventListener('message',message);
    window.addEventListener('focus',sync);
    document.addEventListener('visibilitychange',visible);
    const timer=window.setInterval(sync,4500);
    const timeout=window.setTimeout(()=>{if(!last.current)setStatus(s=>s==='loading'?'offline':s)},9000);
    return()=>{window.removeEventListener('message',message);window.removeEventListener('focus',sync);document.removeEventListener('visibilitychange',visible);clearInterval(timer);clearTimeout(timeout);};
  },[]);
  const open = () => {
    warn('');
    const old=popup.current;
    if(old && !old.closed){old.focus();request(old);return;}
    popup.current=window.open(link,'_blank');
    if(!popup.current)warn('Külliyat’ı açmak için yeni sekmeye izin ver.');
  };
  const permission=status==='permission'||status==='blocked';
  const modeName=snapshot?.mode==='rabbani'?'Mektûbât-ı Rabbânî':'Risale · Sözler';
  return <section className="cm-box" id="kulliyat-ilerleme">
    <h2><BookMarked aria-hidden="true" /> Külliyat Günlüğüm</h2>
    <div className="cm-actions">
      <button className="cm-soft" type="button" onClick={open}>Külliyat’ı aç <ArrowUpRight size={16} aria-hidden="true" /></button>
    </div>
    <div className="cm-sync-row">
      <p role="status">{status==='online'?'Okuma ilerlemesi bağlı.':snapshot?'Son aktarım · '+new Date(snapshot.saved).toLocaleString('tr-TR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'Henüz okuma ilerlemesi alınmadı.'}</p>
      <div hidden={!permission} className="cm-sync-icon">
        <iframe ref={frame} title="Külliyat okuma ilerlemesini eşitle. Notlar ve yer imleri paylaşılmaz."
          src={compactLink} allow="storage-access" className="cm-sync-frame" onLoad={()=>request(frame.current?.contentWindow)} />
      </div>
      {!permission && (
        <button type="button" className="cm-soft cm-sync-icon cm-sync-refresh"
          aria-label="Külliyat okuma ilerlemesini yenile" title="Okuma ilerlemesini yenile"
          onClick={() => { request(frame.current?.contentWindow); request(popup.current); }}>
          <RefreshCw size={18} aria-hidden="true" />
        </button>
      )}
    </div>
    {status==='blocked' && <p className="mt-1">İzin verilmiyorsa Külliyat’ı bu tarayıcıda açık tut.</p>}
    {status!=='online' && !permission && <p className="mt-1">
      {status==='loading'?'Külliyat bağlantısı kontrol ediliyor…':
        'Güncel sayıları almak için Külliyat’ı aynı tarayıcıda aç. Notlar ve yer imleri paylaşılmaz.'}
    </p>}
    {warning && <p role="alert">{warning}</p>}
    {snapshot && <>
      {([['Risale · Sözler',snapshot.risale],['Mektûbât-ı Rabbânî',snapshot.rabbani]] as const).map(([label,value])=><div className="cm-stat" key={label}>
        <div className="cm-line flex-wrap"><strong>{label}</strong><span>{value.read} / {value.total} okundu · <b>%{Math.round(100*value.read/value.total)}</b></span></div>
        <progress aria-label={label} value={value.read} max={value.total}/>
      </div>)}
      <div className="cm-stat"><small>{snapshot.day===today?'Bugünün okuması':'Son aktarılan okuma'} · {modeName}</small>
        <div className="cm-line flex-wrap"><strong>{snapshot.current.title}</strong><span>{snapshot.current.read?'Okundu':'Henüz okunmadı'}</span></div>
      </div>
    </>}
  </section>;
}
