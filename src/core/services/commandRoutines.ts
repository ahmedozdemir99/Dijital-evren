import type { Log, Task } from './commandBackup';

export const ROUTINE_KEY = 'evren.ajanda.tekrar.v1';
/** days: 0 = Monday … 6 = Sunday */
export type Routine = { id: string; title: string; days: number[] };

export function parseRoutines(value: unknown): Routine[] {
  if (!Array.isArray(value)) return [];
  return value.filter((r): r is Routine => !!r && typeof r.id === 'string' && r.id.startsWith('rt-') &&
    typeof r.title === 'string' && !!r.title.trim() && r.title.length <= 400 && Array.isArray(r.days) &&
    r.days.length > 0 && r.days.every((d: unknown) => Number.isInteger(d) && (d as number) >= 0 && (d as number) <= 6));
}
export function readRoutines(): Routine[] {
  try { return parseRoutines(JSON.parse(localStorage.getItem(ROUTINE_KEY) || '[]')); } catch { return []; }
}
export function mergeRoutines(current: Routine[], incoming: Routine[]): Routine[] {
  const ids = new Set(current.map(r => r.id));
  return [...current, ...incoming.filter(r => !ids.has(r.id))];
}
const weekday = (day: string) => (new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7;

/** Routine tasks that belong on this day but are neither there yet nor removed by the user. */
export function dueRoutineTasks(routines: Routine[], day: string, items: Task[], excluded: string[] = []): Task[] {
  const skip = new Set([...items.map(t => t.id), ...excluded]);
  return routines.filter(r => r.days.includes(weekday(day)) && !skip.has(r.id))
    .map(r => ({ id: r.id, title: r.title, label: 'Tekrarlayan görev', url: '', done: false }));
}

const DAILY = new Set(['talk', 'memory', 'game', 'poem', 'quote']);
export const previousDay = (day: string) => new Date(Date.parse(day + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10);

/** Yesterday's own unfinished tasks; daily suggestions and routines renew by themselves. */
export function carryOverTasks(log: Log, day: string): Task[] {
  const skip = new Set([...(log[day]?.items ?? []).map(t => t.id), ...(log[day]?.excluded ?? [])]);
  return (log[previousDay(day)]?.items ?? [])
    .filter(t => !t.done && !DAILY.has(t.id) && !t.id.startsWith('rt-') && !skip.has(t.id));
}

/** Consecutive days with at least one finished task. A still-empty today does not break the run. */
export function streak(done: (day: string) => boolean, today: string): number {
  let day = done(today) ? today : previousDay(today);
  let count = 0;
  while (done(day) && count < 3660) { count++; day = previousDay(day); }
  return count;
}
