import { useEffect, useState } from 'react';
import { ArrowUpRight, CalendarClock } from 'lucide-react';
import { independentApplicationHref } from '../integrations/shared/liveApplications';
import {
  RIDERS_COMMAND_STORAGE_KEY, isRidersCommandToken, ridersLinkFragment, requestUpcomingRidersDate,
} from '../core/services/ridersCommand';

const interval = 5 * 60 * 1000;
const format = new Intl.DateTimeFormat('tr-TR', {
  dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Istanbul',
});

export function RidersUpcomingPanel() {
  const [token, setToken] = useState<string | null>(null);
  const [startsAt, setStartsAt] = useState<string | null>(null);

  useEffect(() => {
    function readLink() {
      const fragment = ridersLinkFragment(window.location.hash);
      if (fragment !== undefined) {
        window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
        if (fragment) {
          try { localStorage.setItem(RIDERS_COMMAND_STORAGE_KEY, fragment); } catch { /* session only */ }
          setToken(fragment);
          return;
        }
      }
      try {
        const saved = localStorage.getItem(RIDERS_COMMAND_STORAGE_KEY);
        setToken(isRidersCommandToken(saved) ? saved : null);
      } catch { /* storage unavailable */ }
    }
    function onStorage(event: StorageEvent) {
      if (event.key === RIDERS_COMMAND_STORAGE_KEY || event.key === null) readLink();
    }
    readLink();
    window.addEventListener('hashchange', readLink);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('hashchange', readLink);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    setStartsAt(null);
    if (!token) return;
    const linkedToken = token;
    let pending: AbortController | undefined;
    function refresh() {
      if (document.visibilityState !== 'visible' || pending) return;
      const controller = new AbortController();
      pending = controller;
      void requestUpcomingRidersDate(linkedToken, controller.signal).then(({ startsAt, invalid }) => {
        if (controller.signal.aborted) return;
        if (invalid) {
          try {
            if (localStorage.getItem(RIDERS_COMMAND_STORAGE_KEY) === linkedToken) {
              localStorage.removeItem(RIDERS_COMMAND_STORAGE_KEY);
            }
          } catch { /* no persistence available */ }
          setToken(current => current === linkedToken ? null : current);
        }
        setStartsAt(startsAt);
      }).catch(() => {
        if (!controller.signal.aborted) setStartsAt(null);
      }).finally(() => {
        if (pending === controller) pending = undefined;
      });
    }
    function onVisibility() {
      if (document.visibilityState === 'visible') refresh();
      else {
        pending?.abort();
        pending = undefined;
      }
    }
    refresh();
    const timer = window.setInterval(refresh, interval);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      pending?.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [token]);

  useEffect(() => {
    if (!startsAt) return;
    const delay = Date.parse(startsAt) - Date.now();
    if (delay <= 0) { setStartsAt(null); return; }
    if (delay > 2_147_000_000) return;
    const timer = window.setTimeout(() => setStartsAt(current => current === startsAt ? null : current), delay);
    return () => window.clearTimeout(timer);
  }, [startsAt]);

  if (!token || !startsAt || !(Date.parse(startsAt) > Date.now())) return null;

  return (
    <section className="cm-box" aria-labelledby="riders-upcoming">
      <div className="cm-line flex-wrap gap-2">
        <div className="min-w-0">
          <h2 id="riders-upcoming"><CalendarClock aria-hidden="true" /> Yaklaşan kortej</h2>
          <time className="text-sm" dateTime={startsAt}>{format.format(new Date(startsAt))} · İstanbul</time>
        </div>
        <a className="cm-soft" href={independentApplicationHref('bizbize-riders')} target="_blank" rel="noopener noreferrer">
          Riders’ı aç <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
