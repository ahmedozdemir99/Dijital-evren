import { useEffect, useState } from 'react';
import { independentApplicationHref } from '../../integrations/shared/liveApplications';
import { commandPoem, commandPoemTitle } from './commandLinks';
import type { Task } from './commandBackup';

type DailyPoem = { id: string; title: string; author: string };
type Catalogue = { daily: DailyPoem[]; readable: DailyPoem[]; first?: DailyPoem };
const origin = independentApplicationHref('siir-deryasi');
const civilDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit',
});
const dayMillis = 86_400_000;

export function istanbulDay(now = new Date()): string {
  const parts = Object.fromEntries(civilDate.formatToParts(now).map(({ type, value }) => [type, value]));
  return parts.year + '-' + parts.month + '-' + parts.day;
}

function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

// Mirror Şiir Deryası's published featuredPoem: catalogue order, public
// readable daily pool (then readable pool, then first public poem).
export function readPoemCatalogue(raw: unknown): Catalogue {
  if (!object(raw) || !Array.isArray(raw.authors) || !Array.isArray(raw.poems))
    throw new Error('Şiir kataloğu okunamadı.');
  const authorNames = new Map<string, string>();
  for (const author of raw.authors) {
    if (object(author) && typeof author.id === 'string' && typeof author.name === 'string')
      authorNames.set(author.id, author.name);
  }
  const daily: DailyPoem[] = [], readable: DailyPoem[] = [];
  let first: DailyPoem | undefined;
  for (const poem of raw.poems) {
    if (!object(poem) || poem.personal) continue;
    if (typeof poem.id !== 'string' || !/^[A-Za-z0-9_-]{1,250}$/.test(poem.id) ||
        typeof poem.authorId !== 'string' || typeof poem.title !== 'string')
      throw new Error('Şiir kataloğundaki kayıt okunamadı.');
    const author = authorNames.get(poem.authorId);
    if (!author) throw new Error('Şiirin yazarı bulunamadı.');
    const item = { id: poem.id, author, title: poem.title };
    first ??= item;
    if (poem.text) {
      readable.push(item);
      if (poem.daily) daily.push(item);
    }
  }
  return { daily, readable, first };
}

export function pickDailyPoem(catalogue: Catalogue, day: string): DailyPoem | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return undefined;
  const dayNumber = Math.floor(Date.parse(day + 'T00:00:00Z') / dayMillis);
  if (!Number.isFinite(dayNumber)) return undefined;
  const pool = catalogue.daily.length ? catalogue.daily : catalogue.readable;
  return pool.length ? pool[((dayNumber + 13) % pool.length + pool.length) % pool.length] : catalogue.first;
}

export function commandPoemTask(task: Task, day: string, today: string, poem?: DailyPoem): Task {
  if (task.id !== 'poem') return task;
  if (poem) return { ...task, title: poem.title + ' · ' + poem.author, url: origin + '#kesfet/' + poem.id };
  if (day === today) return { ...task, title: commandPoemTitle, url: commandPoem };
  // Without the catalogue don't silently substitute today's poem for an older date.
  return { ...task, title: 'Seçili tarihin şiiri bağlantı kurulunca gösterilir', url: '' };
}

let cached: { day: string; catalogue: Catalogue } | undefined;
let pending: { day: string; request: Promise<Catalogue> } | undefined;

function loadCatalogue(today: string): Promise<Catalogue> {
  if (cached?.day === today) return Promise.resolve(cached.catalogue);
  if (pending?.day === today) return pending.request;
  const request = fetch(origin + 'catalog.json', {
    cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer',
  }).then(response => {
    if (!response.ok) throw new Error('Şiir kataloğu alınamadı.');
    return response.json() as Promise<unknown>;
  }).then(readPoemCatalogue).then(catalogue => {
    if (pending?.day === today) cached = { day: today, catalogue };
    return catalogue;
  }).finally(() => {
    if (pending?.day === today) pending = undefined;
  });
  pending = { day: today, request };
  return request;
}

export function useCommandDailyPoem(day: string, today: string, enabled: boolean) {
  const [loaded, setLoaded] = useState(cached);
  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    const refresh = () => {
      void loadCatalogue(today).then(catalogue => {
        if (!disposed) setLoaded({ day: today, catalogue });
      }).catch(() => {
        if (!disposed) setLoaded(item => item?.day === today ? item : undefined);
      });
    };
    const onVisible = () => { if (!document.hidden) refresh(); };
    refresh();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', refresh);
    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', refresh);
    };
  }, [today, enabled]);
  return enabled && loaded?.day === today ? pickDailyPoem(loaded.catalogue, day) : undefined;
}
