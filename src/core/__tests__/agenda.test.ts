import test from 'node:test';
import assert from 'node:assert/strict';
import { agendaToday, agendaWeek, checkedAgenda, isAgendaDate, mergeAgenda, orderAgenda, readAgendaBackup, shiftAgendaDay, type AgendaEntry } from '../services/agenda';
const first: AgendaEntry = { id: 'a', title: 'Deneme sonuçlarını gir', date: '2026-12-11', time: '09:00', appId: 'deneme-analiz', done: false };
test('ajanda Türkiye gününü yıl değişiminde ve haftayı pazartesiye göre hesaplar', () => {
  assert.equal(agendaToday(new Date('2026-12-31T20:59:59Z')), '2026-12-31');
  assert.equal(agendaToday(new Date('2026-12-31T21:00:00Z')), '2027-01-01');
  assert.equal(shiftAgendaDay('2026-12-31', 1), '2027-01-01');
  assert.deepEqual(agendaWeek('2027-01-03'), { start: '2026-12-28', end: '2027-01-03' });
  assert.deepEqual(agendaWeek('2027-01-03', 1), { start: '2027-01-04', end: '2027-01-10' });
});
test('geçersiz tarihler, saatler ve mükerrer ID kayıtları reddedilir', () => {
  assert.equal(isAgendaDate('2026-02-29'), false);
  assert.equal(isAgendaDate('2028-02-29'), true);
  assert.throws(() => checkedAgenda([first, first]));
  assert.throws(() => checkedAgenda([{ ...first, time: '25:00' }]));
  assert.throws(() => checkedAgenda([{ ...first, appId: 'javascript:foo()' }]));
});
test('yedek aktarımı var olan kayıtları değiştirmez ve yabancı biçimi reddeder', () => {
  const second = { ...first, id: 'b' };
  const entries = readAgendaBackup(JSON.stringify({ type: 'evrenim-agenda', version: 1, entries: [{ ...first, title: 'Geçersiz kopya' }, second] }));
  assert.deepEqual(mergeAgenda([first], entries), [first, second]);
  assert.throws(() => readAgendaBackup(JSON.stringify({ type: 'other', version: 1, entries: [first] })));
});
test('açık planlar önce, aynı güne ait planlar saat sırasıyla gelir', () => {
  const done = { ...first, id: 'c', done: true };
  const later = { ...first, id: 'd', time: '' };
  assert.deepEqual(orderAgenda([done, later, first]).map(x => x.id), ['a', 'd', 'c']);
});
