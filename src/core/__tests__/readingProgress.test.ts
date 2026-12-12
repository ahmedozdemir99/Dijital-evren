import { test } from 'node:test';
import assert from 'node:assert/strict';
import { progressPatch, projectBook } from '../services/readingProgress.ts';
const owned = {
  id: 'a',
  userId: 'owner',
  title: 'Deneme',
  author: 'Okur',
  currentPage: 32,
  totalPages: 90,
  status: 'reading',
  notes: 'koru',
};
const [book] = projectBook(owned, 'owner', 'snapshot');
const patch = (rows: (typeof owned)[], n: number) =>
  progressPatch(rows, book, n, '2026-12-12', '2026-12-12T14:00:00Z', 'session');
test('Kitaplık görünümüne yalnızca geçerli, kullanıcıya ait kitaplar girer', () => {
  assert.equal(projectBook(owned, 'another', 'individual').length, 0);
  for (const diff of [
    { isDemo: true },
    { isArchived: true },
    { status: 'paused' },
    { currentPage: 94 },
  ])
    assert.deepEqual(
      projectBook({ ...owned, ...diff }, 'owner', 'snapshot'),
      [],
    );
  assert.ok(!('notes' in book));
});
test('Sayfa artışı oturuma işlenir ve diğer kayıtlar korunur', () => {
  const other = { ...owned, id: 'b' };
  const { updated, session } = patch([owned, other], 47);
  assert.equal(session.pagesRead, 15);
  assert.equal(updated[0].currentPage, 47);
  assert.equal(updated[0].notes, 'koru');
  assert.equal(updated[1], other);
  assert.equal(owned.currentPage, 32);
  assert.equal(patch([owned], 90).updated[0].status, 'completed');
});
test('Güncel olmayan, yinelenen ve sınır dışı girişler reddedilir', () => {
  assert.throws(() => patch([{ ...owned, currentPage: 55 }], 49));
  assert.throws(() => patch([owned, owned], 45));
  for (const n of [31, 32, 93, 44.2]) assert.throws(() => patch([owned], n));
});
