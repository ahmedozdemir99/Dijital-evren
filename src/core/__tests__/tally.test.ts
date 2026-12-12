import test from 'node:test';
import assert from 'node:assert/strict';
import { stats, lastPage } from '../services/tally.ts';
test('Çetele, her maddeyi eşit sayar ve boş günü sıfır gösterir', () => {
  const tasks = Array.from({ length: 8 }, (_, i) => ({ done: i < 6 }));
  assert.deepEqual(stats(tasks), { n: 8, d: 6, p: 75 });
  assert.equal(stats([]).p, 0);
  tasks[0].done = false;
  assert.equal(stats(tasks).p, 63);
  assert.equal(
    stats([{ done: true }, ...Array(9).fill({ done: false })]).p,
    10,
  );
});
test('Eklenen sayfa ve son sayfa girişleri kitap sınırlarını korur', () => {
  assert.equal(lastPage(32, 120, 10, true), 42);
  assert.equal(lastPage(32, 120, 42, false), 42);
  assert.equal(lastPage(32, 120, 88, true), 120);
  for (const n of [0, -5, 1.2, 89, NaN])
    assert.equal(lastPage(32, 120, n, true), null);
  assert.equal(lastPage(32, 120, 31, false), null);
});
import { readLibraryFile } from '../services/readingImport.ts';
test('Dijital Kütüphanem yedeğinden yalnızca okuma bilgilerini alır', async () => {
  const book = {
    id: 'abc',
    title: 'Deneme',
    currentPage: 40,
    totalPages: 220,
    status: 'reading',
    notes: 'test',
  };
  const data = await readLibraryFile(
    new Blob([
      JSON.stringify({
        version: '1.0.0',
        userBooks: [book, { ...book, id: 'demo', isDemo: true }],
        readingSessions: [],
      }),
    ]),
  );
  assert.deepEqual(data.books, [
    { id: 'abc', title: 'Deneme', page: 40, total: 220, reading: true },
  ]);
  await assert.rejects(readLibraryFile(new Blob(['{}'])));
});

import {activeTasks} from '../services/tally.ts';
test('Eski otomatik okuma görevleri çetele ve yüzdeden çıkar, kişisel görevler kalır',()=>{
 const items=['book-cloud:uid:a','book-local-id','quote','personal'].map((id,i)=>({id,done:i===2}));
 assert.deepEqual(activeTasks(items).map(t=>t.id),['quote','personal']);
 assert.equal(stats(activeTasks(items)).p,50);
});
