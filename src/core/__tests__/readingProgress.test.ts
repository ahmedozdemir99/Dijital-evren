import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectBook, readingShelf, selectReadingBooks } from '../services/readingProgress.ts';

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
    { status: 'bilinmiyor' },
    { currentPage: 94 },
  ]) {
    assert.deepEqual(projectBook({ ...owned, ...diff }, 'owner', 'snapshot'), []);
  }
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

test('Canlı userBooks aynı kitabın eski anlık görüntüsüne önceliklidir', () => {
  const [legacy] = projectBook(
    { ...owned, currentPage: 4 },
    'owner',
    'snapshot',
  );
  const [live] = projectBook(
    { ...owned, currentPage: 68 },
    'owner',
    'individual',
  );
  assert.deepEqual(selectReadingBooks([legacy], [live], true), [live]);
});

test('Canlı koleksiyon eksik kitap içeriyorsa anlık görüntüdeki diğer kitaplar korunur', () => {
  const [legacyOnly] = projectBook(
    { ...owned, id: 'legacy', title: 'Eski kayıt', currentPage: 4 },
    'owner',
    'snapshot',
  );
  const [live] = projectBook(
    { ...owned, currentPage: 68 },
    'owner',
    'individual',
  );
  assert.deepEqual(selectReadingBooks([legacyOnly, book], [live], true), [
    legacyOnly,
    live,
  ]);
});

test('Canlı koleksiyon hazır değilse anlık görüntü korunur', () => {
  assert.deepEqual(selectReadingBooks([book], [], false), [book]);
});

test('Canlı koleksiyon boş olsa da eski okuma anlık görüntüsü kaybolmaz', () => {
  assert.deepEqual(selectReadingBooks([book], [], true), [book]);
});

test('Duraklatılan ve okunacak kitaplar kendi durumuyla gelir', () => {
  assert.equal(projectBook({ ...owned, status: 'paused' }, 'owner', 'snapshot')[0].status, 'paused');
  assert.equal(projectBook({ ...owned, status: 'want_to_read', currentPage: 0 }, 'owner', 'snapshot')[0].status, 'want_to_read');
});

test('Cihazdaki eski kopya buluttaki güncel ilerlemeyi gizlemez, kitap tekrarlanmaz', () => {
  const local = { id: 'l', title: 'DENEME ', currentPage: 10, totalPages: 90, status: 'okunuyor' };
  assert.deepEqual(readingShelf([local], [book]).map((b) => b.currentPage), [32]);
  assert.deepEqual(readingShelf([{ ...local, currentPage: 40 }], [book]).map((b) => b.currentPage), [40]);
  assert.deepEqual(readingShelf([local], [{ ...book, status: 'completed', currentPage: 90 }]), []);
});
