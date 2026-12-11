export const AGENDA_KEY = 'evrenim.agenda.v1';
export const AGENDA_BACKUP = 'evrenim-agenda';
export const AGENDA_MAX_BYTES = 2 * 1024 * 1024;

export type AgendaEntry = {
  id: string;
  title: string;
  date: string;
  time: string;
  appId: string;
  done: boolean;
};

const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit',
});
const displayDate = new Intl.DateTimeFormat('tr-TR', {
  timeZone: 'UTC', day: 'numeric', month: 'long', weekday: 'long',
});

export function agendaToday(now = new Date()) {
  const parts = dayFormat.formatToParts(now);
  return ['year', 'month', 'day'].map(key => parts.find(part => part.type === key)?.value).join('-');
}

export function agendaDateLabel(day: string) {
  return displayDate.format(new Date(day + 'T00:00:00Z'));
}

export function isAgendaDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00Z');
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === value;
}

export function shiftAgendaDay(day: string, offset: number) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function agendaWeek(day: string, offset = 0) {
  const weekday = new Date(day + 'T00:00:00Z').getUTCDay();
  const start = shiftAgendaDay(day, -((weekday + 6) % 7) + offset * 7);
  return { start, end: shiftAgendaDay(start, 6) };
}

export function orderAgenda(items: readonly AgendaEntry[]) {
  return [...items].sort((a, b) =>
    Number(a.done) - Number(b.done) || a.date.localeCompare(b.date) ||
    (a.time || '24:00').localeCompare(b.time || '24:00') || a.title.localeCompare(b.title, 'tr'));
}

export function checkedAgenda(input: unknown): AgendaEntry[] {
  if (!Array.isArray(input) || input.length > 5000) throw new Error('Ajanda kaydı geçersiz veya çok büyük.');
  const seen = new Set<string>();
  return input.map((entry: AgendaEntry) => {
    if (typeof entry?.id !== 'string' || !/^[a-zA-Z0-9-]{1,80}$/.test(entry.id) || seen.has(entry.id) ||
        typeof entry.title !== 'string' || !entry.title.trim() || entry.title.length > 140 ||
        !isAgendaDate(entry.date) ||
        typeof entry.time !== 'string' || (entry.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(entry.time)) ||
        typeof entry.appId !== 'string' || !/^[a-z0-9-]{0,60}$/.test(entry.appId) || typeof entry.done !== 'boolean') {
      throw new Error('Dosyada geçersiz bir ajanda kaydı var.');
    }
    seen.add(entry.id);
    const {id, title, date, time, appId, done} = entry;
    return {id, title, date, time, appId, done};
  });
}

export function readAgendaBackup(raw: string) {
  const packet = JSON.parse(raw);
  if (packet?.type !== AGENDA_BACKUP || packet?.version !== 1) throw new Error('Bu dosya bir Evren Ajanda yedeği değil.');
  return checkedAgenda(packet.entries);
}

export function mergeAgenda(oldEntries: AgendaEntry[], added: AgendaEntry[]) {
  const ids = new Set(oldEntries.map(item => item.id));
  return checkedAgenda([...oldEntries, ...added.filter(item => !ids.has(item.id))]);
}
