import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSummary, dailyCounts, counted } from '../services/tekamul.ts';
const day = '2026-12-12';
const input = {
  day,
  amounts: [1, 1, 1, 1, 0, 0, 0, 0, 0, 3, 5, 120, 200, 15],
  memory: [2, 1, 0],
  quran: 5,
  books: 0,
  targets: [
    { name: 'İlk', count: 100, goal: 100 },
    { name: 'İkinci', count: 155, goal: 500 },
  ],
  notes: 'private',
};
test('Aynı sayaç iki kez toplanmaz, kişisel metinler aktarılmaz', () => {
  const s = parseSummary(input, day)!;
  assert.equal('notes' in s, false);
  assert.deepEqual(dailyCounts(s), {
    friday: false,
    vird: 120,
    esma: 255,
    salavat: 15,
    quran: 5,
  });
  assert.equal(counted(s).length, 0);
  s.include = true;
  assert.equal(counted(s).length, 7);
  assert.equal(counted(s).filter((x) => x.done).length, 5);
});
test('Cuma salavatı Esmâ sayısına eklenmez', () => {
  const fri = '2026-12-11';
  const s = parseSummary(
    { ...input, day: fri, targets: input.targets.slice(0, 1) },
    fri,
  )!;
  assert.equal(dailyCounts(s).salavat, 100);
  assert.equal(dailyCounts(s).esma, 200);
});
test('Farklı gün, negatif ve bozuk veri kabul edilmez', () => {
  assert.equal(parseSummary(input, '2026-12-13'), null);
  assert.equal(parseSummary({ ...input, books: -1 }, day), null);
  assert.equal(parseSummary({ ...input, targets: [{}] }, day), null);
});
