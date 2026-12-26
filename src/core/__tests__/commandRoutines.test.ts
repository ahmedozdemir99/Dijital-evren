import { test } from 'node:test';
import assert from 'node:assert/strict';
import { carryOverTasks, dueRoutineTasks, parseRoutines, streak } from '../services/commandRoutines';

const task = (id: string, done = false) => ({ id, title: id, label: '', url: '', done });

test('tekrarlayan görev yalnız kendi gününde ve bir kez eklenir', () => {
  const routines = parseRoutines([{ id: 'rt-a', title: 'Oku', days: [0] }, { id: 'x', title: 'geçersiz', days: [0] }]);
  assert.equal(routines.length, 1);
  assert.equal(dueRoutineTasks(routines, '2026-12-28', []).length, 1); // Pazartesi
  assert.equal(dueRoutineTasks(routines, '2026-12-27', []).length, 0);
  assert.equal(dueRoutineTasks(routines, '2026-12-28', [], ['rt-a']).length, 0);
});
test('dünden yalnız tamamlanmamış kendi görevleri aktarılır', () => {
  const log = { '2026-12-25': { note: '', items: [task('m1'), task('m2', true), task('talk'), task('rt-a')] } };
  assert.deepEqual(carryOverTasks(log, '2026-12-26').map(t => t.id), ['m1']);
});
test('seri, henüz işaretlenmemiş bugünle bozulmaz', () => {
  const done = new Set(['2026-12-25', '2026-12-24']);
  assert.equal(streak(d => done.has(d), '2026-12-26'), 2);
});
