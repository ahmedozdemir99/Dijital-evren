import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyStep, dailyTasks, istanbulDay, readDailyChecks } from '../services/dailyTasks';
import { INDEPENDENT_APPLICATIONS } from '../../integrations/shared/liveApplications';

test('Türkiye günü tam gece yarısında ve yıl geçişinde yenilenir', () => {
  assert.equal(istanbulDay(new Date('2026-12-31T20:59:59Z')), '2026-12-31');
  assert.equal(istanbulDay(new Date('2026-12-31T21:00:00Z')), '2027-01-01');
});
test('öneri gün içinde sabit, havuzda çeşit varsa ertesi gün farklıdır', () => {
  const task = dailyTasks[0];
  assert.equal(dailyStep(task, '2026-12-11'), dailyStep(task, '2026-12-11'));
  assert.notEqual(dailyStep(task, '2026-12-11'), dailyStep(task, '2026-12-12'));
});
test('geçmiş, bozuk ve tanınmayan kayıtlar işaretlenmez', () => {
  const raw = JSON.stringify({ day: '2026-12-11', checks: ['oyun-kulubu', 'oyun-kulubu', 'fake'] });
  assert.deepEqual(readDailyChecks(raw, '2026-12-11'), ['oyun-kulubu']);
  assert.deepEqual(readDailyChecks(raw, '2026-12-12'), []);
  assert.deepEqual(readDailyChecks('{', '2026-12-11'), []);
});
test('her görev tek bir kayıt ve mevcut bir bağımsız uygulama kullanır', () => {
  assert.equal(new Set(dailyTasks.map((task) => task.appId)).size, dailyTasks.length);
  for (const task of dailyTasks) {
    assert.ok(Object.hasOwn(INDEPENDENT_APPLICATIONS, task.appId), task.appId);
    assert.ok(task.steps.every(Boolean));
  }
});
