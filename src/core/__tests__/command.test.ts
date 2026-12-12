import test from 'node:test';
import assert from 'node:assert/strict';
import { COMMAND_FORMAT, COMMAND_KEY, parseCommandBackup, mergeCommandBackup, persistCommandBackup } from '../services/commandBackup';
import { commandGames, commandPoem, commandMemory, commandTaskLink } from '../services/commandLinks';
import { TEK_KEY } from '../services/tekamul';

const day = '2026-12-12';
const item = { id:'one', title:'Oku', label:'Kişisel', url:'', done:true };
const oldLog = { [day]:{ items:[item], note:'' } };
const summary = { day, amounts:Array(14).fill(0), targets:[], quran:0, books:0, memory:[1,0,0], saved:123, include:true };

test('Komuta yedeği eski çeteleyi ve yeni Tekâmül özetini kabul eder', () => {
  assert.deepEqual(parseCommandBackup(JSON.stringify(oldLog)), {log:oldLog,tek:{}});
  const combined = {log:oldLog,tek:{[day]:summary}};
  assert.deepEqual(parseCommandBackup(JSON.stringify({format:COMMAND_FORMAT,...combined})), combined);
});

test('Bozuk tarih, geçersiz bağlantı ve bozuk özet reddedilir', () => {
  assert.throws(()=>parseCommandBackup(JSON.stringify({'2026-02-31':oldLog[day]})));
  for (const url of ['javascript:alert(1)','//elsewhere.test','/\\elsewhere.test']) {
    assert.throws(()=>parseCommandBackup(JSON.stringify({[day]:{items:[{...item,url}],note:''}})));
  }
  assert.throws(()=>parseCommandBackup(JSON.stringify({format:COMMAND_FORMAT,log:oldLog,tek:{[day]:{...summary,memory:[1,0,-1]}}})));
});

test('Geri yükleme aynı görev ve tarihte mevcut kaydı korur, yeni kayıtları ekler', () => {
  const before = {log:{[day]:{...oldLog[day], note:'Mevcut'}},tek:{[day]:summary}};
  const incoming = {log:{[day]:{items:[{...item,title:'Eski',done:false},{...item,id:'two'}],note:'Yedek'}},tek:{[day]:{...summary,saved:99},'2026-12-11':{...summary,day:'2026-12-11'}}};
  const merged = mergeCommandBackup(before,incoming);
  assert.deepEqual(merged.log[day],{items:[item,{...item,id:'two'}],note:'Mevcut'});
  assert.equal(merged.tek[day].saved,123);
  assert.equal(merged.tek['2026-12-11'].day,'2026-12-11');
});

test('İkinci kayıt yazılamazsa ilk kayıt eski durumuna döner', () => {
  const data = new Map([[COMMAND_KEY,'{}'],[TEK_KEY,'{}']]);
  const storage = {getItem:(k:string)=>data.get(k)??null,removeItem:(k:string)=>{data.delete(k);},setItem:(k:string,v:string)=>{if(k===TEK_KEY)throw new Error('quota');data.set(k,v);}};
  assert.throws(()=>persistCommandBackup({log:oldLog,tek:{[day]:summary}},storage));
  assert.equal(data.get(COMMAND_KEY),'{}');
  assert.equal(data.get(TEK_KEY),'{}');
});

test('Eski öneriler işaretlerini koruyarak doğru içeriğe açılır', () => {
  const fix = (id:string,title:string,url:string)=>commandTaskLink({...item,id,title,url});
  const game = fix('game','Resfebe · Bir tur oyna','https://zeka-pro-ligim.pages.dev/');
  assert.equal(game.url,'https://turnuva-satranc.vercel.app/?oyun=rebus');
  assert.equal(game.done,true);
  assert.equal(fix('memory','Tebbet suresini oku ve ezberden tekrarla','https://namaz-yolculugum.pages.dev/#sure-111').url,commandMemory);
  assert.equal(fix('poem','Eski öneri','https://siir-deryasi.pages.dev/').url,commandPoem);
  assert.equal(fix('poem','Arşivdeki şiir','/modul/siir-deryasi?record=1').url,'/modul/siir-deryasi?record=1');
  assert.equal(new Set(commandGames.map(g=>g[1])).size,14);
});

test('Kaldırılan uygulama bağlantısı pasif olur; geçmiş işaretleri ve yeni Tekâmül bağlantısı kalır', () => {
  const base = { id: 'ready-self-growth', title: 'Amel takibi', label: 'Muhasebe', done: true };
  for (const url of ['https://tek-mul-yolunda.pages.dev/#amel', 'https://preview.tek-mul-yolunda.pages.dev/', '/modul/tekamul-yolunda/calisma']) {
    assert.deepEqual(commandTaskLink({ ...base, url }), { ...base, url: '' });
  }
  const current = { ...base, id: 'ready-hatim', url: 'https://tekamul-yolunda.vercel.app/#progress' };
  assert.deepEqual(commandTaskLink(current), current);
});
