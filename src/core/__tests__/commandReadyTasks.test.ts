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

test('Hazır görev seçicisi uygulamaya göre gerçekten farklı seçenekler gösterir', () => {
  const all = () => true;
  const tekamul = readyCommandTasks([poem], [], all, 'tekamul-yolunda-v4');
  assert.deepEqual(tekamul.map(t => t.id), ['ready-hatim', 'ready-zikir', 'ready-rabita', 'ready-murakabe', 'ready-prayer']);
  const siir = readyCommandTasks([poem], [], all, 'siir-deryasi');
  assert.deepEqual(siir.map(t => t.id), ['poem', 'ready-poetry-browse']);
  assert.equal(siir[0].url, poem.url);
  assert.deepEqual(readyCommandTasks([poem], [], id => id !== 'siir-deryasi', 'siir-deryasi'), []);
  assert.equal(readyCommandTasks([], [], all, 'konu-kartlari')[0].url, 'https://konu-kartlari.pages.dev/#konu-arsivi');
});

test('Oyun Kulübü aynı oyun adresini günün oyunundan ayrı ikinci bir görev olarak önermez', () => {
  const game = {id:'game', title:'Resfebe · Bir tur oyna', label:'Günün oyunu', url:'https://turnuva-satranc.vercel.app/?oyun=rebus', done:false};
  const picks = () => true;
  assert.equal(readyCommandTasks([game], [], picks, 'oyun-kulubu').filter(t => t.url === game.url).length, 1);
  const remaining = readyCommandTasks([game], [game], picks, 'oyun-kulubu');
  assert.ok(!remaining.some(t => t.url === game.url));
  assert.ok(remaining.some(t => t.url === 'https://turnuva-satranc.vercel.app/?oyun=sudoku'));
});


test('Salavat görevi yalnızca cuma günü önerilir; Esmâ görevi her gün kalır', () => {
  const enabled = () => true;
  const friday = readyCommandTasks([], [], enabled, 'tekamul-yolunda-v4', '2026-12-25').map(t => t.id);
  const sunday = readyCommandTasks([], [], enabled, 'tekamul-yolunda-v4', '2026-12-27').map(t => t.id);
  assert.ok(friday.some(id => id.startsWith('ready-salavat-')));
  assert.ok(!sunday.includes('ready-salavat'));
  assert.ok(friday.includes('ready-zikir'));
  assert.ok(sunday.includes('ready-zikir'));
});


test('Cuma günü Esmâ yerine 100 metinlik salavat havuzundan haftalık öneri çıkar', async () => {
  const { fridaySalawat } = await import('../services/commandReadyTasks');
  assert.equal(fridaySalawat.length, 100);
  assert.equal(new Set(fridaySalawat).size, 100);
  const enabled = () => true;
  const friday = readyCommandTasks([], [], enabled, 'tekamul-yolunda-v4', '2026-12-25');
  assert.ok(friday.some(t => t.id.startsWith('ready-salavat-')));
  assert.ok(!friday.some(t => t.id === 'ready-zikir'));
  const sunday = readyCommandTasks([], [], enabled, 'tekamul-yolunda-v4', '2026-12-27');
  assert.ok(sunday.some(t => t.id === 'ready-zikir'));
  assert.ok(!sunday.some(t => t.id.startsWith('ready-salavat-')));
  const nextFriday = readyCommandTasks([], [], enabled, 'tekamul-yolunda-v4', '2026-12-25');
  assert.equal(friday.find(t => t.id.startsWith('ready-salavat-'))?.title, nextFriday.find(t => t.id.startsWith('ready-salavat-'))?.title);
});


test('Komuta Merkezi Tekâmül görevlerinde cuma virdini salavatla değiştirir ve rabıta/murakabeyi korur', () => {
  const enabled = () => true;
  const friday = readyCommandTasks([], [], enabled, 'tekamul-yolunda-v4', '2026-12-25');
  assert.ok(friday.some(t => t.id.startsWith('ready-salavat-')));
  assert.ok(!friday.some(t => t.id === 'ready-zikir'));
  assert.ok(friday.some(t => t.id === 'ready-rabita'));
  assert.ok(friday.some(t => t.id === 'ready-murakabe'));
  const weekday = readyCommandTasks([], [], enabled, 'tekamul-yolunda-v4', '2026-12-27');
  assert.ok(weekday.some(t => t.id === 'ready-zikir'));
  assert.ok(!weekday.some(t => t.id.startsWith('ready-salavat-')));
});
