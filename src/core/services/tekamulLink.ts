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
  const request = (peer: Window) =>
    peer.postMessage({ type: 'evren.read.v1' }, TEK_ORIGIN);
  window.addEventListener('message', (e) => {
    if (e.origin !== TEK_ORIGIN || !e.source) return;
    const peer = e.source as Window;
    if (!peers.has(peer) && peer !== window.opener) return;
    if (e.data?.type === 'tekamul.ready.v1') {
      request(peer);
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
      peer.postMessage({ type: 'evren.saved.v1' }, TEK_ORIGIN);
    } catch {
      window.dispatchEvent(new Event('tekamul-storage-error'));
    }
  });
  const refresh = () => {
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
