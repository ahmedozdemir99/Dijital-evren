import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import {
  AGENDA_BACKUP, AGENDA_KEY, AGENDA_MAX_BYTES, agendaDateLabel, agendaToday,
  agendaWeek, checkedAgenda, mergeAgenda, orderAgenda, readAgendaBackup, shiftAgendaDay, type AgendaEntry,
} from '../core/services/agenda';
import { IndependentApplicationLink } from '../integrations/shared/IndependentApplicationLink';
import { applications } from './IntegrationsPage';

const views = [{ key: 'today', label: 'Bugün' }, { key: 'tomorrow', label: 'Yarın' }, { key: 'week', label: 'Bu Hafta' }] as const;
type View = typeof views[number]['key'];
const box = 'rounded-2xl border border-current/15 bg-white dark:bg-[#1C2633]';
const control = 'min-h-11 rounded-xl border border-current/20 bg-transparent px-3 py-2 text-sm';
const link = 'inline-flex min-h-11 items-center rounded-lg px-2 text-sm underline decoration-current/30 underline-offset-4 hover:decoration-current focus-visible:outline-2';
const cta = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#725121] px-4 py-2 text-sm font-semibold text-white hover:bg-[#593E18] focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-[#D9BA86] dark:text-[#1C1A16]';
const appNames = new Map(applications.map(({ appId, name }) => [appId, name]));
type Draft = Omit<AgendaEntry, 'id' | 'done'> & { id?: string };

function storedAgenda(): AgendaEntry[] {
  const raw = localStorage.getItem(AGENDA_KEY);
  return raw === null ? [] : checkedAgenda(JSON.parse(raw));
}
function initial() {
  try { return { entries: storedAgenda(), blocked: false }; }
  catch { return { entries: [] as AgendaEntry[], blocked: true }; }
}

export function AgendaPage() {
  const [{ entries, blocked }, setState] = useState(initial);
  const [today, setToday] = useState(agendaToday);
  const [view, setView] = useState<View>('today');
  const [weekOffset, setWeekOffset] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  const tomorrow = shiftAgendaDay(today, 1);
  const week = agendaWeek(today, weekOffset);

  useEffect(() => {
    const clock = () => setToday(agendaToday());
    const storage = (event: StorageEvent) => {
      if (event.key === AGENDA_KEY || event.key === null) setState(initial());
    };
    const timer = window.setInterval(clock, 15_000);
    window.addEventListener('focus', clock);
    window.addEventListener('storage', storage);
    document.addEventListener('visibilitychange', clock);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', clock);
      window.removeEventListener('storage', storage);
      document.removeEventListener('visibilitychange', clock);
    };
  }, []);

  function commit(change: (current: AgendaEntry[]) => AgendaEntry[], success: string) {
    setError('');
    setMessage('');
    try {
      const next = checkedAgenda(change(storedAgenda()));
      const serialized = JSON.stringify(next);
      if (new Blob([serialized]).size > AGENDA_MAX_BYTES - 256) throw new Error('Ajanda boyut sınırı.');
      localStorage.setItem(AGENDA_KEY, serialized);
      setState({ entries: next, blocked: false });
      setMessage(success);
      return true;
    } catch {
      setError('Değişiklik kaydedilemedi. Mevcut ajanda kayıtlarına dokunulmadı.');
      return false;
    }
  }

  function openNew() {
    setDraft({ title: '', date: view === 'tomorrow' ? tomorrow : view === 'week' && weekOffset ? week.start : today, time: '', appId: '' });
    requestAnimationFrame(() => titleInput.current?.focus());
  }

  function selectDate(date: string) {
    if (date === today) setView('today');
    else if (date === tomorrow) setView('tomorrow');
    else {
      const activeMonday = agendaWeek(today).start;
      const selectedMonday = agendaWeek(date).start;
      setWeekOffset(Math.round((Date.parse(selectedMonday) - Date.parse(activeMonday)) / 604_800_000));
      setView('week');
    }
  }

  function save(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    if (!draft.title.trim()) { setError('Yapılacak işin adını yaz.'); return; }
    const { id, title, date, time, appId } = draft;
    const updated = (current: AgendaEntry[]) => {
      if (id && !current.some(item => item.id === id)) throw new Error('Kayıt bulunamadı.');
      return id
        ? current.map(item => item.id === id ? { ...item, title: title.trim(), date, time, appId } : item)
        : [...current, { id: crypto.randomUUID(), title: title.trim(), date, time, appId, done: false }];
    };
    if (commit(updated, id ? 'Plan güncellendi.' : 'Plan ajandaya eklendi.')) { setDraft(null); selectDate(date); }
  }

  function exportBackup() {
    try {
      const items = storedAgenda();
      const backup = new Blob([JSON.stringify({ type: AGENDA_BACKUP, version: 1, entries: items })], { type: 'application/json' });
      if (backup.size > AGENDA_MAX_BYTES) throw new Error('Yedek fazla büyük.');
      const url = URL.createObjectURL(backup);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `Evrenim-Ajanda-${agendaToday()}.json`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch { setError('Ajanda yedeği indirilemedi.'); }
  }

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setMessage('');
    try {
      if (file.size > AGENDA_MAX_BYTES) throw new Error('Yedek fazla büyük.');
      const incoming = readAgendaBackup(await file.text());
      commit(current => mergeAgenda(current, incoming), 'Yedek birleştirildi. Mevcut planlar korundu.');
    } catch { setError('Dosya okunamadı. Evren Ajanda yedeğini seç; mevcut kayıtlar değişmedi.'); }
  }

  const visible = orderAgenda(entries.filter(item => view === 'today'
    ? item.date === today || (!item.done && item.date < today)
    : view === 'tomorrow' ? item.date === tomorrow : item.date >= week.start && item.date <= week.end));
  const shownDate = view === 'week'
    ? `${agendaDateLabel(week.start)} – ${agendaDateLabel(week.end)}`
    : agendaDateLabel(view === 'today' ? today : tomorrow);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#745626] dark:text-[#D9BA86]">
            <CalendarDays className="size-4" aria-hidden="true" /> Kişisel plan
          </p>
          <h1 className="mt-1 text-3xl font-semibold sm:text-4xl">Ajanda</h1>
          <p className="mt-1 text-sm text-[#546070] dark:text-[#A9B4C1]">{agendaDateLabel(today)}</p>
        </div>
        <button type="button" className={cta} onClick={openNew} disabled={blocked}><Plus className="size-4" aria-hidden="true" /> Plan ekle</button>
      </header>

      {blocked && <p role="alert" className={box + ' p-4 text-sm'}>Ajanda kayıtları bu tarayıcıda açılamadı. Veri kaybını önlemek için yazma kapatıldı.</p>}
      {error && <p role="alert" className={box + ' p-3 text-sm text-[#8D2727] dark:text-[#FBA4A4]'}>{error}</p>}
      <div role="status" className={message ? 'text-sm text-[#245B43] dark:text-[#A2DCBF]' : 'sr-only'}>{message}</div>

      {draft && <form className={box + ' space-y-3 p-4 sm:p-5'} onSubmit={save}>
        <h2 className="font-semibold">{draft.id ? 'Planı düzenle' : 'Yeni plan'}</h2>
        <label className="grid gap-1 text-sm font-medium">Yapılacak iş
          <input ref={titleInput} className={control} required maxLength={140} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} placeholder="Örneğin: Deneme sonuçlarını gir" />
        </label>
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
          <label className="grid min-w-0 gap-1 text-sm font-medium">Tarih
            <input className={control + ' w-full min-w-0'} type="date" min="2000-01-01" max="2099-12-31" required value={draft.date} onChange={e => setDraft({ ...draft, date: e.target.value })} />
          </label>
          <label className="grid min-w-0 gap-1 text-sm font-medium">Saat (isteğe bağlı)
            <input className={control + ' w-full min-w-0'} type="time" value={draft.time} onChange={e => setDraft({ ...draft, time: e.target.value })} />
          </label>
        </div>
        <label className="grid gap-1 text-sm font-medium">Uygulama bağlantısı (isteğe bağlı)
          <select className={control + ' min-w-0 bg-white dark:bg-[#1C2633]'} value={draft.appId} onChange={e => setDraft({ ...draft, appId: e.target.value })}>
            <option value="">Bağlantı ekleme</option>
            {applications.map(({ appId, name }) => <option key={appId} value={appId}>{name}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <button className={cta} type="submit">Kaydet</button>
          <button className={link} type="button" onClick={() => setDraft(null)}>Vazgeç</button>
        </div>
      </form>}

      <section aria-label="Planlar" className={box}>
        <div className="grid grid-cols-3 gap-1 border-b border-current/10 p-2">
          {views.map(({ key, label }) => <button key={key} type="button" onClick={() => { setView(key); setWeekOffset(0); }}
            aria-pressed={view === key} className="min-h-11 rounded-xl px-2 text-sm font-semibold aria-pressed:bg-[#F0E6D4] dark:aria-pressed:bg-[#3A3229]">{label}</button>)}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3 text-sm">
          <h2 className="font-semibold">{shownDate}</h2>
          {view === 'week' && <div className="flex items-center">
            <button type="button" className={link} onClick={() => setWeekOffset(weekOffset - 1)} aria-label="Önceki hafta"><ChevronLeft className="size-5" /></button>
            {!!weekOffset && <button type="button" className={link} onClick={() => setWeekOffset(0)}>Bu hafta</button>}
            <button type="button" className={link} onClick={() => setWeekOffset(weekOffset + 1)} aria-label="Sonraki hafta"><ChevronRight className="size-5" /></button>
          </div>}
        </div>
        {!visible.length ? <p className="px-4 py-6 text-sm text-[#546070] dark:text-[#A9B4C1]">{blocked ? 'Planlar gösterilemiyor.' : 'Bu görünümde henüz plan yok.'}</p> :
          <ul className="mt-2 divide-y divide-current/10">
            {visible.map(item => <li key={item.id} className="flex min-w-0 gap-2 px-3 py-3 sm:px-4">
              <button type="button" disabled={blocked} aria-pressed={item.done} aria-label={item.title + ' tamamlandı'}
                onClick={() => commit(current => current.map(row => row.id === item.id ? { ...row, done: !row.done } : row), item.done ? 'Plan yeniden açıldı.' : 'Plan tamamlandı.')}
                className="grid size-11 shrink-0 place-items-center rounded-xl border border-current/20 focus-visible:outline-2">
                {item.done ? <Check className="size-5" aria-hidden="true" /> : <span aria-hidden="true" className="size-5 rounded-md border-2 border-current/40" />}
              </button>
              <div className="min-w-0 flex-1">
                <p className={'wrap-anywhere font-semibold ' + (item.done ? 'line-through opacity-70' : '')}>{item.title}</p>
                {(item.time || view === 'week' || item.date < today) && <p className="mt-1 text-xs text-[#546070] dark:text-[#A9B4C1]">
                  {[item.date < today && !item.done ? 'Gecikti' : '', view === 'week' || item.date < today ? agendaDateLabel(item.date) : '', item.time].filter(Boolean).join(' · ')}
                </p>}
                <div className="flex flex-wrap">
                  {appNames.has(item.appId) && <IndependentApplicationLink appId={item.appId} className={link}>{appNames.get(item.appId)} ↗<span className="sr-only"> (yeni sekme)</span></IndependentApplicationLink>}
                  {!item.done && item.date < tomorrow && <button className={link} type="button" disabled={blocked} onClick={() => {
                    if (commit(current => current.map(row => row.id === item.id ? { ...row, date: shiftAgendaDay(agendaToday(), 1) } : row), 'Plan yarına alındı.')) setView('tomorrow');
                  }}>Yarına al</button>}
                  <button className={link} type="button" disabled={blocked} onClick={() => {
                    const { id, title, date, time, appId } = item;
                    setDraft({ id, title, date, time, appId });
                    requestAnimationFrame(() => { titleInput.current?.focus(); titleInput.current?.scrollIntoView({ block: 'center' }); });
                  }}>Düzenle</button>
                  {deleting !== item.id && <button className={link} type="button" disabled={blocked} onClick={() => setDeleting(item.id)}>Sil</button>}
                </div>
                {deleting === item.id && <div className="flex flex-wrap items-center gap-1 text-sm">
                  <span>Bu plan silinsin mi?</span>
                  <button type="button" className={link} onClick={() => { if (commit(current => current.filter(row => row.id !== item.id), 'Plan silindi.')) setDeleting(null); }}>Evet, sil</button>
                  <button type="button" className={link} onClick={() => setDeleting(null)}>Vazgeç</button>
                </div>}
              </div>
            </li>)}
          </ul>}
      </section>

      <details className={box + ' px-4'}>
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold">Ajanda yedeği</summary>
        <div className="pb-3 text-sm">
          <p className="text-[#546070] dark:text-[#A9B4C1]">Planlar bu tarayıcıda saklanır. Başka cihaza taşımak için bu yedeği kullan.</p>
          <div className="flex flex-wrap gap-2">
            <button className={link} type="button" onClick={exportBackup} disabled={blocked}>Yedek dosyasını indir</button>
            <label className={link + ' cursor-pointer focus-within:outline-2'}>Dosyadan geri yükle
              <input type="file" accept=".json,application/json" onChange={importBackup} disabled={blocked} className="sr-only" />
            </label>
          </div>
        </div>
      </details>
    </div>
  );
}
