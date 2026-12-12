import { activeTasks } from './tally';
import { parseSummary, TEK_KEY, type History, type Summary } from './tekamul';

export const COMMAND_KEY = 'evren.ajanda.v1';
export const COMMAND_FORMAT = 'evren-komuta-v1';
export const MAX_COMMAND_BYTES = 10 * 1024 * 1024;

export type Task = { id: string; title: string; label: string; url: string; done: boolean };
export type Log = Record<string, { items: Task[]; note: string; excluded?: string[] }>;

const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;
function dayValid(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day + 'T00:00:00Z');
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === day;
}
function taskValid(v: unknown): v is Task {
  return object(v) && str(v.id, 500) && !!v.id && str(v.title, 4000) &&
    str(v.label, 400) && str(v.url, 2400) && typeof v.done === 'boolean' &&
    (!v.url || /^https?:\/\/[^\s]+$/i.test(v.url) || /^\/(?![\/\\])[^\\\s]*$/.test(v.url));
}
function validLog(v: unknown): Log {
  if (!object(v)) throw new Error('Geçersiz çetele.');
  const result: Log = {};
  for (const [day, row] of Object.entries(v)) {
    if (!dayValid(day) || !object(row) || !Array.isArray(row.items) ||
        !row.items.every(taskValid) || !str(row.note, 20000) ||
        (row.excluded !== undefined && (!Array.isArray(row.excluded) || !row.excluded.every(x => str(x, 500)))) ||
        new Set(row.items.map(t => t.id)).size !== row.items.length) throw new Error('Geçersiz çetele günü.');
    result[day] = {
      note: row.note,
      items: activeTasks(row.items).map(({ id, title, label, url, done }) => ({ id, title, label, url, done })),
      ...(Array.isArray(row.excluded) ? { excluded: row.excluded.slice() } : {}),
    };
  }
  return result;
}
function validHistory(v: unknown): History {
  if (!object(v)) throw new Error('Geçersiz Tekâmül özeti.');
  const result: History = {};
  for (const [day, row] of Object.entries(v)) {
    if (!dayValid(day) || !object(row) || typeof row.include !== 'boolean' ||
        typeof row.saved !== 'number' || !Number.isFinite(row.saved) ||
        row.saved < 0 || row.saved > 8.64e15) throw new Error('Geçersiz Tekâmül günü.');
    const item = parseSummary(row, day);
    if (!item) throw new Error('Geçersiz Tekâmül sayacı.');
    result[day] = { ...item, include: row.include, saved: row.saved };
  }
  return result;
}
export function readCommandLog(): Log {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(COMMAND_KEY) || '{}');
    if (!object(raw)) return {};
    return Object.fromEntries(Object.entries(raw).flatMap(([day, row]) =>
      dayValid(day) && object(row) && Array.isArray(row.items)
        ? [[day, { ...row, items: activeTasks(row.items.filter(taskValid)), note: typeof row.note === 'string' ? row.note : '' }]]
        : [])) as Log;
  } catch { return {}; }
}
export function parseCommandBackup(text: string): { log: Log; tek: History } {
  if (new TextEncoder().encode(text).length > MAX_COMMAND_BYTES) throw new Error('Dosya 10 MB sınırını aşıyor.');
  const data: unknown = JSON.parse(text);
  if (object(data) && data.format === COMMAND_FORMAT)
    return { log: validLog(data.log), tek: validHistory(data.tek) };
  return { log: validLog(data), tek: {} }; // Earlier “Tüm günleri indir” exports.
}
export function mergeCommandBackup(current: { log: Log; tek: History }, incoming: { log: Log; tek: History }) {
  const log = { ...current.log };
  for (const [day, row] of Object.entries(incoming.log)) {
    const before = log[day];
    const existing = new Set(before?.items.map(t => t.id));
    const excluded = new Set(before?.excluded || []);
    log[day] = !before ? row : {
      ...before,
      note: before.note || row.note,
      items: [...before.items, ...row.items.filter(t => !existing.has(t.id) && !excluded.has(t.id))],
    };
  }
  return { log, tek: { ...incoming.tek, ...current.tek } };
}
export function persistCommandBackup(data: { log: Log; tek: Record<string, Summary> }, storage: Pick<Storage,'getItem'|'setItem'|'removeItem'> = localStorage) {
  const previous = storage.getItem(COMMAND_KEY);
  const oldTek = storage.getItem(TEK_KEY);
  const nextLog = JSON.stringify(data.log);
  const nextTek = JSON.stringify(data.tek);
  if (previous !== nextLog) storage.setItem(COMMAND_KEY, nextLog);
  try {
    if (oldTek !== nextTek) storage.setItem(TEK_KEY, nextTek);
  } catch (error) {
    if (previous !== nextLog) {
      if (previous === null) storage.removeItem(COMMAND_KEY);
      else storage.setItem(COMMAND_KEY, previous);
    }
    throw error;
  }
}
