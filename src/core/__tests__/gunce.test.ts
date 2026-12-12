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

test('two distinct esma rotate at the daily boundary',async()=>{
  const {dailyEsma}=await import('../services/gunceEsma');
  assert.deepEqual(dailyEsma('2026-12-12'),['Allah','Er-Rahmân']);
  assert.deepEqual(dailyEsma('2026-12-13'),['Er-Rahîm','El-Melik']);
  const values=new Set<string>();
  for(let i=0;i<50;i++){const a=dailyEsma(moveDay('2026-12-12',i));assert.notEqual(...a);a.forEach(x=>values.add(x));}
  assert.equal(values.size,99);
});

test('reading imports deduplicate sessions, keep track of İstanbul day, and retain only reading data',async()=>{
  const {libraryFromBackup,mergeReading,libraryForDay,readLibraryFile}=await import('../services/gunceLibrary');
  const content={version:'1.0.0', userBooks:[{id:'b-1',title:'Bir kitap',currentPage:124,totalPages:200,status:'reading',userNotes:'private note'}],
    readingSessions:[{id:'r-1',bookId:'b-1',bookTitle:'Bir kitap',date:'2026-12-11',createdAt:'2026-12-11T22:30:00Z',pagesRead:12}],
    quotations:[{text:'not copied'}],userProfile:{email:'not copied'},};
  const a=await readLibraryFile(new Blob([JSON.stringify(content)]));
  const b=libraryFromBackup(JSON.stringify(content));
  assert.equal(libraryForDay(mergeReading(a,b),'2026-12-12','2026-12-12').total,12);
  assert.equal(libraryForDay(a,'2026-12-12','2026-12-12').books[0].page,124);
  assert.equal(libraryForDay(a,'2026-12-11','2026-12-12').total,0);
  assert.ok(!JSON.stringify(a).includes('private note'));
  assert.ok(!JSON.stringify(a).includes('not copied'));
  assert.throws(()=>libraryFromBackup(JSON.stringify({version:'1.0.0'})));
});
