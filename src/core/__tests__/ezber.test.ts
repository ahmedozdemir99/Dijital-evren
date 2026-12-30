import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeShare, parseShare } from '../services/ezberShare';
import { mergeSunnah } from '../services/sunnah';
import { missingOnDevice } from '../services/backupPolicy';

test('the newest dua mark wins', () => {
  const merged = mergeShare({ 'Dua: A': ['Ezberlendi', 5], 'Dua: B': ['Çalışılıyor', 5] },
    { 'Dua: A': ['Çalışılıyor', 3], 'Dua: B': ['Ezberlendi', 9] });
  assert.equal(merged['Dua: A'][0], 'Ezberlendi');
  assert.equal(merged['Dua: B'][0], 'Ezberlendi');
});

test('foreign or damaged entries are dropped', () => {
  assert.deepEqual(parseShare({ x: ['Ezberlendi', 1], 'Dua: A': ['yanlış', 1], 'Dua: B': 'Ezberlendi', 'Dua: C': ['Ezberlendi', 2] }),
    { 'Dua: C': ['Ezberlendi', 2] });
});

test('records the cloud has and the device lacks are counted', () => {
  const bundle = (ids: string[]) => ({ data: { books: ids.map((id) => ({ id })) } }) as never;
  assert.equal(missingOnDevice(bundle(['a', 'b', 'c']), bundle(['b'])), 2);
});

test('sunnah ticks and learned hadith are merged without duplicates', () => {
  const merged = mergeSunnah({ days: { d: ['selam'] }, hadith: [2, 1] }, { days: { d: ['selam', 'duha'] }, hadith: [1, 3] });
  assert.deepEqual(merged, { days: { d: ['selam', 'duha'] }, hadith: [1, 2, 3] });
});
