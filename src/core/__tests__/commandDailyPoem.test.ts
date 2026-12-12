import test from 'node:test';
import assert from 'node:assert/strict';
import { commandPoemTask, istanbulDay, pickDailyPoem, readPoemCatalogue } from '../services/commandDailyPoem';

const authors = [{ id: 'writer', name: 'Şair' }];
const poem = (id: string, flags = {}) => ({ id, title: id, authorId: 'writer', ...flags });

test('günün şiiri Istanbul gece yarısında değişir ve Şiir Deryası seçim sırasını korur', () => {
  const before = new Date('2026-12-12T20:59:59Z');
  const after = new Date('2026-12-12T21:00:00Z');
  assert.equal(istanbulDay(before), '2026-12-12');
  assert.equal(istanbulDay(after), '2026-12-13');
  const publicDaily = ['one', 'two', 'three', 'four'];
  const catalogue = readPoemCatalogue({
    authors, poems: [
      poem('not-readable', { daily: true }), poem('readable', { text: 'x' }),
      poem('private', { text: 'x', daily: true, personal: true }),
      ...publicDaily.map(id => poem(id, { daily: true, text: 'x' })),
    ],
  });
  for (const when of [before, after]) {
    const day = istanbulDay(when);
    const expected = publicDaily[(Date.parse(day) / 86_400_000 + 13) % publicDaily.length];
    assert.equal(pickDailyPoem(catalogue, day)?.id, expected);
  }
  assert.notEqual(pickDailyPoem(catalogue, istanbulDay(before))?.id, pickDailyPoem(catalogue, istanbulDay(after))?.id);
});

test('şiir seçimi günlük havuz yoksa okunabilir şiire ve ilk herkese açık kayda düşer', () => {
  const c = (poems: unknown[]) => readPoemCatalogue({ authors, poems });
  const day = '2026-12-12';
  assert.equal(pickDailyPoem(c([poem('no-text'), poem('with-text', { text: 'x' })]), day)?.id, 'with-text');
  assert.equal(pickDailyPoem(c([poem('no-text'), poem('another')]), day)?.id, 'no-text');
  assert.equal(pickDailyPoem(c([]), day), undefined);
});

test('günlük şiir tam metne açılır, mevcut tamamlanma ve kişisel görevler korunur', () => {
  const day = '2026-12-12';
  const task = { id: 'poem', title: 'Eski başlık', label: 'Günün şiiri', url: '/modul/siir-deryasi', done: true };
  const next = commandPoemTask(task, day, day, { id: 'one', title: 'Şiir', author: 'Şair' });
  assert.equal(next.title, 'Şiir · Şair');
  assert.equal(next.url, 'https://siir-deryasi.pages.dev/#kesfet/one');
  assert.equal(next.done, true);
  assert.equal(commandPoemTask(task, day, day).url, 'https://siir-deryasi.pages.dev/#gunun-siiri');
  assert.equal(commandPoemTask(task, '2026-12-11', day).url, '');
  const custom = { ...task, id: 'custom-poem' };
  assert.equal(commandPoemTask(custom, day, day), custom);
});
