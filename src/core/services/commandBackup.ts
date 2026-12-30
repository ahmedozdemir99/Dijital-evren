import { mergeSunnah, parseSunnah, readSunnah, SUNNAH_EVENT, SUNNAH_KEY, type SunnahState } from './sunnah';
import { PRAYER_RESTORE_EVENT } from './prayerLedger';
import { readStoredLedger } from './prayerLedger';
import { TEK_EVENT } from './tekamul';
import { readTek } from './tekamul';
import { activeTasks } from './tally';
import { PRAYER_LEDGER_KEY, mergeLedgers, parseLedger, type PrayerLedger } from './prayerLedger';
import { parseSummary, TEK_KEY, type History, type Summary } from './tekamul';

export const COMMAND_KEY = 'evren.ajanda.v1';
export const COMMAND_FORMAT = 'evren-komuta-v1';
export const PROGRAM_KEY = 'evren.program.v1';
export const EZBER_KEY = 'evren.ezber.v1';
export type Program = Record<string, string[]>;
export type Ezber = Record<string, string>;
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
function validProgram(v: unknown): Program {
  if (!object(v) || !Object.entries(v).every(([day, list]) =>
    dayValid(day) && Array.isArray(list) && list.length <= 100 && list.every(x => str(x, 200))))
    throw new Error('Geçersiz günlük program kaydı.');
  return v as Program;
}
function validEzber(v: unknown): Ezber {
  if (!object(v) || !Object.entries(v).every(([name, status]) => name.length <= 90 && str(status, 40)))
    throw new Error('Geçersiz ezber kaydı.');
  return v as Ezber;
}
export function readProgramData(): { program: Program; ezber: Ezber } {
  const read = <T,>(key: string, valid: (v: unknown) => T, empty: T) => {
    try { return valid(JSON.parse(localStorage.getItem(key) || '{}')); } catch { return empty; }
  };
  return { program: read(PROGRAM_KEY, validProgram, {}), ezber: read(EZBER_KEY, validEzber, {}) };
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
export type Notes = Record<string, { checked: string[]; reflection: string }>;
const NOTES_KEY = 'evren.propheticPath.daily.v1';
function validNotes(v: unknown): Notes {
  if (!object(v) || !Object.values(v).every(row => object(row) && Array.isArray(row.checked) && typeof row.reflection === 'string'))
    throw new Error('Geçersiz muhasebe notu.');
  return v as Notes;
}
function readNotes(): Notes {
  try { return validNotes(JSON.parse(localStorage.getItem(NOTES_KEY) || '{}')); } catch { return {}; }
}
export type Plan = { text: string; checks: string[] };
export type CommandData = { log: Log; tek: History; prayers?: PrayerLedger; program?: Program; ezber?: Ezber; ezberTime?: Record<string, number>; plan?: Plan; sunnah?: SunnahState; notes?: Notes };
const PLAN_KEY = 'evren.localWeeklyPlan.v1';
const PLAN_CHECKS_KEY = 'evren.localPlanChecks.v1';
const EZBER_TIME_KEY = 'evren.ezber.zaman.v1';
function validTimes(v: unknown): Record<string, number> {
  if (!object(v) || !Object.values(v).every(time => Number.isFinite(time))) throw new Error('Geçersiz ezber zamanı.');
  return v as Record<string, number>;
}
function validPlan(v: unknown): Plan {
  if (!object(v) || typeof v.text !== 'string' || !Array.isArray(v.checks) || !v.checks.every(x => typeof x === 'string'))
    throw new Error('Geçersiz haftalık program.');
  return { text: v.text, checks: v.checks as string[] };
}
/** The family plan and the times of dua marks, which the backup carries too. */
export function readPlanData(): { ezberTime: Record<string, number>; plan: Plan } {
  let ezberTime: Record<string, number> = {};
  let plan: Plan = { text: '', checks: [] };
  try { ezberTime = validTimes(JSON.parse(localStorage.getItem(EZBER_TIME_KEY) || '{}')); } catch { /* none */ }
  try {
    plan = validPlan({ text: localStorage.getItem(PLAN_KEY) || '', checks: JSON.parse(localStorage.getItem(PLAN_CHECKS_KEY) || '[]') });
  } catch { /* none */ }
  return { ezberTime, plan };
}
export function parseCommandBackup(text: string): CommandData {
  if (new TextEncoder().encode(text).length > MAX_COMMAND_BYTES) throw new Error('Dosya 10 MB sınırını aşıyor.');
  const data: unknown = JSON.parse(text);
  if (object(data) && data.format === COMMAND_FORMAT)
    return { log: validLog(data.log), tek: validHistory(data.tek),
      ...(data.prayers ? { prayers: parseLedger(data.prayers) } : {}),
      ...(data.program ? { program: validProgram(data.program) } : {}),
      ...(data.ezber ? { ezber: validEzber(data.ezber) } : {}),
      ...(data.ezberTime ? { ezberTime: validTimes(data.ezberTime) } : {}),
      ...(data.plan ? { plan: validPlan(data.plan) } : {}),
      ...(data.sunnah ? { sunnah: parseSunnah(data.sunnah) } : {}),
      ...(data.notes ? { notes: validNotes(data.notes) } : {}) };
  return { log: validLog(data), tek: {} }; // Earlier “Tüm günleri indir” exports.
}
export function mergeCommandBackup(current: CommandData, incoming: CommandData): CommandData {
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
  const prayers = current.prayers && incoming.prayers
    ? mergeLedgers(current.prayers, incoming.prayers) : current.prayers ?? incoming.prayers;
  const program: Program = { ...current.program };
  for (const [day, list] of Object.entries(incoming.program ?? {}))
    program[day] = [...new Set([...(program[day] ?? []), ...list])];
  // The newer dua mark wins; without times the one already here stays.
  const ezber = { ...incoming.ezber, ...current.ezber };
  const ezberTime = { ...incoming.ezberTime, ...current.ezberTime };
  for (const [name, status] of Object.entries(incoming.ezber ?? {})) {
    const time = incoming.ezberTime?.[name] ?? 0;
    if (time > (current.ezberTime?.[name] ?? (current.ezber?.[name] ? 1 : 0))) { ezber[name] = status; ezberTime[name] = time; }
  }
  const plan = current.plan?.text ? current.plan : incoming.plan?.text ? incoming.plan : undefined;
  return { log, tek: { ...incoming.tek, ...current.tek }, ...(prayers ? { prayers } : {}),
    ...(current.program || incoming.program ? { program } : {}),
    ...(current.ezber || incoming.ezber ? { ezber } : {}),
    ...(current.ezberTime || incoming.ezberTime ? { ezberTime } : {}),
    ...(plan ? { plan } : {}),
    ...(current.sunnah || incoming.sunnah ? { sunnah: mergeSunnah(current.sunnah ?? { days: {}, hadith: [] }, incoming.sunnah ?? { days: {}, hadith: [] }) } : {}),
    // A note written here stays; the backup only fills days without one.
    ...(current.notes || incoming.notes ? { notes: { ...incoming.notes, ...Object.fromEntries(Object.entries(current.notes ?? {}).filter(([day, row]) => row.reflection || !incoming.notes?.[day])) } } : {}) };
}
export function persistCommandBackup(data: { log: Log; tek: Record<string, Summary>; prayers?: PrayerLedger; program?: Program; ezber?: Ezber; ezberTime?: Record<string, number>; plan?: Plan; sunnah?: SunnahState; notes?: Notes }, storage: Pick<Storage,'getItem'|'setItem'|'removeItem'> = localStorage) {
  const writes: [string, string][] = [[COMMAND_KEY, JSON.stringify(data.log)], [TEK_KEY, JSON.stringify(data.tek)]];
  if (data.prayers) writes.push([PRAYER_LEDGER_KEY, JSON.stringify(data.prayers)]);
  if (data.program) writes.push([PROGRAM_KEY, JSON.stringify(data.program)]);
  if (data.ezber) writes.push([EZBER_KEY, JSON.stringify(data.ezber)]);
  if (data.sunnah) writes.push([SUNNAH_KEY, JSON.stringify(data.sunnah)]);
  if (data.notes) writes.push([NOTES_KEY, JSON.stringify(data.notes)]);
  if (data.ezberTime) writes.push([EZBER_TIME_KEY, JSON.stringify(data.ezberTime)]);
  if (data.plan) writes.push([PLAN_KEY, data.plan.text], [PLAN_CHECKS_KEY, JSON.stringify(data.plan.checks)]);
  const done: [string, string | null][] = [];
  try {
    for (const [key, next] of writes) {
      const previous = storage.getItem(key);
      if (previous === next) continue;
      storage.setItem(key, next);
      done.push([key, previous]);
    }
  } catch (error) {
    for (const [key, previous] of done.reverse()) {
      if (previous === null) storage.removeItem(key);
      else storage.setItem(key, previous);
    }
    throw error;
  }
}

/** Everything Komuta Merkezi keeps on this device. */
export function collectCommand() {
  return { format: COMMAND_FORMAT, log: readCommandLog(), tek: readTek(), prayers: readStoredLedger() ?? undefined, ...readProgramData(), ...readPlanData(), sunnah: readSunnah(), notes: readNotes() };
}
export function parseCommandData(value: unknown) {
  return parseCommandBackup(JSON.stringify(value));
}
/** Adds restored records to the ones here; nothing on the device is removed. */
export function restoreCommand(incoming: CommandData) {
  persistCommandBackup(mergeCommandBackup(collectCommand(), incoming));
  for (const name of [TEK_EVENT, PRAYER_RESTORE_EVENT, 'evren-ezber', 'evren-program', SUNNAH_EVENT]) window.dispatchEvent(new Event(name));
}
