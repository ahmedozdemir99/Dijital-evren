import { useEffect, useState } from 'react';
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
let live: Window | null = null;
let last = 0;
const event = 'tekamul-link-state';
function active() {
  return live &&
    !live.closed &&
    (live !== embedded || Date.now() - last < 12000)
    ? live
    : null;
}
function touch(w: Window) {
  last = Date.now();
  if (w !== embedded || !live || live.closed) live = w;
  window.dispatchEvent(new Event(event));
}
export function useConnection() {
  const [online, set] = useState(() => !!active());
  useEffect(() => {
    const update = () => set(!!active());
    window.addEventListener(event, update);
    const timer = setInterval(update, 1500);
    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.title = 'Tekâmül sayaç bağlantısı';
    frame.src = TEK_ORIGIN + '/sync.html';
    document.body.appendChild(frame);
    embedded = frame.contentWindow;
    update();
    return () => {
      if (live === embedded) live = null;
      embedded = null;
      frame.remove();
      clearInterval(timer);
      window.removeEventListener(event, update);
    };
  }, []);
  return online;
}
export function stepTek(
  day: string,
  slot: number,
  name: string,
  delta: number,
) {
  const dest = active();
  if (!dest || day !== localDateIso()) return false;
  dest.postMessage(
    { type: 'evren.step.v1', day, slot, name, delta },
    TEK_ORIGIN,
  );
  return true;
}

export function openTek(section = 'today') {
  const url = TEK_ORIGIN + '/#' + section;
  if (tab && !tab.closed && active()===tab) {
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
  const request = (peer: Window) =>
    peer.postMessage({ type: 'evren.read.v1' }, TEK_ORIGIN);
  window.addEventListener('message', (e) => {
    if (e.origin !== TEK_ORIGIN || !e.source) return;
    const peer = e.source as Window;
    if (peer !== embedded && peer !== window.opener && !peers.has(peer)) {
      // A child can still contact its opener after a dashboard refresh.
      if (e.data?.type !== 'tekamul.ready.v1' || peer.opener !== window) return;
      peers.add(peer);
      tab = peer;
    }
    if (e.data?.type === 'tekamul.alive.v1') {
      if (peer === live || (peer===embedded && live?.closed)) touch(peer);
      return;
    }
    if (e.data?.type === 'tekamul.ready.v1') {
      if (peer === live)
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
      if (data.targets.length === 3 && e.data.canStep===true) touch(peer);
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
