export const TEK_ORIGIN = 'https://tekamul-yolunda.vercel.app';
export const TEK_EVENT = 'evren-tekamul';
export const TEK_KEY = 'evren.tekamul.v1';
type Target = { name: string; count: number; goal: number };
export type Summary = {
  day: string;
  amounts: number[];
  targets: Target[];
  quran: number;
  books: number;
  memory: number[];
  saved: number;
  include: boolean;
};
export type History = Record<string, Summary>;
const valid = (n: unknown): n is number =>
  typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1e9;
const numbers = (a: unknown, n: number): a is number[] =>
  Array.isArray(a) && a.length === n && a.every(valid);
export function parseSummary(value: unknown, today: string): Summary | null {
  if (!value || typeof value !== 'object') return null;
  const m = value as Summary;
  if (
    m.day !== today ||
    !numbers(m.amounts, 14) ||
    !numbers(m.memory, 3) ||
    !valid(m.quran) ||
    !valid(m.books) ||
    !Array.isArray(m.targets) ||
    m.targets.length > 2
  )
    return null;
  const targets: Target[] = [];
  for (const t of m.targets) {
    if (
      !t ||
      typeof t.name !== 'string' ||
      t.name.length > 90 ||
      !valid(t.goal) ||
      !valid(t.count)
    )
      return null;
    targets.push({ name: t.name, count: t.count, goal: t.goal });
  }
  return {
    day: today,
    amounts: m.amounts.slice(),
    memory: m.memory.slice(),
    books: m.books,
    quran: m.quran,
    targets,
    saved: Date.now(),
    include: false,
  };
}
export function readTek(): History {
  try {
    return JSON.parse(localStorage.getItem(TEK_KEY) || '{}') || {};
  } catch {
    return {};
  }
}
export function saveTek(item: Summary) {
  const all = readTek();
  all[item.day] = item;
  localStorage.setItem(TEK_KEY, JSON.stringify(all));
  window.dispatchEvent(new Event(TEK_EVENT));
}
export function goals(s?: Summary) {
  if (!s) return [];
  return [
    ...s.amounts.slice(0, 5).map((n) => ({ done: n > 0 })),
    ...s.targets
      .filter((t) => t.goal > 0)
      .map((t) => ({ done: t.count >= t.goal })),
  ];
}
export function counted(s?: Summary) {
  return s?.include ? goals(s) : [];
}
export function dailyCounts(s: Summary) {
  const friday = new Date(s.day + 'T12:00:00').getDay() === 5;
  const total = s.targets.reduce((n, t) => n + t.count, 0);
  return {
    friday,
    vird: s.amounts[11],
    esma: Math.max(s.amounts[12], friday ? 0 : total),
    salavat: Math.max(s.amounts[13], friday ? total : 0),
    quran: Math.max(s.amounts[9], s.quran),
  };
}
