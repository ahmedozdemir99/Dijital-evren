import { EZBER_KEY } from './commandBackup';
import { mergeShare, parseShare, type EzberShare } from './ezberShare';

export const MIHRAP_ORIGIN = 'https://mihrap-ve-mimber.pages.dev';
/** When each mark was made; the marks themselves stay in the backed-up record. */
export const EZBER_TIME_KEY = 'evren.ezber.zaman.v1';
export const EZBER_EVENT = 'evren-ezber';

function read<T>(key: string): Record<string, T> {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}

export function readShare(): EzberShare {
  const times = read<number>(EZBER_TIME_KEY);
  // Marks made before times were kept count as the oldest.
  return Object.fromEntries(Object.entries(read<string>(EZBER_KEY))
    .map(([name, status]) => [name, [status, times[name] || 1]]));
}

/** Stores the marks that are newer than ours. False when the device refuses to store them. */
export function applyShare(incoming: EzberShare) {
  const merged = mergeShare(readShare(), incoming);
  try {
    localStorage.setItem(EZBER_KEY, JSON.stringify(Object.fromEntries(Object.entries(merged).map(([n, m]) => [n, m[0]]))));
    localStorage.setItem(EZBER_TIME_KEY, JSON.stringify(Object.fromEntries(Object.entries(merged).map(([n, m]) => [n, m[1]]))));
  } catch { return false; }
  window.dispatchEvent(new Event(EZBER_EVENT));
  return true;
}

/** Takes marks arriving from Mihrap: in the address it opened, or from the tab we opened. */
export function installEzber() {
  const fromAddress = () => {
    if (!location.hash.startsWith('#ezber=')) return;
    try { applyShare(parseShare(JSON.parse(decodeURIComponent(location.hash.slice(7))))); } catch { /* a damaged link changes nothing */ }
    history.replaceState(history.state, '', location.pathname + location.search);
  };
  fromAddress();
  window.addEventListener('hashchange', fromAddress);
  window.addEventListener('message', event => {
    if (event.origin === MIHRAP_ORIGIN && event.data?.type === 'mihrap.ezber.v1') applyShare(parseShare(event.data.data));
  });
}
