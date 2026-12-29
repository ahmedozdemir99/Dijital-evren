import { useEffect, useRef, useState } from 'react';
import { localDateIso } from './integrationService';
import {
  TEK_ORIGIN,
  TEK_EVENT,
  TEK_KEY,
  readTek,
  saveTek,
  parseSummary,
} from './tekamul';
const peers = new Set<Window>();
let tab: Window | null = null;
let embedded: Window | null = null;
const seen = new Map<Window, number>();
const lifetime = 12000;
const event = 'tekamul-link-state';
let pending: {id: string; target: Window; timer: ReturnType<typeof setTimeout>; finish: (value:boolean)=>void} | undefined;
function settle(success: boolean) {
  const step = pending;
  if (!step) return;
  pending = undefined;
  clearTimeout(step.timer);
  step.finish(success);
}
let sequence = 0;
export function tekFocusHref(slot?: number) {
  const suffix = ['asma-0', 'asma-1', 'salavat', 'vird'][slot ?? -1];
  return TEK_ORIGIN + '/#' + (suffix ? 'odak-' + suffix : 'zikir');
}
type BridgeState = 'checking' | 'permission' | 'visit' | 'blocked' | 'unsupported';
let state: BridgeState = 'checking';
const connected = (peer: Window | null): peer is Window =>
  Boolean(peer && !peer.closed && Date.now() - (seen.get(peer) ?? 0) < lifetime);
function active() {
  if (connected(embedded)) return embedded;
  for (const peer of seen.keys()) {
    if (connected(peer)) return peer;
    seen.delete(peer);
  }
  return null;
}
function touch(w: Window) {
  seen.set(w, Date.now());
  window.dispatchEvent(new Event(event));
}
const request = (peer: Window | null) => {
  if (peer && !peer.closed) peer.postMessage({ type: 'evren.read.v1' }, TEK_ORIGIN);
};
export function refreshTekConnection() {
  request(embedded);
  for (const peer of peers) {
    if (peer.closed) peers.delete(peer);
    else if (peer !== embedded) request(peer);
  }
}
export function useConnection() {
  const host = useRef<HTMLDivElement>(null);
  const [connection, set] = useState(() => ({ online: !!active(), state }));
  useEffect(() => {
    const update = () => set({ online: !!active(), state });
    const refresh = () => {
      refreshTekConnection();
      update();
    };
    state = 'checking';
    window.addEventListener(event, update);
    const timer = setInterval(update, 1200);
    const reconnect = setInterval(() => { if (document.visibilityState === 'visible' && !active()) refresh(); }, 4500);
    const visibility = () => { if (document.visibilityState === 'visible') refresh(); };
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', visibility);
    const frame = document.createElement('iframe');
    frame.title = 'Tekâmül sayaçlarını eşitle';
    frame.className = 'cm-sync-frame';
    frame.setAttribute('allow', 'storage-access');
    const theme = () => {
      if (embedded) embedded.postMessage({ type:'evren.theme.v1', dark: document.documentElement.classList.contains('dark') }, TEK_ORIGIN);
    };
    const themeObserver = new MutationObserver(theme);
    themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    frame.src = TEK_ORIGIN + '/sync.html?v=4&evren-izin=simge';
    frame.addEventListener('load', () => { theme(); refresh(); });
    host.current?.appendChild(frame);
    embedded = frame.contentWindow;
    update();
    return () => {
      if (embedded) seen.delete(embedded);
      embedded = null;
      frame.remove();
      themeObserver.disconnect();
      clearInterval(timer);
      clearInterval(reconnect);
      window.removeEventListener(event, update);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', refresh);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);
  return { ...connection, host };
}
export function stepTek(
  day: string,
  slot: number,
  name: string,
  delta: number,
) {
  return sendTek(day, { type: 'evren.step.v1', slot, name, delta });
}
export function saveTekProgram(day: string, done: string[]) {
  return sendTek(day, { type: 'evren.program.v1', done });
}
export function saveTekMemory(day: string, name: string, status: string) {
  return sendTek(day, { type: 'evren.memory.v1', name, status });
}
function sendTek(day: string, message: Record<string, unknown>) {
  const dest = active();
  if (!dest || pending || day !== localDateIso()) return Promise.resolve(false);
  return new Promise<boolean>((finish) => {
    const id = Date.now().toString(36) + '-' + (++sequence);
    const timer = setTimeout(() => {
      seen.delete(dest);
      window.dispatchEvent(new Event(event));
      settle(false);
      request(dest);
    }, 6500);
    pending = { id, target: dest, timer, finish };
    dest.postMessage({ ...message, day, requestId: id }, TEK_ORIGIN);
  });
}

export function openTekFocus(slot?: number) {
  // Open a fresh foreground tab from the user's tap instead of depending on
  // desktop-only focus() behavior or on a previously suspended Android tab.
  const dest = window.open(tekFocusHref(slot), '_blank');
  if (!dest) return false;
  tab = dest;
  peers.add(dest);
  return true;
}
export function openTek(section = 'today') {
  const url = TEK_ORIGIN + '/#' + section;
  if (tab && !tab.closed) {
    tab.postMessage({ type: 'evren.read.v1', section }, TEK_ORIGIN);
    tab.focus();
    return true;
  }
  tab = window.open(url, '_blank');
  if (!tab) return false;
  peers.add(tab);
  return true;
}
export function installTek() {
  if (window.location.origin !== 'https://dijital-evren.pages.dev') return;
  window.addEventListener('message', (e) => {
    if (e.origin !== TEK_ORIGIN || !e.source) return;
    const peer = e.source as Window;
    if (peer !== embedded && peer !== window.opener && !peers.has(peer)) {
      // A child can still contact its opener after a dashboard refresh.
      if (e.data?.type !== 'tekamul.ready.v1' || peer.opener !== window) return;
      peers.add(peer);
      tab = peer;
    }
    if (e.data?.type === 'tekamul.step-result.v1') {
      if (pending?.target !== peer || pending.id !== e.data.requestId) return;
      const row = e.data.ok === true ? parseSummary(e.data.summary, localDateIso()) : null;
      if (!row) {
        seen.delete(peer);
        window.dispatchEvent(new Event(event));
        settle(false);
        request(peer);
        return;
      }
      row.include = !!readTek()[row.day]?.include;
      try {
        saveTek(row);
        touch(peer);
        settle(true);
      } catch {
        settle(false);
        window.dispatchEvent(new Event('tekamul-storage-error'));
      }
      return;
    }
    if (e.data?.type === 'tekamul.storage.v1' && peer === embedded) {
      if (e.data.state === 'write-error') {
        window.dispatchEvent(new Event('tekamul-storage-error'));
        return;
      }
      if (['permission','visit','blocked','unsupported'].includes(e.data.state)) {
        state = e.data.state as BridgeState;
        window.dispatchEvent(new Event(event));
      }
      return;
    }
    if (e.data?.type === 'tekamul.alive.v1') {
      if (seen.has(peer)) touch(peer);
      return;
    }
    if (e.data?.type === 'tekamul.ready.v1') {
      if (connected(peer))
        peer.postMessage({ type: 'evren.read.v1', ping: true }, TEK_ORIGIN);
      else if (peer !== embedded) request(peer);
      return;
    }
    if (e.data?.type === 'tekamul.show.v1') {
      if (location.pathname !== '/komuta') {
        history.pushState(null, '', '/komuta');
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
      return;
    }
    if (e.data?.type !== 'tekamul.daily.v1') return;
    const data = parseSummary(e.data, localDateIso());
    if (!data) return;
    data.include = !!readTek()[data.day]?.include;
    try {
      saveTek(data);
      if (e.data.canStep === true && e.data.counterProtocol === 2) touch(peer);
      peer.postMessage({ type: 'evren.saved.v1' }, TEK_ORIGIN);
    } catch {
      window.dispatchEvent(new Event('tekamul-storage-error'));
    }
  });
  const refresh = () => {
    if (embedded) request(embedded);
    if (window.opener && !window.opener.closed) request(window.opener);
    for (const peer of peers) {
      if (peer.closed) peers.delete(peer);
      else request(peer);
    }
  };
  window.addEventListener('focus', refresh);
  refresh();
}
export function useTek() {
  const [history, update] = useState(readTek);
  useEffect(() => {
    const refresh = () => update(readTek());
    const sync = (e: StorageEvent) => {
      if (!e.key || e.key === TEK_KEY) refresh();
    };
    window.addEventListener(TEK_EVENT, refresh);
    window.addEventListener('storage', sync);
    refresh();
    return () => {
      window.removeEventListener(TEK_EVENT, refresh);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return history;
}
