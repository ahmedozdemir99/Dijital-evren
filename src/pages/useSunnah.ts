import { useEffect, useState } from 'react';
import { readSunnah, SUNNAH_EVENT } from '../core/services/sunnah';

export function useSunnah() {
  const [state, set] = useState(readSunnah);
  useEffect(() => {
    const refresh = () => set(readSunnah());
    window.addEventListener(SUNNAH_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => { window.removeEventListener(SUNNAH_EVENT, refresh); window.removeEventListener('storage', refresh); };
  }, []);
  return state;
}
