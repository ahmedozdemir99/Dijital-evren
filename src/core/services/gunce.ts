import { mergeReading, safeLibrary, type LibraryReading } from './gunceLibrary';
export const GUNCE_KEY = 'evrenim.gunce.v1';
export type Kind = 'ezber' | 'tesbih' | 'kitap';
export type Plan = { id: string; kind: Kind; title: string; goal: number; archived?: boolean };
export type DayLog = { values: Record<string, number>; checks: Partial<Record<'poem' | 'game' | 'growth' | 'esma1' | 'esma2' | 'mihrap', boolean>>; hatim?: number };
export type Journal = { plans: Plan[]; days: Record<string, DayLog>; library?: LibraryReading };

const calendar = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' });
export function gunceToday(date = new Date()) {
  const parts = calendar.formatToParts(date);
  return ['year', 'month', 'day'].map(key => parts.find(p => p.type === key)?.value).join('-');
}
export const gunceDayLabel = (day: string) => new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', dateStyle: 'full' }).format(new Date(day + 'T00:00:00Z'));
export const moveDay = (day: string, offset: number) => new Date(Date.parse(day + 'T00:00:00Z') + offset * 86400000).toISOString().slice(0, 10);
const games = [
  ['chess','Satranç'],['mangala','Mangala'],['dama','Türk Daması'],['dokuz-tas','Dokuz Taş'],
  ['nim','Nim'],['reversi','Reversi'],['uc-tas','Üç Taş'],['nokta-kutu','Nokta ve Kutu'],
  ['orbit','Döner Sıra'],['path','Yol Yarışı'],['sudoku','Sudoku'],['kendoku','Kendoku'],
  ['apartman','Apartmanlar'],['rebus','Resfebe'],
] as const;
const prompts = [
  'Gün sonunda, sabırla karşıladığın bir anı hatırla.',
  'Bugün birine, sözünü kesmeden dinlemek için zaman ayır.',
  'Söz verdiğin küçük bir işi bugün tamamla.',
  'Bugün şükrettiğin bir şeyi akşam kendine hatırlat.',
  'Ertelediğin bir iyiliğe bugün küçük bir adımla başla.',
  'Bir karar vermeden önce kendine düşünmek için bir dakika ver.',
  'Bugün birine, yaptığı somut bir şey için teşekkür et.',
];
function rotate(day: string, size: number) {
  const n = Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000);
  return ((n % size) + size) % size;
}
export function gunceGame(day: string) {
  const [id, title] = games[rotate(day, games.length)];
  return { title, path: id === 'chess' ? '?satranc=oyna' : '?oyun=' + id };
}
export const growthPrompt = (day: string) => prompts[rotate(day, prompts.length)];

export const emptyJournal = (): Journal => ({ plans: [], days: {} });
export const emptyDay = (): DayLog => ({ values: {}, checks: {} });
export function journalHatim(journal: Journal, day: string): number | undefined {
  return Object.entries(journal.days).filter(([date, log]) => date <= day && log.hatim !== undefined)
    .sort(([a], [b]) => b.localeCompare(a))[0]?.[1].hatim;
}
const safeId = (key: string) => /^[0-9a-f-]{36}$/.test(key);
const isNumber = (v: unknown, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max;
const record = (v: unknown): v is Record<string, unknown> => Boolean(v && typeof v === 'object' && !Array.isArray(v));
const validDay = (s: string) => /^20\d\d-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
export function readJournal(raw: string): Journal {
  if (raw.length > 1_000_000) throw Error('Günce yedeği çok büyük.');
  const input = JSON.parse(raw);
  if (input?.version !== 1 || input?.type !== 'evrenim-gunce' || !Array.isArray(input.plans) || input.plans.length > 100 || !record(input.days) || Object.keys(input.days).length > 40000) throw Error('Bu, geçerli bir Günce dosyası değil.');
  const ids = new Set<string>();
  const plans: Plan[] = input.plans.map((p: Plan) => {
    if (!p || typeof p.id !== 'string' || !safeId(p.id) || ids.has(p.id) || !['ezber','tesbih','kitap'].includes(p.kind) ||
      typeof p.title !== 'string' || !p.title.trim() || p.title.length > 100 || !isNumber(p.goal, 9999) || (p.kind === 'tesbih' && !p.goal)) throw Error('Geçersiz Günce hedefi.');
    ids.add(p.id);
    return {id:p.id, kind:p.kind, title:p.title.trim(), goal:p.goal, ...(p.archived === true ? {archived:true} : {})};
  });
  const days: Journal['days'] = {};
  for (const [date, row] of Object.entries(input.days)) {
    if (!validDay(date) || !record(row) || !record(row.values) || !record(row.checks)) throw Error('Geçersiz Günce günü.');
    const values: DayLog['values'] = {};
    for (const [key, value] of Object.entries(row.values)) {
      if (!safeId(key) || !isNumber(value, 99999)) throw Error('Geçersiz ilerleme.');
      values[key] = value;
    }
    const checks: DayLog['checks'] = {};
    for (const k of ['poem','game','growth','esma1','esma2','mihrap'] as const) {
      if (row.checks[k] === undefined) continue;
      if (typeof row.checks[k] !== 'boolean') throw Error('Geçersiz işaret.');
      checks[k] = row.checks[k];
    }
    if (row.hatim !== undefined && !isNumber(row.hatim, 30)) throw Error('Hatim 0–30 cüz aralığında olmalı.');
    days[date] = {values, checks, ...(row.hatim !== undefined ? {hatim:row.hatim} : {})};
  }
  return {plans, days, ...(input.library!==undefined ? {library:safeLibrary(input.library)} : {})};
}
export const serializeJournal = (journal: Journal) => JSON.stringify({type:'evrenim-gunce', version:1, ...journal});
export function mergeJournal(current: Journal, backup: Journal): Journal {
  const ids = new Set(current.plans.map(p => p.id));
  const days = {...backup.days};
  for (const [key, row] of Object.entries(current.days)) {
    const old = days[key] ?? emptyDay();
    days[key] = {...old,...row, values:{...old.values,...row.values}, checks:{...old.checks,...row.checks}};
  }
  return readJournal(serializeJournal({plans:[...current.plans,...backup.plans.filter(p=>!ids.has(p.id))], days, library:mergeReading(backup.library,current.library)}));
}
