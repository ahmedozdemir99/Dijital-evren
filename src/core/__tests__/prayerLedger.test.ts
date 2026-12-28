import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayScoreItems, removeManualQaza, purgeMistakenQaza, PRAYER_LEDGER_KEY, markPrayer, mergeLedgers, parseLedger, prayerAndTekItems, sweepLedger } from '../services/prayerLedger';
import { COMMAND_FORMAT, mergeCommandBackup, parseCommandBackup } from '../services/commandBackup';
import { formatCommandContext } from '../../../functions/api/ai/assist';

const start = { days: { '2026-12-24': { Sabah: true } }, qaza: [], lastSweep: '2026-12-24' };

test('Açılmayan günlerin farzları da kazaya yazılır ve ikinci kez eklenmez', () => {
  const swept = sweepLedger(start, '2026-12-27');
  assert.equal(swept.qaza.length, 14);
  assert.equal(sweepLedger({ ...swept, lastSweep: '2026-12-24' }, '2026-12-27').qaza.length, 14);
});

test('Bugünün farzları gün bitmeden kazaya eklenmez', () => {
  const today = { days: { '2026-12-28': {} }, qaza: [], lastSweep: '2026-12-28' };
  const swept = sweepLedger(today, '2026-12-28');
  assert.equal(swept.qaza.length, 0);
  assert.deepEqual(swept.days['2026-12-28'], {});
  const nextDaySweep = sweepLedger(today, '2026-12-29');
  assert.equal(nextDaySweep.qaza.length, 5);
  assert.ok(nextDaySweep.qaza.every(item => item.date === '2026-12-28'));
});

test('Dünün işareti kaza listesini günceller', () => {
  const swept = sweepLedger(start, '2026-12-25');
  const marked = markPrayer(swept, '2026-12-24', 'Yatsı', true, '2026-12-25');
  assert.ok(!marked.qaza.some(q => q.prayer === 'Yatsı'));
  const undone = markPrayer(marked, '2026-12-24', 'Yatsı', false, '2026-12-25');
  assert.equal(undone.qaza.filter(q => q.prayer === 'Yatsı').length, 1);
});

test('Yedek namaz kayıtlarını taşır, mevcut işareti korur, eski yedek de açılır', () => {
  const current = { days: { '2026-12-24': { Sabah: false } }, qaza: [], lastSweep: '2026-12-27' };
  const incoming = sweepLedger(start, '2026-12-25');
  const merged = mergeLedgers(current, incoming);
  assert.equal(merged.days['2026-12-24'].Sabah, false);
  assert.equal(merged.lastSweep, '2026-12-25');
  const file = JSON.stringify({ format: COMMAND_FORMAT, log: {}, tek: {}, prayers: incoming });
  assert.deepEqual(parseCommandBackup(file).prayers, incoming);
  assert.equal(parseCommandBackup('{}').prayers, undefined);
  assert.deepEqual(mergeCommandBackup({ log: {}, tek: {} }, parseCommandBackup(file)).prayers, incoming);
  assert.throws(() => parseLedger({ days: { bad: {} }, qaza: [], lastSweep: 'x' }));
});

test('Defter varsa Tekâmül’ün beş namaz sayacı yerine geçer', () => {
  const tek = Array.from({ length: 7 }, () => ({ done: true }));
  assert.equal(prayerAndTekItems(start, '2026-12-24', tek).tek.length, 2);
  assert.equal(prayerAndTekItems(start, '2026-12-24', tek).farz.length, 5);
  assert.equal(prayerAndTekItems(start, '2026-12-01', tek).tek.length, 7);
});

test('31 günlük görev özeti asistana sığar', () => {
  const items = Array.from({ length: 16 }, (_, i) => ({ title: 'Günlük görev başlığı ' + i, label: 'Kur’an meali', done: i % 2 === 0 }));
  const days = Array.from({ length: 31 }, (_, i) => ({ day: '2026-10-' + String(i + 1).padStart(2, '0'), items }));
  const text = formatCommandContext(days);
  assert.equal(text.split('\n').length, 31);
  assert.ok(text.startsWith('2026-10-31'));
});

test('Ana ekran ve Komuta Merkezi bugünün beş farzını aynı sayar', () => {
  assert.equal(dayScoreItems({ days: {} }, '2026-12-27', '2026-12-27', [{ done: true }], []).length, 6);
  assert.equal(dayScoreItems({ days: {} }, '2026-12-01', '2026-12-27', [{ done: true }], []).length, 1);
});

test('Geri al yalnızca elle eklenen kazayı siler', () => {
  const ledger = { days: {}, lastSweep: '2026-12-28', qaza: [
    { id: '2026-12-27-Sabah', date: '2026-12-27', prayer: 'Sabah', completed: false },
    { id: 'manual-1', date: '2026-12-28', prayer: 'Sabah', completed: false },
  ] };
  const once = removeManualQaza(ledger, 'Sabah');
  assert.deepEqual(once.qaza.map(q => q.id), ['2026-12-27-Sabah']);
  assert.equal(removeManualQaza(once, 'Sabah'), once);
});

test('Sehven tamamlanan kazalar bir kez silinir, bekleyenler kalır', () => {
  const data: Record<string, string> = {};
  const storage = { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; } };
  const qaza = [
    { id: 'a', date: '2026-12-27', prayer: 'Öğle', completed: false },
    { id: 'b', date: '2026-12-27', prayer: 'Yatsı', completed: true },
  ];
  data[PRAYER_LEDGER_KEY] = JSON.stringify({ days: {}, qaza, lastSweep: '2026-12-28' });
  purgeMistakenQaza(storage);
  assert.deepEqual(JSON.parse(data[PRAYER_LEDGER_KEY]).qaza.map((q: { id: string }) => q.id), ['a']);
  data[PRAYER_LEDGER_KEY] = JSON.stringify({ days: {}, qaza, lastSweep: '2026-12-28' });
  purgeMistakenQaza(storage);
  assert.equal(JSON.parse(data[PRAYER_LEDGER_KEY]).qaza.length, 2);
});
