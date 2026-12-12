import { useEffect, useRef, useState } from 'react';
import { Moon, X } from 'lucide-react';
import { REPEATS_PER_ROUND, tesbihDisplay } from '../core/services/tesbihDisplay';
import { openTekFocus, stepTek, tekFocusHref } from '../core/services/tekamulLink';

export type FocusTarget = {
  slot: number; name: string; label: string; count: number | null; goal: number;
};
type Props = {
  day: string;
  targets: FocusTarget[];
  online: boolean;
  inlineSaving: boolean;
  onClose: () => void;
};
const maxQueue = 30;
// Match the short salavat in Tekâmül Yolunda rather than the display slot alone.
const shortSalavat = {
  name: 'Kısa Salavât-ı Şerîfe',
  arabic: 'اللَّهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِ سَيِّدِنَا مُحَمَّدٍ',
  reading: 'Allâhümme salli alâ seyyidinâ Muhammedin ve alâ âli seyyidinâ Muhammed.',
};

export function TekamulFocusCounter({ day, targets, online, inlineSaving, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const sending = useRef(false);
  const queue = useRef<number[]>([]);
  const active = useRef(false);
  const [slot, setSlot] = useState<number | null>(null);
  const [waiting, setWaiting] = useState(0);
  const [preview, setPreview] = useState<number | null>(null);
  const previewRef = useRef<number | null>(null);
  const [message, setMessage] = useState('');
  const selected = targets.find(t => t.slot === slot) ?? targets[0];
  const live = useRef({ selected, online, day, inlineSaving });
  useEffect(() => { live.current = { selected, online, day, inlineSaving }; }, [selected, online, day, inlineSaving]);
  useEffect(() => {
    active.current = true;
    const node = dialog.current;
    if (node && !node.open) node.showModal();
    return () => {
      active.current = false;
      queue.current = [];
      if (node?.open) node.close();
    };
  }, []);
  async function tap(amount: number) {
    if (!selected || selected.count === null || !online || inlineSaving || queue.current.length >= maxQueue) return;
    queue.current.push(amount);
    const next = Math.max(0, (previewRef.current ?? selected.count) + amount);
    previewRef.current = next;
    setPreview(next);
    setWaiting(queue.current.length + Number(sending.current));
    if (sending.current) return;
    const initial = selected;
    sending.current = true;
    setMessage('');
    try {
      while (active.current && queue.current.length) {
        const now = live.current;
        if (!now.online || now.day !== day || now.selected?.slot !== initial.slot ||
            now.selected?.name !== initial.name || now.selected.count === null) {
          queue.current = [];
          setMessage('Sayaç değişti veya bağlantı kesildi. Bekleyen dokunuşlar gönderilmedi.');
          break;
        }
        const amountNow = queue.current.shift()!;
        setWaiting(queue.current.length + 1);
        let saved = false;
        try { saved = await stepTek(day, initial.slot, initial.name, amountNow); }
        catch { /* Do not retry an update that may already have been applied. */ }
        if (!active.current) break;
        if (!saved) {
          queue.current = [];
          setMessage('Kayıt doğrulanamadı. Tekrar basmadan önce güncel sayıyı kontrol et.');
          break;
        }
        if (!queue.current.length) setMessage('Tekâmül’e kaydedildi.');
      }
    } finally {
      sending.current = false;
      previewRef.current = null;
      if (active.current) { setWaiting(0); setPreview(null); }
    }
  }
  const canCount = online && !inlineSaving && selected?.count != null;
  const count = selected?.count ?? null;
  const displayed = preview ?? count;
  const target = selected?.goal ?? 0;
  const change = (n: number) => { void tap(n); };
  return (
    <dialog ref={dialog} className="tek-focus-dialog" aria-labelledby="tek-focus-title"
      onCancel={(e) => { e.preventDefault(); if (!sending.current) onClose(); }}>
      <header className="tek-focus-header">
        <h2 id="tek-focus-title"><Moon size={19} aria-hidden="true" /> Odak Sayacı</h2>
        <button type="button" className="tek-focus-close" aria-label="Odak sayacını kapat"
          disabled={waiting > 0} onClick={onClose}><X size={21} aria-hidden="true" /></button>
      </header>
      <label className="tek-focus-label">
        Sayaç seç
        <select value={selected?.slot ?? ''} disabled={waiting > 0 || !targets.length}
          onChange={(e) => { setSlot(Number(e.target.value)); setMessage(''); }}>
          {!targets.length && <option value="">Sayaç henüz yüklenmedi</option>}
          {targets.map(t => <option key={t.slot} value={t.slot}>{t.label} · {t.name}</option>)}
        </select>
      </label>
      {selected?.slot === 2 && selected.name === shortSalavat.name && (
        <div className="tek-focus-salavat">
          <p lang="ar" dir="rtl">{shortSalavat.arabic}</p>
          <p><strong>Okunuşu:</strong> {shortSalavat.reading}</p>
        </div>
      )}
      <div className="tek-focus-reading" aria-label={preview === null ? 'Tekâmül’deki güncel sayı' : 'Henüz doğrulanmamış sayaç'} aria-live="off">
        <strong>{displayed === null ? '—' : displayed.toLocaleString('tr-TR')}</strong>
        <span>{displayed === null ? 'Sayaç bağlı değil' : 'tekrar · ' + tesbihDisplay(displayed).rounds + (preview !== null ? ' · kaydediliyor' : '')}</span>
      </div>
      {target > 0 && count !== null && selected && (
        <div className="tek-focus-goal">
          <progress aria-label={selected.name + ' hedefi'} value={Math.min(count, target)} max={target} />
          <p>Hedef: {tesbihDisplay(target).rounds} = {target.toLocaleString('tr-TR')} kez {selected.name}</p>
        </div>
      )}
      <button type="button" className="tek-focus-primary" disabled={!canCount || waiting >= maxQueue}
        onClick={() => change(1)}>+1 tekrar</button>
      <div className="tek-focus-adjust">
        <button type="button" disabled={!canCount || !displayed || waiting >= maxQueue} onClick={() => change(-1)}>−1</button>
        <button type="button" disabled={!canCount || waiting >= maxQueue} onClick={() => change(10)}>+10</button>
        <button type="button" disabled={!canCount || waiting >= maxQueue} onClick={() => change(REPEATS_PER_ROUND)}
          title="100 tekrar">+1 tesbih</button>
      </div>
      <p className="tek-focus-status" role="status">
        {waiting > 0 ? 'Tekâmül’e kaydediliyor…' : !online ? 'Bağlantı yoksa seçili sayacı doğrudan Tekâmül Yolunda’da kullanabilirsin.' :
          inlineSaving ? 'Önceki sayaç işlemi kaydediliyor…' : message || 'Tekâmül Yolunda ile aynı sayaç kullanılıyor.'}
      </p>
      {(!online || message.startsWith('Kayıt doğrulanamadı')) &&
        <a className="tek-focus-back flex min-h-11 items-center justify-center"
          target="_blank" rel="noopener noreferrer" href={tekFocusHref(selected?.slot)}
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && openTekFocus(selected?.slot)) e.preventDefault();
          }}>
          Seçili sayacı Tekâmül’de aç ↗
        </a>}
      {!online && <button type="button" className="tek-focus-back" disabled={waiting > 0} onClick={onClose}>Sayaç bölümüne dön</button>}
    </dialog>
  );
}
