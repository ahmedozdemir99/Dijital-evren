import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeShare, parseShare } from '../services/ezberShare';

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
