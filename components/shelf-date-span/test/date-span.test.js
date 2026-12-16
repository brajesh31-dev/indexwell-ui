import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeCivilDate,civilDateToDay,civilDayToDate,normalizeShelfRecords,normalizeShelfRange,filterShelfRecords} from '../index.js';

const records=[
 {id:'end',title:'End',date:'2024-03-02'},
 {id:'first',title:'First',date:'2024-02-28'},
 {id:'leap',title:'Leap day',date:'2024-02-29'},
 {id:'later',title:'Later',date:'2024-03-03'}
];

test('accepts only strict canonical Gregorian civil dates',()=>{
 for(const date of ['0001-01-01','2024-02-29','2000-02-29','9999-12-31'])assert.equal(normalizeCivilDate(date),date);
 for(const date of ['0000-01-01','2023-02-29','1900-02-29','2100-02-29','2026-04-31','2026-13-01','2026-02-00','2026-2-02','2026-02-02Z','2026-02-02T00:00:00Z',' 2026-02-02 ',null])assert.equal(normalizeCivilDate(date),'',String(date));
});
test('uses integer civil days through the epoch, leap day, and year bounds',()=>{
 assert.equal(civilDateToDay('1970-01-01'),0);
 assert.equal(civilDateToDay('1969-12-31'),-1);
 assert.equal(civilDateToDay('2024-03-01')-civilDateToDay('2024-02-28'),2);
 for(const day of [-719162,-123456,-1,0,999,2932896])assert.equal(civilDateToDay(civilDayToDate(day)),day);
 assert.equal(civilDayToDate(2932897),'');assert.equal(civilDayToDate(.5),'');assert.equal(civilDateToDay('2022-02-29'),null);
});
test('validates ordered endpoints without coercing a missing or descending range',()=>{
 assert.deepEqual(normalizeShelfRange({start:'2024-02-29',end:'2024-02-29'}),{start:'2024-02-29',end:'2024-02-29'});
 assert.equal(normalizeShelfRange({start:'2024-03-01',end:'2024-02-29'}),null);
 assert.equal(normalizeShelfRange({start:'',end:'2024-02-29'}),null);
});
test('includes both endpoints, preserves supplied order, and permits a valid empty result',()=>{
 assert.deepEqual(filterShelfRecords(records,{start:'2024-02-29',end:'2024-03-02'}).map(r=>r.id),['end','leap']);
 assert.deepEqual(filterShelfRecords(records,{start:'2024-02-29',end:'2024-02-29'}).map(r=>r.id),['leap']);
 assert.deepEqual(filterShelfRecords(records,{start:'2025-01-01',end:'2025-01-01'}),[]);
 assert.deepEqual(filterShelfRecords(records,null),[]);
});
test('normalizes defensive metadata, rejects invalid duplicate records, and caps host input',()=>{
 const base={id:'  r  ',title:' <i>Literal</i> ',date:'2024-02-29'};
 const value=normalizeShelfRecords([base,{...base,title:'Ignored'},{...base,id:'other',date:'2023-02-29'}]);
 assert.deepEqual(value,[{id:'r',title:'<i>Literal</i>',date:'2024-02-29'}]);
 value[0].title='Changed';assert.equal(base.title,' <i>Literal</i> ');
 const large=Array.from({length:68},(_,i)=>({...base,id:String(i)}));
 assert.equal(normalizeShelfRecords(large).length,64);
});
