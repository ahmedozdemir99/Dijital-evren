import { useState } from 'react';
import type { Routine } from '../core/services/commandRoutines';

const names = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

export function CommandRoutinePanel({ routines, onChange }: { routines: Routine[]; onChange: (next: Routine[]) => void }) {
  const [title, setTitle] = useState('');
  const [days, setDays] = useState([0, 1, 2, 3, 4, 5, 6]);
  return (
    <section className="cm-box" aria-label="Tekrarlayan görevler">
      <h2>Tekrarlayan görevler</h2>
      {routines.map((r) => (
        <div className="cm-line" key={r.id}>
          <span>{r.title} · {r.days.length === 7 ? 'Her gün' : r.days.map((d) => names[d]).join(', ')}</span>
          <button type="button" className="cm-soft" onClick={() => {
            if (confirm('Bu tekrarlayan görev silinsin mi? Geçmiş günlerdeki kayıtlar kalır.')) onChange(routines.filter((x) => x.id !== r.id));
          }}>Sil</button>
        </div>
      ))}
      <form className="mt-2 space-y-2" onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim() || !days.length) return;
        onChange([...routines, { id: 'rt-' + Date.now().toString(36), title: title.trim(), days: [...days].sort() }]);
        setTitle('');
      }}>
        <input aria-label="Tekrarlayan görev adı" className="min-h-11 w-full rounded-lg border px-3 text-slate-900" maxLength={400} placeholder="Örn. 20 sayfa kitap oku" value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="flex flex-wrap gap-1" role="group" aria-label="Tekrar günleri">
          {names.map((name, i) => (
            <button type="button" key={name} aria-pressed={days.includes(i)} className={days.includes(i) ? 'cm-gold' : 'cm-soft'}
              onClick={() => setDays((old) => (old.includes(i) ? old.filter((d) => d !== i) : [...old, i]))}>{name}</button>
          ))}
        </div>
        <button type="submit" className="cm-gold" disabled={!title.trim() || !days.length}>Ekle</button>
      </form>
    </section>
  );
}
