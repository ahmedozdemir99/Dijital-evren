import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Send, Sparkles, Trash2, Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { checkIntegrationHealth, requestAssistant } from '../core/services/supabaseAdapter';
import { INDEPENDENT_APPLICATIONS } from '../integrations/shared/liveApplications';
import { MODULES } from '../core/registry/modules';
import { applications } from './IntegrationsPage';
import { useAppStore } from '../store/useAppStore';
import { COMMAND_KEY, readCommandLog } from '../core/services/commandBackup';
import { readRoutines } from '../core/services/commandRoutines';
import { generateId, localDateIso } from '../core/services/integrationService';

type Message = { role: 'user' | 'model'; text: string };
type PendingCommandAction =
  | { kind: 'add'; title: string }
  | { kind: 'complete'; day: string; taskId: string; title: string }
  | { kind: 'open'; href: string; external: boolean; title: string }
  | { kind: 'notice'; text: string };
type SpeechRecognitionResultLike = { 0: { transcript: string }; isFinal: boolean };
type SpeechRecognitionEventLike = { resultIndex: number; results: ArrayLike<SpeechRecognitionResultLike> };
type SpeechRecognitionLike = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null;
  start: () => void; stop: () => void;
};
type SpeechWindow = Window & { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };

const starters = [
  'Bugünkü işlerimi planlamama yardım et.',
  '6. sınıf matematik için etkinlik hazırla.',
  'Bir şiiri edebî açıdan inceleyelim.',
  'Dijital Evren’de aradığım bölümü bulmama yardım et.',
];

const CHAT_KEY = 'evren-logar-chat';
/** The chat survives moving between pages; it is gone when the tab closes. */
function readChat(): Message[] {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(CHAT_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter((m): m is Message => typeof m?.text === 'string' && (m.role === 'user' || m.role === 'model')) : [];
  } catch { return []; }
}
const plainText = (text: string) => text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#{1,6}\s+/gm, '').replace(/^\s*\*\s+/gm, '• ');

function renderMathExpression(expression: string, keyPrefix: string): React.ReactNode[] {
  const normalized = expression
    .replace(/\\{2,}/g, '\\\\')
    .replace(/\\times/g, '×').replace(/\\cdot/g, '·').replace(/\\div/g, '÷')
    .replace(/\\pm/g, '±').replace(/\\leq?/g, '≤').replace(/\\geq?/g, '≥')
    .replace(/\\neq/g, '≠').replace(/\\pi/g, 'π');
  const fractionPattern = /\\frac\{([^{}]+)\}\{([^{}]+)\}/g;
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = fractionPattern.exec(normalized))) {
    if (match.index > cursor) nodes.push(normalized.slice(cursor, match.index));
    nodes.push(
      <span key={keyPrefix + '-frac-' + index++} className="mx-0.5 inline-flex flex-col items-center align-middle text-[0.9em] leading-tight">
        <span className="border-b border-current px-1">{match[1]}</span>
        <span className="px-1">{match[2]}</span>
      </span>
    );
    cursor = match.index + match[0].length;
  }
  if (cursor < normalized.length) nodes.push(normalized.slice(cursor));
  return nodes;
}

function renderLogarText(value: string): React.ReactNode[] {
  // Normalize escaped math delimiters and duplicated LaTeX slashes from model output.
  const text = plainText(value)
    .replace(/\\\$/g, '$')
    .replace(/\\\\(?=[a-zA-Z])/g, '\\');
  const mathPattern = /\$([^$\n]+)\$/g;
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = mathPattern.exec(text))) {
    if (match.index > cursor) nodes.push(text.slice(cursor, match.index));
    const expression = match[1].trim();
    const fraction = expression.match(/^(-?\d+)\s*\/\s*(-?\d+)$/);
    if (fraction && Number(fraction[2]) !== 0) {
      nodes.push(
        <span key={'math-' + index++} className="mx-0.5 inline-flex flex-col items-center align-middle text-[0.9em] leading-tight">
          <span className="border-b border-current px-1">{fraction[1]}</span>
          <span className="px-1">{fraction[2]}</span>
        </span>
      );
    } else {
      nodes.push(<span key={'math-' + index++} className="inline-flex items-center align-middle">{renderMathExpression(expression, 'm' + index)}</span>);
    }
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

const spokenText = (text: string) => plainText(text)
  .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, '').replace(/[*_`#•|>]/g, '');

export default function KomutanLogarPage() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>(readChat);
  const [pendingAction, setPendingAction] = useState<Exclude<PendingCommandAction, { kind: 'notice' }> | null>(null);
  const books = useAppStore((state) => state.books);
  const quotes = useAppStore((state) => state.quotes);
  const moduleRecords = useAppStore((state) => state.moduleRecords);
  const knowledgeNodes = useAppStore((state) => state.knowledgeNodes);
  const preferences = useAppStore((state) => state.preferences);
  const externalApps = useAppStore((state) => state.externalApps);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceReplies, setVoiceReplies] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  function toggleListening() {
    if (listening) { recognitionRef.current?.stop(); setListening(false); return; }
    const speechWindow = window as SpeechWindow;
    const SpeechRecognitionCtor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) { setError('Bu tarayıcı sesli komut desteği sunmuyor. Chrome ile tekrar deneyin.'); return; }
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = 'tr-TR';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) transcript += event.results[i][0].transcript;
      if (transcript) setDraft(transcript);
    };
    recognition.onerror = () => { setListening(false); setError('Ses algılanamadı. Mikrofon iznini ve bağlantıyı kontrol edin.'); };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setError('');
    setListening(true);
    try { recognition.start(); } catch { setListening(false); setError('Mikrofon başlatılamadı.'); }
  }

  function speak(text: string) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'tr-TR';
    utterance.rate = 0.96;
    window.speechSynthesis.speak(utterance);
  }
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try { sessionStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-40))); } catch { /* storage is optional */ }
  }, [messages]);

  async function sendMessage(value = draft) {
    const text = value.trim();
    if (!text || busy) return;
    // Task and open commands run on this device, so they work without the AI service.
    const command = proposeCommandAction(text);
    if (command) {
      setMessages((current) => [...current, { role: 'user', text }]);
      setDraft('');
      setError('');
      if (command.kind === 'notice') {
        setMessages((current) => [...current, { role: 'model', text: command.text }]);
        setPendingAction(null);
      } else setPendingAction(command);
      return;
    }
    if (!preferences.aiAssistantEnabled) {
      setError('Yapay zekâ asistanı ayarlardan devre dışı bırakılmış. Kullanmak için Ayarlar bölümünden izin vermelisin.');
      return;
    }
    const next = [...messages, { role: 'user' as const, text }];
    setMessages(next);
    setDraft('');
    setError('');
    setPendingAction(null);
    setBusy(true);
    try {
      const terms = text.toLocaleLowerCase('tr-TR').split(/[^\p{L}\p{N}]+/u).filter((term) => term.length > 2);
      const score = (value: unknown) => {
        const haystack = String(value || '').toLocaleLowerCase('tr-TR');
        return terms.reduce((total, term) => total + (haystack.includes(term) ? 2 : 0), 0);
      };
      const libraryItems = [
        ...(preferences.aiPermittedDomains.genel ? books.filter((book) => !book.isDemo && !book.isArchived).map((book) => ({
          type: 'book', title: book.title, author: book.author, category: book.category,
          status: book.status, progress: book.totalPages ? Math.round(book.currentPage / book.totalPages * 100) : 0,
          notes: book.notes?.slice(0, 700),
        })) : []),
        ...(preferences.aiPermittedDomains.genel ? quotes.filter((quote) => !quote.isDemo && !quote.isArchived).map((quote) => ({
          type: 'quote', title: quote.sourceTitle, author: quote.author, text: quote.text.slice(0, 900),
          page: quote.pageNumber, tags: quote.tags,
        })) : []),
        ...(preferences.aiPermittedDomains.genel ? knowledgeNodes.filter((node) => !node.isDemo && ['dijital-kutuphanem', 'alinti-defterim', 'siir-deryasi'].includes(node.sourceModule)).map((node) => ({
          type: 'knowledge_node', title: node.title, summary: node.summary.slice(0, 700),
          sourceModule: node.sourceModule, tags: node.tags,
        })) : []),
        ...(preferences.aiPermittedDomains.genel ? moduleRecords.filter((record) => record.moduleId === 'siir-deryasi' &&
          !record.isDemo && !record.isArchived && record.privacyDomain === 'genel' &&
          (record.payload as { isPersonal?: boolean })?.isPersonal !== true)
          .map((record) => {
            const payload = record.payload as { poetName?: string; lines?: string; theme?: string; notes?: string };
            return { type: 'poem', title: record.title, poet: payload.poetName || record.subtitle,
              theme: payload.theme, text: (payload.lines || '').slice(0, 1800), notes: payload.notes?.slice(0, 400) };
          }) : []),
      ];
      const libraryContext = libraryItems
        .map((item) => ({ item, relevance: score(JSON.stringify(item)) }))
        .sort((a, b) => b.relevance - a.relevance)
        .slice(0, 35)
        .map(({ item }) => item);
      const commandContext = preferences.aiPermittedDomains.kisisel
        ? (() => {
            const log = readCommandLog();
            const today = localDateIso();
            const prayerLedger = (() => {
              try { return JSON.parse(localStorage.getItem('evren.farz-qaza.v1') || '{"days":{},"qaza":[]}') as {
                days?: Record<string, Record<string, boolean>>;
                qaza?: Array<{ date: string; prayer: string; completed: boolean }>;
              }; } catch { return { days: {}, qaza: [] }; }
            })();
            const routines = readRoutines();
            return Array.from({ length: 31 }, (_, index) => {
              const dayDate = new Date(today + 'T12:00:00');
              dayDate.setDate(dayDate.getDate() - index);
              const day = localDateIso(dayDate);
              const row = log[day];
              const tasks = (row?.items || []).map(({ title, label, done }) => ({ title, label, done }));
              const prayerNames = ['Sabah', 'Öğle', 'İkindi', 'Akşam', 'Yatsı'];
              const prayerChecks = prayerLedger.days?.[day];
              if (prayerChecks) prayerNames.forEach(prayer => tasks.push({
                title: prayer + ' namazı', label: 'Farz namaz', done: !!prayerChecks[prayer],
              }));
              const dueRoutines = routines.filter(routine => routine.days.includes((new Date(day + 'T12:00:00').getDay() + 6) % 7));
              dueRoutines.forEach(routine => {
                const existing = tasks.some(task => task.title === routine.title);
                if (!existing) tasks.push({ title: routine.title, label: 'Tekrarlayan görev', done: !!row?.items.some(task => task.id === routine.id && task.done) });
              });
              if (index === 0 && prayerLedger.qaza?.length) {
                const pending = prayerLedger.qaza.filter(item => !item.completed);
                if (pending.length > 20) tasks.push({ title: 'Toplam ' + pending.length + ' bekleyen kaza (en yeni 20 tanesi listeli)', label: 'Bekleyen kaza', done: false });
                pending.slice(-20).forEach(item => {
                  tasks.push({ title: item.prayer + ' kaza namazı (' + item.date + ')', label: 'Bekleyen kaza', done: false });
                });
              }
              return tasks.length ? { day, items: tasks } : null;
            }).filter((entry): entry is NonNullable<typeof entry> => entry !== null);
          })()
        : [];
      const wantsIntegrationAudit = /(?:uygulama(?:ları)?|bağlantı|sistem).*(?:kontrol|denetle|durum|çalışıyor)/i.test(text);
      const integrationContext = wantsIntegrationAudit
        ? await checkIntegrationHealth(Object.keys(INDEPENDENT_APPLICATIONS))
        : [];
      const applicationContext = externalApps.slice(0, 40).map((app) => ({
        appId: app.appId,
        method: app.method,
        status: app.status,
        disabled: Boolean(app.disabled),
        lastSyncAt: app.lastSyncAt || null,
        lastTestAt: app.lastTestAt || null,
        lastTestMessage: app.lastTestMessage?.slice(0, 160) || null,
      }));
      const response = await requestAssistant({
        message: text,
        history: messages.slice(-12).map((m) => ({ role: m.role, text: m.text.slice(0, 6000) })),
        libraryContext,
        commandContext,
        integrationContext,
        applicationContext,
      });
      const payload = await response.json() as { reply?: string; text?: string; error?: string };
      if (!response.ok) throw new Error(payload.error || 'Komutan Logar şu anda yanıt veremiyor.');
      const reply = payload.reply || payload.text;
      if (!reply) throw new Error('Asistan boş yanıt döndürdü. Yeniden deneyin.');
      setMessages((current) => [...current, { role: 'model', text: reply }]);
      if (voiceReplies) speak(spokenText(reply));
      window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 50);
    } catch (cause) {
      setMessages(messages);
      setDraft(text);
      setError(cause instanceof Error ? cause.message : 'Bağlantı kurulamadı. Lütfen tekrar deneyin.');
    } finally {
      setBusy(false);
    }
  }

  function proposeCommandAction(value: string): PendingCommandAction | null {
    const open = value.match(/^(?:uygulama aç|modül aç|bölüm aç|aç)\s*:\s*(.+)$/i);
    if (open?.[1]?.trim()) {
      const query = open[1].trim().toLocaleLowerCase('tr-TR');
      const module = MODULES.find((item) => item.name.toLocaleLowerCase('tr-TR') === query);
      if (module) return { kind: 'open', href: module.route, external: false, title: module.name };
      const app = applications.find((item) => item.name.toLocaleLowerCase('tr-TR') === query);
      const href = app ? INDEPENDENT_APPLICATIONS[app.appId] : undefined;
      if (app && href) return { kind: 'open', href, external: true, title: app.name };
      return null;
    }
    const add = value.match(/^(?:görev ekle|görev oluştur)\s*:\s*(.+)$/i);
    if (add?.[1]?.trim()) return { kind: 'add', title: add[1].trim().slice(0, 180) };
    const complete = value.match(/^(?:görevi tamamla|görev tamamla)\s*:\s*(.+)$/i);
    if (!complete?.[1]?.trim()) return null;
    const query = complete[1].trim().toLocaleLowerCase('tr-TR');
    const log = readCommandLog();
    const matches = Object.entries(log).flatMap(([day, row]) => row.items
      .filter((task) => !task.done && task.title.toLocaleLowerCase('tr-TR').includes(query))
      .map((task) => ({ kind: 'complete' as const, day, taskId: task.id, title: task.title })));
    if (matches.length === 1) return matches[0];
    if (!matches.length) return { kind: 'notice', text: `“${complete[1].trim()}” ile eşleşen açık bir görev bulamadım. Görev metninden bir parça yaz.` };
    const list = matches.slice(0, 5).map((match) => `• ${match.title} (${match.day.split('-').reverse().join('.')})`).join('\n');
    return { kind: 'notice', text: `${matches.length} görev eşleşiyor, hangisi olduğunu daha açık yaz:\n${list}` };
  }

  function applyPendingAction() {
    if (!pendingAction) return;
    try {
      if (pendingAction.kind === 'open') {
        if (pendingAction.external) window.open(pendingAction.href, '_blank', 'noopener,noreferrer');
        else navigate(pendingAction.href);
        setPendingAction(null);
        setMessages((current) => [...current, { role: 'model', text: pendingAction.external ? `${pendingAction.title} için yeni sekme açma isteği gönderildi. Tarayıcı engellerse açılır pencereye izin ver.` : `${pendingAction.title} açıldı.` }]);
        return;
      }
      const log = readCommandLog();
      if (pendingAction.kind === 'add') {
        const day = localDateIso();
        const row = log[day] || { items: [], note: '' };
        if (row.items.some((task) => task.title.toLocaleLowerCase('tr-TR') === pendingAction.title.toLocaleLowerCase('tr-TR'))) {
          setError('Bu görev bugün zaten kayıtlı.');
          return;
        }
        log[day] = {
          ...row,
          items: [...row.items, { id: generateId('logar'), title: pendingAction.title, label: 'Komutan Logar', url: '', done: false }],
        };
      } else {
        const row = log[pendingAction.day];
        if (!row || !row.items.some((task) => task.id === pendingAction.taskId)) {
          setError('Görev artık listede bulunmuyor. Komuta Merkezi listesini yenile.');
          setPendingAction(null);
          return;
        }
        log[pendingAction.day] = {
          ...row,
          items: row.items.map((task) => task.id === pendingAction.taskId ? { ...task, done: true } : task),
        };
      }
      localStorage.setItem(COMMAND_KEY, JSON.stringify(log));
      window.dispatchEvent(new Event('evren:command-updated'));
      const confirmation = pendingAction.kind === 'add'
        ? `“${pendingAction.title}” görevi bugünün Komuta Merkezi listesine eklendi.`
        : `“${pendingAction.title}” görevi tamamlandı olarak işaretlendi.`;
      setPendingAction(null);
      setError('');
      setMessages((current) => [...current, { role: 'model', text: confirmation }]);
    } catch {
      setError('Görev kaydedilemedi. Tarayıcı depolamasını kontrol et.');
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage();
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-8rem)] w-full max-w-4xl flex-col gap-5">
      <section className="overflow-hidden rounded-3xl border border-[#D6B782]/25 bg-gradient-to-br from-[#152638] via-[#203B4A] to-[#14212D] p-5 text-white shadow-xl sm:p-8">
        <div className="flex items-center gap-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl border border-[#E9C98E]/40 bg-[#E9C98E]/10 text-[#E9C98E]">
            <Bot className="size-8" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#E9C98E]">Dijital Evren · Merkezi yapay zekâ</p>
            <h1 className="mt-1 font-serif text-3xl font-semibold sm:text-4xl">Komutan Logar</h1>
          </div>
        </div>
        <p className="mt-5 max-w-2xl text-sm leading-6 text-slate-200 sm:text-base">
          Tek asistanın. Araştırma, öğretmenlik, matematik, edebiyat, planlama ve Dijital Evren’deki çalışmalarında yanında.
        </p>
        <div className="mt-4 flex items-center gap-2 text-xs text-[#E9C98E]">
          <Sparkles className="size-4" aria-hidden="true" />
          <span>Bir asistan, bütün evren.</span>
        </div>
      </section>

      <section className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-current/10 bg-white dark:bg-[#182533]">
        <div className="flex items-center justify-between gap-3 border-b border-current/10 px-4 py-3 sm:px-5">
          <div>
            <h2 className="font-semibold">Sohbet</h2>
            <p className="text-xs text-[#64748B] dark:text-[#AAB6C4]">Mesajların bu oturum boyunca tutulur.</p>
          </div>
          <button
            type="button"
            onClick={() => { setMessages([]); setError(''); }}
            disabled={busy || messages.length === 0}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-current/10 px-3 text-xs font-medium disabled:opacity-40"
          >
            <Trash2 className="size-4" aria-hidden="true" /> Sohbeti temizle
          </button>
        </div>

        <div className="flex-1 space-y-4 p-4 sm:p-5" aria-live="polite">
          {messages.length === 0 ? (
            <div className="mx-auto max-w-xl py-8 text-center">
              <div className="mx-auto grid size-16 place-items-center rounded-full bg-[#D6B782]/15 text-[#A98243] dark:text-[#E9C98E]">
                <Bot className="size-8" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">Emrinizdeyim demeyeceğim… Ne yapıyoruz?</h3>
              <p className="mt-2 text-sm text-[#64748B] dark:text-[#AAB6C4]">Sorunu yaz veya aşağıdaki başlangıçlardan birini seç.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {starters.map((item) => (
                  <button key={item} type="button" onClick={() => void sendMessage(item)} disabled={busy}
                    className="rounded-full border border-current/10 px-3 py-2 text-left text-xs hover:border-[#D6B782] hover:bg-[#D6B782]/10 disabled:opacity-50">
                    {item}
                  </button>
                ))}
              </div>
            </div>
          ) : messages.map((message, index) => (
            <div key={index} className={message.role === 'user' ? 'flex justify-end' : 'flex items-end justify-start gap-2'}>
              {message.role === 'model' && (
                <span className="mb-1 grid size-9 shrink-0 place-items-center rounded-xl border border-[#D6B782]/30 bg-[#D6B782]/15 text-[#A98243] dark:text-[#E9C98E]" aria-label="Komutan Logar">
                  <Bot className="size-5" aria-hidden="true" />
                </span>
              )}
              <div className={message.role === 'user'
                ? 'max-w-[88%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-[#203B4A] px-4 py-3 text-sm leading-6 text-white'
                : 'max-w-[94%] whitespace-pre-wrap break-words rounded-2xl rounded-bl-md bg-[#F1F3F5] px-4 py-3 text-sm leading-7 text-[#18212B] dark:bg-[#243545] dark:text-[#F1F3F5]'}>
                {message.role === 'model' ? renderLogarText(message.text) : message.text}
              </div>
            </div>
          ))}
          {busy && (
            <div className="flex items-center gap-2" role="status" aria-label="Komutan Logar yanıt yazıyor">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-[#D6B782]/30 bg-[#D6B782]/15 text-[#A98243] dark:text-[#E9C98E]">
                <Bot className="size-5 animate-pulse" aria-hidden="true" />
              </span>
              <span className="rounded-2xl rounded-bl-md bg-[#F1F3F5] px-4 py-3 text-sm text-[#64748B] dark:bg-[#243545] dark:text-[#AAB6C4]">
                Komutan Logar yazıyor…
                <span className="ml-1 inline-flex animate-pulse">•••</span>
              </span>
            </div>
          )}
          {pendingAction && (
            <div className="mx-auto w-full max-w-[94%] rounded-xl border border-[#B99A65]/40 bg-[#D6B782]/10 p-3 text-sm">
              <p className="font-semibold">Komuta Merkezi işlemi onay bekliyor</p>
              <p className="mt-1">{pendingAction.kind === 'add'
                ? `Bugünün listesine “${pendingAction.title}” görevi eklenecek.`
                : pendingAction.kind === 'complete'
                  ? `“${pendingAction.title}” görevi tamamlandı olarak işaretlenecek.`
                  : `${pendingAction.title} açılacak.`}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={applyPendingAction} className="min-h-10 rounded-lg bg-[#D6B782] px-4 font-semibold text-[#15212B]">Onayla ve uygula</button>
                <button type="button" onClick={() => setPendingAction(null)} className="min-h-10 rounded-lg border border-current/20 px-4">Vazgeç</button>
              </div>
            </div>
          )}
          {error && <p role="alert" className="rounded-xl border border-red-500/25 bg-red-500/5 p-3 text-sm text-red-700 dark:text-red-300">{error}</p>}
          <div ref={endRef} />
        </div>

        <form onSubmit={submit} className="border-t border-current/10 p-3 sm:p-4">
          <label htmlFor="logar-message" className="sr-only">Komutan Logar’a mesaj yaz</label>
          <div className="flex items-end gap-2 rounded-2xl border border-current/15 bg-[#F7F8F8] p-2 focus-within:border-[#B99A65] dark:bg-[#111B25]">
            <textarea id="logar-message" value={draft} onChange={(event) => setDraft(event.target.value)}
              onKeyDown={onInputKeyDown} rows={2} maxLength={12000}
              placeholder="Komutan Logar’a ne yapmak istediğini yaz…"
              className="max-h-40 min-h-12 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-[#18212B] outline-none placeholder:text-[#82909D] dark:text-white"
            />
            <button type="button" onClick={toggleListening} aria-label={listening ? 'Dinlemeyi durdur' : 'Sesli komut'} title={listening ? 'Dinlemeyi durdur' : 'Sesli komut'} className={`grid size-11 shrink-0 place-items-center rounded-xl border border-current/10 ${listening ? 'bg-red-100 text-red-700' : 'text-[#536273]'}`}>
              {listening ? <MicOff className="size-5" /> : <Mic className="size-5" />}
            </button>
            <button type="button" onClick={() => { setVoiceReplies((v) => !v); if (voiceReplies) window.speechSynthesis?.cancel(); }} aria-label={voiceReplies ? 'Sesli yanıtı kapat' : 'Sesli yanıtı aç'} title={voiceReplies ? 'Sesli yanıtı kapat' : 'Sesli yanıtı aç'} className={`grid size-11 shrink-0 place-items-center rounded-xl border border-current/10 ${voiceReplies ? 'bg-[#D6B782]/30 text-[#8C6B32]' : 'text-[#536273]'}`}>
              {voiceReplies ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
            </button>
            <button type="submit" disabled={busy || !draft.trim()} aria-label="Mesajı gönder"
              className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#D6B782] text-[#15212B] transition hover:bg-[#E6C993] disabled:cursor-not-allowed disabled:opacity-40">
              <Send className="size-5" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-2 px-1 text-[11px] text-[#64748B] dark:text-[#AAB6C4]">Enter gönderir · Shift + Enter yeni satır açar. Mikrofonla Türkçe konuşabilir, sesli yanıtı açabilirsin. Ses özellikleri tarayıcı desteği ve mikrofon iznine bağlıdır.</p>
          <p className="mt-1 px-1 text-[11px] text-[#64748B] dark:text-[#AAB6C4]">
            Komuta Merkezi görevleri yalnızca Ayarlar'da kişisel veri paylaşım izni açıksa gönderilir. Aile programı ve özel notlar paylaşılmaz. Uygulama açmak için “aç: Şiir Deryası”, görev eklemek için “görev ekle: ...”, tamamlamak için “görevi tamamla: ...” yaz; işlem onayını sen verirsin.
          </p>
        </form>
      </section>
    </main>
  );
}
);
  const mathPattern = /\$([^$\n]+)\$/g;
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = mathPattern.exec(text))) {
    if (match.index > cursor) nodes.push(text.slice(cursor, match.index));
    nodes.push(<span key={'math-' + index++} className="inline-block whitespace-nowrap">{renderMathExpression(match[1], 'm' + index)}</span>);
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}


const spokenText = (text: string) => plainText(text)
  .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, '').replace(/[*_`#•|>]/g, '');

export default function KomutanLogarPage() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>(readChat);
  const [pendingAction, setPendingAction] = useState<Exclude<PendingCommandAction, { kind: 'notice' }> | null>(null);
  const books = useAppStore((state) => state.books);
  const quotes = useAppStore((state) => state.quotes);
  const moduleRecords = useAppStore((state) => state.moduleRecords);
  const knowledgeNodes = useAppStore((state) => state.knowledgeNodes);
  const preferences = useAppStore((state) => state.preferences);
  const externalApps = useAppStore((state) => state.externalApps);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceReplies, setVoiceReplies] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  function toggleListening() {
    if (listening) { recognitionRef.current?.stop(); setListening(false); return; }
    const speechWindow = window as SpeechWindow;
    const SpeechRecognitionCtor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) { setError('Bu tarayıcı sesli komut desteği sunmuyor. Chrome ile tekrar deneyin.'); return; }
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = 'tr-TR';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) transcript += event.results[i][0].transcript;
      if (transcript) setDraft(transcript);
    };
    recognition.onerror = () => { setListening(false); setError('Ses algılanamadı. Mikrofon iznini ve bağlantıyı kontrol edin.'); };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setError('');
    setListening(true);
    try { recognition.start(); } catch { setListening(false); setError('Mikrofon başlatılamadı.'); }
  }

  function speak(text: string) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'tr-TR';
    utterance.rate = 0.96;
    window.speechSynthesis.speak(utterance);
  }
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try { sessionStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-40))); } catch { /* storage is optional */ }
  }, [messages]);

  async function sendMessage(value = draft) {
    const text = value.trim();
    if (!text || busy) return;
    // Task and open commands run on this device, so they work without the AI service.
    const command = proposeCommandAction(text);
    if (command) {
      setMessages((current) => [...current, { role: 'user', text }]);
      setDraft('');
      setError('');
      if (command.kind === 'notice') {
        setMessages((current) => [...current, { role: 'model', text: command.text }]);
        setPendingAction(null);
      } else setPendingAction(command);
      return;
    }
    if (!preferences.aiAssistantEnabled) {
      setError('Yapay zekâ asistanı ayarlardan devre dışı bırakılmış. Kullanmak için Ayarlar bölümünden izin vermelisin.');
      return;
    }
    const next = [...messages, { role: 'user' as const, text }];
    setMessages(next);
    setDraft('');
    setError('');
    setPendingAction(null);
    setBusy(true);
    try {
      const terms = text.toLocaleLowerCase('tr-TR').split(/[^\p{L}\p{N}]+/u).filter((term) => term.length > 2);
      const score = (value: unknown) => {
        const haystack = String(value || '').toLocaleLowerCase('tr-TR');
        return terms.reduce((total, term) => total + (haystack.includes(term) ? 2 : 0), 0);
      };
      const libraryItems = [
        ...(preferences.aiPermittedDomains.genel ? books.filter((book) => !book.isDemo && !book.isArchived).map((book) => ({
          type: 'book', title: book.title, author: book.author, category: book.category,
          status: book.status, progress: book.totalPages ? Math.round(book.currentPage / book.totalPages * 100) : 0,
          notes: book.notes?.slice(0, 700),
        })) : []),
        ...(preferences.aiPermittedDomains.genel ? quotes.filter((quote) => !quote.isDemo && !quote.isArchived).map((quote) => ({
          type: 'quote', title: quote.sourceTitle, author: quote.author, text: quote.text.slice(0, 900),
          page: quote.pageNumber, tags: quote.tags,
        })) : []),
        ...(preferences.aiPermittedDomains.genel ? knowledgeNodes.filter((node) => !node.isDemo && ['dijital-kutuphanem', 'alinti-defterim', 'siir-deryasi'].includes(node.sourceModule)).map((node) => ({
          type: 'knowledge_node', title: node.title, summary: node.summary.slice(0, 700),
          sourceModule: node.sourceModule, tags: node.tags,
        })) : []),
        ...(preferences.aiPermittedDomains.genel ? moduleRecords.filter((record) => record.moduleId === 'siir-deryasi' &&
          !record.isDemo && !record.isArchived && record.privacyDomain === 'genel' &&
          (record.payload as { isPersonal?: boolean })?.isPersonal !== true)
          .map((record) => {
            const payload = record.payload as { poetName?: string; lines?: string; theme?: string; notes?: string };
            return { type: 'poem', title: record.title, poet: payload.poetName || record.subtitle,
              theme: payload.theme, text: (payload.lines || '').slice(0, 1800), notes: payload.notes?.slice(0, 400) };
          }) : []),
      ];
      const libraryContext = libraryItems
        .map((item) => ({ item, relevance: score(JSON.stringify(item)) }))
        .sort((a, b) => b.relevance - a.relevance)
        .slice(0, 35)
        .map(({ item }) => item);
      const commandContext = preferences.aiPermittedDomains.kisisel
        ? (() => {
            const log = readCommandLog();
            const today = localDateIso();
            const prayerLedger = (() => {
              try { return JSON.parse(localStorage.getItem('evren.farz-qaza.v1') || '{"days":{},"qaza":[]}') as {
                days?: Record<string, Record<string, boolean>>;
                qaza?: Array<{ date: string; prayer: string; completed: boolean }>;
              }; } catch { return { days: {}, qaza: [] }; }
            })();
            const routines = readRoutines();
            return Array.from({ length: 31 }, (_, index) => {
              const dayDate = new Date(today + 'T12:00:00');
              dayDate.setDate(dayDate.getDate() - index);
              const day = localDateIso(dayDate);
              const row = log[day];
              const tasks = (row?.items || []).map(({ title, label, done }) => ({ title, label, done }));
              const prayerNames = ['Sabah', 'Öğle', 'İkindi', 'Akşam', 'Yatsı'];
              const prayerChecks = prayerLedger.days?.[day];
              if (prayerChecks) prayerNames.forEach(prayer => tasks.push({
                title: prayer + ' namazı', label: 'Farz namaz', done: !!prayerChecks[prayer],
              }));
              const dueRoutines = routines.filter(routine => routine.days.includes((new Date(day + 'T12:00:00').getDay() + 6) % 7));
              dueRoutines.forEach(routine => {
                const existing = tasks.some(task => task.title === routine.title);
                if (!existing) tasks.push({ title: routine.title, label: 'Tekrarlayan görev', done: !!row?.items.some(task => task.id === routine.id && task.done) });
              });
              if (index === 0 && prayerLedger.qaza?.length) {
                const pending = prayerLedger.qaza.filter(item => !item.completed);
                if (pending.length > 20) tasks.push({ title: 'Toplam ' + pending.length + ' bekleyen kaza (en yeni 20 tanesi listeli)', label: 'Bekleyen kaza', done: false });
                pending.slice(-20).forEach(item => {
                  tasks.push({ title: item.prayer + ' kaza namazı (' + item.date + ')', label: 'Bekleyen kaza', done: false });
                });
              }
              return tasks.length ? { day, items: tasks } : null;
            }).filter((entry): entry is NonNullable<typeof entry> => entry !== null);
          })()
        : [];
      const wantsIntegrationAudit = /(?:uygulama(?:ları)?|bağlantı|sistem).*(?:kontrol|denetle|durum|çalışıyor)/i.test(text);
      const integrationContext = wantsIntegrationAudit
        ? await checkIntegrationHealth(Object.keys(INDEPENDENT_APPLICATIONS))
        : [];
      const applicationContext = externalApps.slice(0, 40).map((app) => ({
        appId: app.appId,
        method: app.method,
        status: app.status,
        disabled: Boolean(app.disabled),
        lastSyncAt: app.lastSyncAt || null,
        lastTestAt: app.lastTestAt || null,
        lastTestMessage: app.lastTestMessage?.slice(0, 160) || null,
      }));
      const response = await requestAssistant({
        message: text,
        history: messages.slice(-12).map((m) => ({ role: m.role, text: m.text.slice(0, 6000) })),
        libraryContext,
        commandContext,
        integrationContext,
        applicationContext,
      });
      const payload = await response.json() as { reply?: string; text?: string; error?: string };
      if (!response.ok) throw new Error(payload.error || 'Komutan Logar şu anda yanıt veremiyor.');
      const reply = payload.reply || payload.text;
      if (!reply) throw new Error('Asistan boş yanıt döndürdü. Yeniden deneyin.');
      setMessages((current) => [...current, { role: 'model', text: reply }]);
      if (voiceReplies) speak(spokenText(reply));
      window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 50);
    } catch (cause) {
      setMessages(messages);
      setDraft(text);
      setError(cause instanceof Error ? cause.message : 'Bağlantı kurulamadı. Lütfen tekrar deneyin.');
    } finally {
      setBusy(false);
    }
  }

  function proposeCommandAction(value: string): PendingCommandAction | null {
    const open = value.match(/^(?:uygulama aç|modül aç|bölüm aç|aç)\s*:\s*(.+)$/i);
    if (open?.[1]?.trim()) {
      const query = open[1].trim().toLocaleLowerCase('tr-TR');
      const module = MODULES.find((item) => item.name.toLocaleLowerCase('tr-TR') === query);
      if (module) return { kind: 'open', href: module.route, external: false, title: module.name };
      const app = applications.find((item) => item.name.toLocaleLowerCase('tr-TR') === query);
      const href = app ? INDEPENDENT_APPLICATIONS[app.appId] : undefined;
      if (app && href) return { kind: 'open', href, external: true, title: app.name };
      return null;
    }
    const add = value.match(/^(?:görev ekle|görev oluştur)\s*:\s*(.+)$/i);
    if (add?.[1]?.trim()) return { kind: 'add', title: add[1].trim().slice(0, 180) };
    const complete = value.match(/^(?:görevi tamamla|görev tamamla)\s*:\s*(.+)$/i);
    if (!complete?.[1]?.trim()) return null;
    const query = complete[1].trim().toLocaleLowerCase('tr-TR');
    const log = readCommandLog();
    const matches = Object.entries(log).flatMap(([day, row]) => row.items
      .filter((task) => !task.done && task.title.toLocaleLowerCase('tr-TR').includes(query))
      .map((task) => ({ kind: 'complete' as const, day, taskId: task.id, title: task.title })));
    if (matches.length === 1) return matches[0];
    if (!matches.length) return { kind: 'notice', text: `“${complete[1].trim()}” ile eşleşen açık bir görev bulamadım. Görev metninden bir parça yaz.` };
    const list = matches.slice(0, 5).map((match) => `• ${match.title} (${match.day.split('-').reverse().join('.')})`).join('\n');
    return { kind: 'notice', text: `${matches.length} görev eşleşiyor, hangisi olduğunu daha açık yaz:\n${list}` };
  }

  function applyPendingAction() {
    if (!pendingAction) return;
    try {
      if (pendingAction.kind === 'open') {
        if (pendingAction.external) window.open(pendingAction.href, '_blank', 'noopener,noreferrer');
        else navigate(pendingAction.href);
        setPendingAction(null);
        setMessages((current) => [...current, { role: 'model', text: pendingAction.external ? `${pendingAction.title} için yeni sekme açma isteği gönderildi. Tarayıcı engellerse açılır pencereye izin ver.` : `${pendingAction.title} açıldı.` }]);
        return;
      }
      const log = readCommandLog();
      if (pendingAction.kind === 'add') {
        const day = localDateIso();
        const row = log[day] || { items: [], note: '' };
        if (row.items.some((task) => task.title.toLocaleLowerCase('tr-TR') === pendingAction.title.toLocaleLowerCase('tr-TR'))) {
          setError('Bu görev bugün zaten kayıtlı.');
          return;
        }
        log[day] = {
          ...row,
          items: [...row.items, { id: generateId('logar'), title: pendingAction.title, label: 'Komutan Logar', url: '', done: false }],
        };
      } else {
        const row = log[pendingAction.day];
        if (!row || !row.items.some((task) => task.id === pendingAction.taskId)) {
          setError('Görev artık listede bulunmuyor. Komuta Merkezi listesini yenile.');
          setPendingAction(null);
          return;
        }
        log[pendingAction.day] = {
          ...row,
          items: row.items.map((task) => task.id === pendingAction.taskId ? { ...task, done: true } : task),
        };
      }
      localStorage.setItem(COMMAND_KEY, JSON.stringify(log));
      window.dispatchEvent(new Event('evren:command-updated'));
      const confirmation = pendingAction.kind === 'add'
        ? `“${pendingAction.title}” görevi bugünün Komuta Merkezi listesine eklendi.`
        : `“${pendingAction.title}” görevi tamamlandı olarak işaretlendi.`;
      setPendingAction(null);
      setError('');
      setMessages((current) => [...current, { role: 'model', text: confirmation }]);
    } catch {
      setError('Görev kaydedilemedi. Tarayıcı depolamasını kontrol et.');
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage();
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-8rem)] w-full max-w-4xl flex-col gap-5">
      <section className="overflow-hidden rounded-3xl border border-[#D6B782]/25 bg-gradient-to-br from-[#152638] via-[#203B4A] to-[#14212D] p-5 text-white shadow-xl sm:p-8">
        <div className="flex items-center gap-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl border border-[#E9C98E]/40 bg-[#E9C98E]/10 text-[#E9C98E]">
            <Bot className="size-8" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#E9C98E]">Dijital Evren · Merkezi yapay zekâ</p>
            <h1 className="mt-1 font-serif text-3xl font-semibold sm:text-4xl">Komutan Logar</h1>
          </div>
        </div>
        <p className="mt-5 max-w-2xl text-sm leading-6 text-slate-200 sm:text-base">
          Tek asistanın. Araştırma, öğretmenlik, matematik, edebiyat, planlama ve Dijital Evren’deki çalışmalarında yanında.
        </p>
        <div className="mt-4 flex items-center gap-2 text-xs text-[#E9C98E]">
          <Sparkles className="size-4" aria-hidden="true" />
          <span>Bir asistan, bütün evren.</span>
        </div>
      </section>

      <section className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-current/10 bg-white dark:bg-[#182533]">
        <div className="flex items-center justify-between gap-3 border-b border-current/10 px-4 py-3 sm:px-5">
          <div>
            <h2 className="font-semibold">Sohbet</h2>
            <p className="text-xs text-[#64748B] dark:text-[#AAB6C4]">Mesajların bu oturum boyunca tutulur.</p>
          </div>
          <button
            type="button"
            onClick={() => { setMessages([]); setError(''); }}
            disabled={busy || messages.length === 0}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-current/10 px-3 text-xs font-medium disabled:opacity-40"
          >
            <Trash2 className="size-4" aria-hidden="true" /> Sohbeti temizle
          </button>
        </div>

        <div className="flex-1 space-y-4 p-4 sm:p-5" aria-live="polite">
          {messages.length === 0 ? (
            <div className="mx-auto max-w-xl py-8 text-center">
              <div className="mx-auto grid size-16 place-items-center rounded-full bg-[#D6B782]/15 text-[#A98243] dark:text-[#E9C98E]">
                <Bot className="size-8" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">Emrinizdeyim demeyeceğim… Ne yapıyoruz?</h3>
              <p className="mt-2 text-sm text-[#64748B] dark:text-[#AAB6C4]">Sorunu yaz veya aşağıdaki başlangıçlardan birini seç.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {starters.map((item) => (
                  <button key={item} type="button" onClick={() => void sendMessage(item)} disabled={busy}
                    className="rounded-full border border-current/10 px-3 py-2 text-left text-xs hover:border-[#D6B782] hover:bg-[#D6B782]/10 disabled:opacity-50">
                    {item}
                  </button>
                ))}
              </div>
            </div>
          ) : messages.map((message, index) => (
            <div key={index} className={message.role === 'user' ? 'flex justify-end' : 'flex items-end justify-start gap-2'}>
              {message.role === 'model' && (
                <span className="mb-1 grid size-9 shrink-0 place-items-center rounded-xl border border-[#D6B782]/30 bg-[#D6B782]/15 text-[#A98243] dark:text-[#E9C98E]" aria-label="Komutan Logar">
                  <Bot className="size-5" aria-hidden="true" />
                </span>
              )}
              <div className={message.role === 'user'
                ? 'max-w-[88%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-[#203B4A] px-4 py-3 text-sm leading-6 text-white'
                : 'max-w-[94%] whitespace-pre-wrap break-words rounded-2xl rounded-bl-md bg-[#F1F3F5] px-4 py-3 text-sm leading-7 text-[#18212B] dark:bg-[#243545] dark:text-[#F1F3F5]'}>
                {message.role === 'model' ? plainText(message.text) : message.text}
              </div>
            </div>
          ))}
          {busy && (
            <div className="flex items-center gap-2" role="status" aria-label="Komutan Logar yanıt yazıyor">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-[#D6B782]/30 bg-[#D6B782]/15 text-[#A98243] dark:text-[#E9C98E]">
                <Bot className="size-5 animate-pulse" aria-hidden="true" />
              </span>
              <span className="rounded-2xl rounded-bl-md bg-[#F1F3F5] px-4 py-3 text-sm text-[#64748B] dark:bg-[#243545] dark:text-[#AAB6C4]">
                Komutan Logar yazıyor…
                <span className="ml-1 inline-flex animate-pulse">•••</span>
              </span>
            </div>
          )}
          {pendingAction && (
            <div className="mx-auto w-full max-w-[94%] rounded-xl border border-[#B99A65]/40 bg-[#D6B782]/10 p-3 text-sm">
              <p className="font-semibold">Komuta Merkezi işlemi onay bekliyor</p>
              <p className="mt-1">{pendingAction.kind === 'add'
                ? `Bugünün listesine “${pendingAction.title}” görevi eklenecek.`
                : pendingAction.kind === 'complete'
                  ? `“${pendingAction.title}” görevi tamamlandı olarak işaretlenecek.`
                  : `${pendingAction.title} açılacak.`}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={applyPendingAction} className="min-h-10 rounded-lg bg-[#D6B782] px-4 font-semibold text-[#15212B]">Onayla ve uygula</button>
                <button type="button" onClick={() => setPendingAction(null)} className="min-h-10 rounded-lg border border-current/20 px-4">Vazgeç</button>
              </div>
            </div>
          )}
          {error && <p role="alert" className="rounded-xl border border-red-500/25 bg-red-500/5 p-3 text-sm text-red-700 dark:text-red-300">{error}</p>}
          <div ref={endRef} />
        </div>

        <form onSubmit={submit} className="border-t border-current/10 p-3 sm:p-4">
          <label htmlFor="logar-message" className="sr-only">Komutan Logar’a mesaj yaz</label>
          <div className="flex items-end gap-2 rounded-2xl border border-current/15 bg-[#F7F8F8] p-2 focus-within:border-[#B99A65] dark:bg-[#111B25]">
            <textarea id="logar-message" value={draft} onChange={(event) => setDraft(event.target.value)}
              onKeyDown={onInputKeyDown} rows={2} maxLength={12000}
              placeholder="Komutan Logar’a ne yapmak istediğini yaz…"
              className="max-h-40 min-h-12 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-[#18212B] outline-none placeholder:text-[#82909D] dark:text-white"
            />
            <button type="button" onClick={toggleListening} aria-label={listening ? 'Dinlemeyi durdur' : 'Sesli komut'} title={listening ? 'Dinlemeyi durdur' : 'Sesli komut'} className={`grid size-11 shrink-0 place-items-center rounded-xl border border-current/10 ${listening ? 'bg-red-100 text-red-700' : 'text-[#536273]'}`}>
              {listening ? <MicOff className="size-5" /> : <Mic className="size-5" />}
            </button>
            <button type="button" onClick={() => { setVoiceReplies((v) => !v); if (voiceReplies) window.speechSynthesis?.cancel(); }} aria-label={voiceReplies ? 'Sesli yanıtı kapat' : 'Sesli yanıtı aç'} title={voiceReplies ? 'Sesli yanıtı kapat' : 'Sesli yanıtı aç'} className={`grid size-11 shrink-0 place-items-center rounded-xl border border-current/10 ${voiceReplies ? 'bg-[#D6B782]/30 text-[#8C6B32]' : 'text-[#536273]'}`}>
              {voiceReplies ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
            </button>
            <button type="submit" disabled={busy || !draft.trim()} aria-label="Mesajı gönder"
              className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#D6B782] text-[#15212B] transition hover:bg-[#E6C993] disabled:cursor-not-allowed disabled:opacity-40">
              <Send className="size-5" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-2 px-1 text-[11px] text-[#64748B] dark:text-[#AAB6C4]">Enter gönderir · Shift + Enter yeni satır açar. Mikrofonla Türkçe konuşabilir, sesli yanıtı açabilirsin. Ses özellikleri tarayıcı desteği ve mikrofon iznine bağlıdır.</p>
          <p className="mt-1 px-1 text-[11px] text-[#64748B] dark:text-[#AAB6C4]">
            Komuta Merkezi görevleri yalnızca Ayarlar'da kişisel veri paylaşım izni açıksa gönderilir. Aile programı ve özel notlar paylaşılmaz. Uygulama açmak için “aç: Şiir Deryası”, görev eklemek için “görev ekle: ...”, tamamlamak için “görevi tamamla: ...” yaz; işlem onayını sen verirsin.
          </p>
        </form>
      </section>
    </main>
  );
}
