/** Sunnah ticks per day and learned hadith numbers. */
export const SUNNAH_KEY = 'evren.sunnet.v1';
export const SUNNAH_EVENT = 'evren-sunnet';
export type SunnahState = { days: Record<string, string[]>; hadith: number[] };

export function parseSunnah(value: unknown): SunnahState {
  const data = value as SunnahState;
  if (!data || typeof data !== 'object' || !data.days || typeof data.days !== 'object' || Array.isArray(data.days) ||
      !Object.values(data.days).every(list => Array.isArray(list) && list.every(id => typeof id === 'string')) ||
      !Array.isArray(data.hadith) || !data.hadith.every(no => Number.isInteger(no)))
    throw new Error('Geçersiz sünnet kaydı.');
  return data;
}

export function readSunnah(): SunnahState {
  try { return parseSunnah(JSON.parse(localStorage.getItem(SUNNAH_KEY) || 'null')); } catch { return { days: {}, hadith: [] }; }
}

export function mergeSunnah(a: SunnahState, b: SunnahState): SunnahState {
  const days = { ...a.days };
  for (const [day, list] of Object.entries(b.days)) days[day] = [...new Set([...(days[day] ?? []), ...list])];
  return { days, hadith: [...new Set([...a.hadith, ...b.hadith])].sort((x, y) => x - y) };
}

/** Changes the record; false when the device refuses to store it. */
export function updateSunnah(change: (state: SunnahState) => SunnahState) {
  try { localStorage.setItem(SUNNAH_KEY, JSON.stringify(change(readSunnah()))); } catch { return false; }
  window.dispatchEvent(new Event(SUNNAH_EVENT));
  return true;
}

export const toggle = <T,>(list: T[], item: T) => list.includes(item) ? list.filter(x => x !== item) : [...list, item];
