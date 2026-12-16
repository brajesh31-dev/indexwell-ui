import test from 'node:test';
import assert from 'node:assert/strict';
import { TRIAGE_LANES, normalizeTriageRecords, moveTriageRecords } from '../index.js';

test('normalizes stable IDs without interpreting their display text',()=>{
  const raw=[{id:' one ',title:' <b>Proof</b> ',lane:'other'},{id:'one',title:'Duplicate'},{id:'x',title:'',lane:'cleared'},{id:'two',title:'Notes',lane:'needs-work'}];
  const records=normalizeTriageRecords(raw);
  assert.deepEqual(TRIAGE_LANES,['inbox','needs-work','cleared']);
  assert.deepEqual(records.map(({id,title,lane})=>({id,title,lane})),[{id:'one',title:'<b>Proof</b>',lane:'inbox'},{id:'two',title:'Notes',lane:'needs-work'}]);
  records[0].title='edited';
  assert.equal(raw[0].title,' <b>Proof</b> ');
});

test('moves only the specified ID and never mutates the source collection',()=>{
  const raw=[{id:'a',title:'Same title',lane:'inbox'},{id:'b',title:'Same title',lane:'needs-work'}];
  const moved=moveTriageRecords(raw,'a','cleared');
  assert.equal(raw[0].lane,'inbox');
  assert.equal(moved.find(r=>r.id==='a').lane,'cleared');
  assert.equal(moved.find(r=>r.id==='b').lane,'needs-work');
  assert.deepEqual(moveTriageRecords(raw,'a','not-a-lane'),normalizeTriageRecords(raw));
  assert.deepEqual(moveTriageRecords(raw,'no-such-id','cleared'),normalizeTriageRecords(raw));
});

test('retains a bounded number of usable records for a compact queue',()=>{
  const many=Array.from({length:30},(_,i)=>({id:String(i),title:'Record',lane:'inbox'}));
  assert.equal(normalizeTriageRecords(many).length,24);
  assert.deepEqual(normalizeTriageRecords(null),[]);
});
