import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Moon, Sprout } from 'lucide-react';
import {
  dailyCounts,
  suggestions,
  goals,
  saveTek,
  type Summary,
} from '../core/services/tekamul';
import { openTek } from '../core/services/tekamulLink';
const prayers = [
  'Sabah',
  'Öğle',
  'İkindi',
  'Akşam',
  'Yatsı',
  'Evvabin',
  'Teheccüd',
  'Duha',
  'Kuşluk',
];
export function TekamulPanel({
  data: s,
  day,
  today,
}: {
  data?: Summary;
  day: string;
  today: string;
}) {
  const [warning, warn] = useState('');
  useEffect(() => {
    const error = () => warn('Bu tarayıcıya ilerleme kaydedilemedi.');
    window.addEventListener('tekamul-storage-error', error);
    return () => window.removeEventListener('tekamul-storage-error', error);
  }, []);
  const launch = (tab: string) =>
    warn(
      openTek(tab)
        ? ''
        : 'Tekâmül Yolunda için yeni sekme açılmasına izin ver.',
    );
  const friday = new Date(day + 'T12:00:00').getDay() === 5;
  const counts = s ? dailyCounts(s) : null;
  const full = s?.targets.length === 3;
  const items =
    day === today
      ? suggestions(day).map((name, i) => {
          const actual = full
            ? s?.targets[i]
            : friday
              ? i === 2
                ? s?.targets[0]
                : undefined
              : i < 2
                ? s?.targets[i]
                : undefined;
          return actual || { name, count: null, goal: 0 };
        })
      : s?.targets || [];
  const goalList = goals(s);
  const tiles = [
    ['Vird', counts?.vird, 'adet'],
    ['Salavat', counts?.salavat, 'adet'],
    ['Esmâ', counts?.esma, 'adet'],
    ['Kur’an', counts?.quran, 'sayfa'],
    ['Ezber', s?.memory[1], 'kayıt'],
    ['Tekrar', s?.memory[2], 'kayıt'],
  ];
  return (
    <section className="cm-box tek">
      <div className="cm-line flex-wrap">
        <h2>
          <Sprout /> Tekâmül Yolunda
        </h2>
        <button className="cm-soft" onClick={() => launch('today')}>
          Uygulamayı aç <ArrowUpRight size={16} />
        </button>
      </div>
      <p className="mt-2">
        {s
          ? 'Son aktarım · ' +
            new Date(s.saved).toLocaleString('tr-TR', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })
          : day === today
            ? 'Bugünün sayaçlarını almak için Tekâmül Yolunda’yı buradan aç. İki sekme açıkken ilerlemen otomatik güncellenir.'
            : 'Bu tarih için aktarılmış kayıt yok.'}
      </p>
      {warning && <p role="alert">{warning}</p>}
      <div className="tek-grid">
        <div>
          <button className="tek-title" onClick={() => launch('zikir')}>
            <Moon size={16} />
            Günün Esmâları ve salavatı <ArrowUpRight size={14} />
          </button>
          {items.length ? (
            items.map((t, i) => (
              <div className="cm-stat" key={i}>
                <div className="cm-line flex-wrap">
                  <strong>
                    {(items.length === 3 ? i === 2 : friday)
                      ? 'Salavat'
                      : 'Esmâ ' + (i + 1)}{' '}
                    · {t.name}
                  </strong>
                  {t.count === null ? (
                    <span>Öneri · Sayaç bağlı değil</span>
                  ) : (
                    <span>
                      {t.count.toLocaleString('tr-TR')}{' '}
                      {t.goal > 0
                        ? '/ ' +
                          t.goal.toLocaleString('tr-TR') +
                          ' · %' +
                          Math.min(100, Math.floor((100 * t.count) / t.goal))
                        : 'adet'}
                    </span>
                  )}
                </div>
                {t.count !== null && t.goal > 0 && (
                  <>
                    <progress
                      aria-label={t.name}
                      value={Math.min(t.count, t.goal)}
                      max={t.goal}
                    />
                    <p className="mt-1">
                      {t.goal / 100} tesbih ·{' '}
                      {t.count >= t.goal
                        ? 'Tamamlandı'
                        : t.goal - t.count + ' kaldı'}
                    </p>
                  </>
                )}
              </div>
            ))
          ) : (
            <p className="mt-3">Bu tarih için sayaç kaydı yok.</p>
          )}
        </div>
        <div>
          <button className="tek-title" onClick={() => launch('checklist')}>
            Vakit namazları{' '}
            {s && '· ' + s.amounts.slice(0, 5).filter(Boolean).length + '/5'}{' '}
            <ArrowUpRight size={14} />
          </button>
          <div className="tek-times">
            {prayers.slice(0, 5).map((p, i) => (
              <span key={p} className={s?.amounts[i] ? 'tek-done' : ''}>
                {s?.amounts[i] ? (
                  <Check size={16} aria-label="Tamamlandı" />
                ) : s ? (
                  '○'
                ) : (
                  '—'
                )}
                {p}
              </span>
            ))}
          </div>
          <details>
            <summary>
              Nafileler ·{' '}
              {s ? s.amounts.slice(5, 9).filter(Boolean).length + '/4' : '—'}
            </summary>
            <p>
              {prayers
                .slice(5)
                .map((p, i) => (s?.amounts[i + 5] ? '✓ ' : '○ ') + p)
                .join(' · ')}
            </p>
          </details>
        </div>
      </div>
      <div className="tek-tiles">
        {tiles.map(([label, n, unit]) => (
          <button
            key={label}
            onClick={() =>
              launch(
                ['Kur’an', 'Ezber', 'Tekrar'].includes(String(label))
                  ? 'progress'
                  : 'checklist',
              )
            }
          >
            <span>{label}</span>
            <strong>{n ?? '—'}</strong>
            <span>{unit}</span>
          </button>
        ))}
      </div>
      {s && (
        <>
          <p>
            Çalışılan ezber · {s.memory[0]}　Kitap ·{' '}
            {Math.max(s.books, s.amounts[10])} sayfa
          </p>
          <label className="tek-opt">
            <input
              type="checkbox"
              checked={s.include}
              onChange={(e) => {
                try {
                  saveTek({ ...s, include: e.target.checked });
                } catch {
                  warn('Ayar kaydedilemedi.');
                }
              }}
            />{' '}
            Beş vakti ve hedefli sayaçları toplam ilerlemeye kat (
            {goalList.filter((g) => g.done).length}/{goalList.length})
          </label>
          <p>
            Çetele ve sayaç aynı çalışmayı gösteriyorsa yüksek değer kullanılır.
            Günlük sayılar bu tarayıcıda saklanır.
          </p>
        </>
      )}
    </section>
  );
}
