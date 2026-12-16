import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeReferenceRecords,normalizeReferenceLinks} from '../index.js';

test('accepts only complete stable records and preserves literal titles',()=>{
  const records=normalizeReferenceRecords([{id:' s ',title:' <em>Source</em> '},{id:'s',title:'Duplicate'},{id:'no-title'},{id:'t',title:'Target',subtitle:' Revision 2 '}]);
  assert.deepEqual(records,[{id:'s',title:'<em>Source</em>',subtitle:''},{id:'t',title:'Target',subtitle:'Revision 2'}]);
});

test('only keeps existing endpoints and one valid relation per source',()=>{
  const sources=[{id:'s',title:'Source'},{id:'a',title:'Another'}];
  const targets=[{id:'m',title:'Map'},{id:'p',title:'Photo'}];
  const expected=[{sourceId:'s',targetId:'m'},{sourceId:'a',targetId:'p'}];
  const offered=[{sourceId:'s',targetId:'missing'},...expected,{sourceId:'s',targetId:'p'},{sourceId:'unknown',targetId:'m'}];
  const actual=normalizeReferenceLinks(offered,sources,targets);
  assert.deepEqual(actual,expected);
  actual[0].targetId='mutate the result';
  assert.equal(offered[1].targetId,'m');
});

test('caps compact selectors and accepts empty datasets',()=>{
  const many=Array.from({length:27},(_,i)=>({id:String(i),title:'Record'}));
  assert.equal(normalizeReferenceRecords(many).length,24);
  assert.deepEqual(normalizeReferenceLinks([{sourceId:'s',targetId:'t'}],[],[]),[]);
  assert.deepEqual(normalizeReferenceLinks(undefined,many,many),[]);
});
