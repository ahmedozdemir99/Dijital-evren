import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectBook } from '../services/readingProgress.ts';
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
test('Her iki bulut biçiminde yeni sayfa değeri doğrudan görüntülenir', () => {
  for (const source of ['snapshot', 'individual'] as const) {
    const [first] = projectBook(owned, 'owner', source);
    const [next] = projectBook({ ...owned, currentPage: 47 }, 'owner', source);
    assert.equal(first.currentPage, 32);
    assert.equal(next.currentPage, 47);
    assert.equal(next.id, first.id);
    assert.equal(next.totalPages, 90);
  }
});
