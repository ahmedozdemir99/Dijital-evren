import test from 'node:test';
import assert from 'node:assert/strict';
import { readyCommandTasks } from '../services/commandReadyTasks';

const poem = {id:'poem', title:'Günün şiiri', label:'Şiir', url:'https://siir-deryasi.pages.dev/#gunun-siiri', done:false};
test('Hazır görevler aynı çetele maddesini veya aynı günlük şiiri iki kez önermez', () => {
  assert.equal(readyCommandTasks([poem, poem], [], () => true).filter(t => t.id === 'poem').length, 1);
  assert.ok(!readyCommandTasks([poem], [poem], () => true).some(t => t.id === 'poem'));
});
test('Hazır görevler doğru uygulama bölümünü kullanır ve kapalı modülü önermez', () => {
  const options = readyCommandTasks([], [], () => true);
  assert.equal(options.find(t => t.id === 'ready-reading')?.url, 'https://dijital-k-t-phanem.ai.studio/?tab=today');
  assert.equal(options.find(t => t.id === 'ready-hatim')?.url, 'https://tekamul-yolunda.vercel.app/#progress');
  assert.equal(options.find(t => t.id === 'ready-zikir')?.url, 'https://tekamul-yolunda.vercel.app/#zikir');
  assert.ok(!readyCommandTasks([], [], id => id !== 'tekamul-yolunda-v4').some(t => t.id === 'ready-hatim'));
});
