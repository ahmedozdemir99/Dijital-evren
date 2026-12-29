/** Dua memorisation shared with Mihrap ve Minber. The newest mark of each dua wins. */
export type EzberShare = Record<string, [status: string, time: number]>;

export const ezberStates = ['Çalışılıyor', 'Ezberlendi', 'Tekrar edildi'];

export function encodeShare(data: EzberShare) {
  return '#ezber=' + encodeURIComponent(JSON.stringify(data));
}

/** Keeps only well-formed dua marks; anything else from a link or message is dropped. */
export function parseShare(value: unknown): EzberShare {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([name, mark]) =>
    name.startsWith('Dua: ') && name.length <= 90 && Array.isArray(mark) &&
    ezberStates.includes(mark[0]) && Number.isFinite(mark[1]) && mark[1] > 0)) as EzberShare;
}

export function mergeShare(current: EzberShare, incoming: EzberShare): EzberShare {
  const next = { ...current };
  for (const [name, mark] of Object.entries(incoming))
    if (!next[name] || mark[1] > next[name][1]) next[name] = mark;
  return next;
}
