import assert from 'node:assert/strict';
import test from 'node:test';
import {emptyDay,emptyJournal,gunceGame,gunceToday,journalHatim,mergeJournal,moveDay,readJournal,serializeJournal,type Journal} from '../services/gunce';
test('Istanbul midnight, leap day, and 14 daily games',()=>{
  assert.equal(gunceToday(new Date('2026-12-11T20:59:59Z')),'2026-12-11');
  assert.equal(gunceToday(new Date('2026-12-11T21:00:00Z')),'2026-12-12');
  assert.equal(moveDay('2028-02-28',1),'2028-02-29');
  const games=Array.from({length:14},(_,i)=>gunceGame(moveDay('2026-12-12',i)));
  assert.equal(new Set(games.map(g=>g.path)).size,14);
  assert.deepEqual(gunceGame(moveDay('2026-12-12',14)),games[0]);
});
test('Hatim can be corrected or restarted and remains historical',()=>{
  const j:Journal={plans:[],days:{'2026-12-10':{...emptyDay(),hatim:30},'2026-12-12':{...emptyDay(),hatim:0}}};
  assert.equal(journalHatim(j,'2026-12-09'),undefined);
  assert.equal(journalHatim(j,'2026-12-11'),30);
  assert.equal(journalHatim(j,'2026-12-12'),0);
});
test('backup does not replace existing records and rejects malformed values',()=>{
  const id='fcd6b60f-9198-4f25-b6d9-3c71a28f973d';
  const plan={id,kind:'kitap' as const,title:'Örnek',goal:20,archived:true};
  const j:Journal={plans:[plan],days:{'2026-12-12':{values:{[id]:18},checks:{poem:false}}}};
  const k:Journal={plans:[plan],days:{'2026-12-12':{values:{[id]:37},checks:{poem:true,game:true}}}};
  assert.deepEqual(readJournal(serializeJournal(j)),j);
  assert.deepEqual(mergeJournal(j,k).days['2026-12-12'],{values:{[id]:18},checks:{poem:false,game:true}});
  assert.throws(()=>readJournal(serializeJournal({...emptyJournal(),days:{'2026-02-29':emptyDay()}})));
  assert.throws(()=>readJournal(serializeJournal({...emptyJournal(),days:{'2026-12-12':{...emptyDay(),hatim:31}}})));
});
