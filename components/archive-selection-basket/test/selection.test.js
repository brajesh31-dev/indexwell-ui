import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeArchiveRecords,normalizeBasketCapacity,normalizeBasketSelection} from '../index.js';

const records=[
  {id:'a',title:'Index',subtitle:'Opening pages'},
  {id:'b',title:'Map'},
  {id:'c',title:'Print proof'},
  {id:'d',title:'Rights note'},
];

test('normalizes cloned records without interpreting customer text',()=>{
  const original=[{id:' a ',title:' <strong>Title</strong> ',subtitle:' Fine proof '},...records.slice(0,2),null,{id:'c',title:''}];
  const result=normalizeArchiveRecords(original);
  assert.deepEqual(result,[{id:'a',title:'<strong>Title</strong>',subtitle:'Fine proof'},{id:'b',title:'Map',subtitle:''}]);
  result[0].title='Changed';
  assert.equal(original[0].title,' <strong>Title</strong> ');
});
test('catalog limits affect only valid unique records',()=>{
  const items=Array.from({length:28},(_,i)=>({id:String(i),title:'Record '+i}));
  assert.equal(normalizeArchiveRecords([null,...items]).length,24);
  assert.deepEqual(normalizeArchiveRecords('list'),[]);
});
test('capacity accepts integer-like numeric values and clamps bounds',()=>{
  assert.equal(normalizeBasketCapacity(),6);
  assert.equal(normalizeBasketCapacity('3'),3);
  assert.equal(normalizeBasketCapacity(3.9),3);
  assert.equal(normalizeBasketCapacity(-2),1);
  assert.equal(normalizeBasketCapacity(300),24);
  for(const invalid of ['',null,true,NaN,Infinity,'abc'])assert.equal(normalizeBasketCapacity(invalid),6);
});
test('selected IDs retain user order before capacity and ignore duplicates/unknowns',()=>{
  const chosen=['x','c','c','a','d','b'];
  assert.deepEqual(normalizeBasketSelection(chosen,records,3),['c','a','d']);
  assert.deepEqual(normalizeBasketSelection(chosen,records,1),['c']);
  assert.deepEqual(chosen,['x','c','c','a','d','b']);
});
test('nonsensical inputs cannot introduce unowned records into the basket',()=>{
  assert.deepEqual(normalizeBasketSelection('a',records,3),[]);
  assert.deepEqual(normalizeBasketSelection(['a','b'],null,3),[]);
  assert.deepEqual(normalizeBasketSelection([1,'a'],records,3),['a']);
});
