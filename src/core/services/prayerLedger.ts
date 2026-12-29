/** Farz, nafile and qaza marks. Pure helpers shared by the panel, reports and backup. */
export type Qaza = { id: string; date: string; prayer: string; completed: boolean };
export type PrayerLedger = { days: Record<string, Record<string, boolean>>; qaza: Qaza[]; lastSweep: string };

export const PRAYER_LEDGER_KEY = 'evren.farz-qaza.v1';
/** The ledger changed in this tab. */
export const PRAYER_EVENT = 'evren-prayer-ledger';
/** A backup was restored: whoever holds the ledger in memory must read it again. */
export const PRAYER_RESTORE_EVENT = 'evren-prayer-ledger-restore';
export const farzNames = ['Sabah', 'Öğle', 'İkindi', 'Akşam', 'Yatsı'] as const;
export const nafileNames = ['Evvabin', 'Teheccüd', 'Duha', 'Kuşluk'] as const;

export const nextDay = (day: string) => new Date(Date.parse(day + 'T12:00:00Z') + 86400000).toISOString().slice(0, 10);

/**
 * Only dates strictly earlier than the current local date are complete.
 * Today's prayers must never become qaza during the day, even if this
 * function is called repeatedly by the 30-second clock refresh.
 */
export function sweepLedger(ledger: PrayerLedger, today: string): PrayerLedger {
  if (!isDay(today) || !isDay(ledger.lastSweep) || ledger.lastSweep >= today) return ledger;
  const days = { ...ledger.days };
  const qaza = [...ledger.qaza];
  const known = new Set(qaza.map(item => item.id));
  let day = ledger.lastSweep;
  while (day < today) {
    // Defensive boundary: never create debt for the currently active date.
    if (day >= today) break;
    days[day] = days[day] || {};
    for (const prayer of farzNames) {
      const id = day + '-' + prayer;
      if (!days[day][prayer] && !known.has(id)) {
        qaza.push({ id, date: day, prayer, completed: false });
        known.add(id);
      }
    }
    day = nextDay(day);
  }
  days[today] = days[today] || {};
  return { days, qaza, lastSweep: today };
}

/** Marks a prayer. Correcting a finished day also keeps its qaza entry in step. */
export function markPrayer(ledger: PrayerLedger, day: string, key: string, value: boolean, today: string): PrayerLedger {
  const days = { ...ledger.days, [day]: { ...(ledger.days[day] || {}), [key]: value } };
  if (day >= today || !(farzNames as readonly string[]).includes(key)) return { ...ledger, days };
  const id = day + '-' + key;
  const qaza = ledger.qaza.filter(item => item.id !== id);
  if (!value) qaza.push(ledger.qaza.find(item => item.id === id) ?? { id, date: day, prayer: key, completed: false });
  return { ...ledger, days, qaza };
}

/** Marks today's prayer from outside the panel, directly in the stored ledger. */
export function markStoredPrayer(prayer: string, value: boolean, today: string,
    storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage) {
  keepUnreadableLedger(storage);
  const ledger = sweepLedger(readStoredLedger(storage) ?? { days: {}, qaza: [], lastSweep: today }, today);
  storage.setItem(PRAYER_LEDGER_KEY, JSON.stringify(markPrayer(ledger, today, prayer, value, today)));
}

/**
 * Items that make up one day's score: the ledger's five farz prayers replace the
 * five prayer counters Tekâmül sends first; days without a ledger keep them.
 */
export function prayerAndTekItems(ledger: Pick<PrayerLedger, 'days'>, day: string, tek: { done: boolean }[]) {
  const marks = ledger.days[day];
  return {
    farz: marks ? farzNames.map(name => ({ done: !!marks[name] })) : [],
    tek: marks ? tek.slice(farzNames.length) : tek,
  };
}

/** The one daily score, shown both on the home screen and in Komuta Merkezi. */
export function dayScoreItems(ledger: Pick<PrayerLedger, 'days'>, day: string, today: string,
    tasks: { done: boolean }[], tek: { done: boolean }[]) {
  // Today's five prayers count even before the first mark has been stored.
  const days = day === today && !ledger.days[day] ? { ...ledger.days, [day]: {} } : ledger.days;
  const extra = prayerAndTekItems({ days }, day, tek);
  return [...tasks, ...extra.farz, ...extra.tek];
}

/** Takes back the latest hand-added debt of a prayer; automatic entries are never removed here. */
export function removeManualQaza(ledger: PrayerLedger, prayer: string): PrayerLedger {
  for (let i = ledger.qaza.length - 1; i >= 0; i--) {
    const item = ledger.qaza[i];
    if (item.prayer === prayer && !item.completed && item.id.startsWith('manual-'))
      return { ...ledger, qaza: ledger.qaza.filter((_, index) => index !== i) };
  }
  return ledger;
}

/**
 * One-time cleanup asked for by the owner on 28.12.2026: the completed qaza
 * entries listed then were written by mistake. A copy is kept on the device.
 */
export function purgeMistakenQaza(storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage) {
  const flag = PRAYER_LEDGER_KEY + '.silinen-2026-12-28';
  try {
    const ledger = readStoredLedger(storage);
    if (!ledger || storage.getItem(flag) !== null) return;
    const mistaken = ledger.qaza.filter(item => item.completed && item.date <= '2026-12-28');
    storage.setItem(flag, JSON.stringify(mistaken));
    if (mistaken.length)
      storage.setItem(PRAYER_LEDGER_KEY, JSON.stringify({ ...ledger, qaza: ledger.qaza.filter(item => !mistaken.includes(item)) }));
  } catch { /* storage is unavailable; try again next time */ }
}

/** An unreadable record is copied aside before the panel starts a new one. */
export function keepUnreadableLedger(storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage) {
  try {
    const raw = storage.getItem(PRAYER_LEDGER_KEY);
    if (raw && !readStoredLedger(storage)) storage.setItem(PRAYER_LEDGER_KEY + '.bozuk', raw);
  } catch { /* storage is unavailable */ }
}

const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  Number.isFinite(Date.parse(v + 'T00:00:00Z')) && new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v;

export function parseLedger(value: unknown): PrayerLedger {
  if (!object(value) || !object(value.days) || !Array.isArray(value.qaza) || !isDay(value.lastSweep) ||
      !Object.entries(value.days).every(([day, marks]) => isDay(day) && object(marks) &&
        Object.values(marks).every(mark => typeof mark === 'boolean')) ||
      !value.qaza.every(q => object(q) && typeof q.id === 'string' && q.id.length <= 80 && isDay(q.date) &&
        typeof q.prayer === 'string' && q.prayer.length <= 40 && typeof q.completed === 'boolean'))
    throw new Error('Geçersiz namaz kaydı.');
  return value as PrayerLedger;
}

export function readStoredLedger(storage: Pick<Storage, 'getItem'> = localStorage): PrayerLedger | null {
  try { return parseLedger(JSON.parse(storage.getItem(PRAYER_LEDGER_KEY) || 'null')); }
  catch { return null; }
}

/** Existing marks win; the backup only fills what this device does not have. */
export function mergeLedgers(current: PrayerLedger, incoming: PrayerLedger): PrayerLedger {
  const days = { ...current.days };
  for (const [day, marks] of Object.entries(incoming.days)) days[day] = { ...marks, ...days[day] };
  const ids = new Set(current.qaza.map(item => item.id));
  return {
    days,
    // A prayer already marked on time here does not come back as a debt.
    qaza: [...current.qaza, ...incoming.qaza.filter(item => !ids.has(item.id) && !current.days[item.date]?.[item.prayer])],
    lastSweep: current.lastSweep < incoming.lastSweep ? current.lastSweep : incoming.lastSweep,
  };
}
