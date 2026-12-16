import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizePressLabels,normalizePressRecord,normalizeActiveLabelIds} from '../index.js';

test('keeps one vocabulary entry per identity and keeps labels as plain text',()=>{
  const raw=[{id:' layout ',title:' <b>Layout</b> ',description:' Document page proof '},{id:'layout',title:'Duplicate'},{id:'empty',title:''},{id:'copy',title:'Copy'}];
  const normalized=normalizePressLabels(raw);
  assert.deepEqual(normalized,[{id:'layout',title:'<b>Layout</b>',description:'Document page proof'},{id:'copy',title:'Copy',description:''}]);
  normalized[0].title='Changed snapshot';
  assert.equal(raw[0].title,' <b>Layout</b> ');
});

test('applied IDs are unique, permitted, and returned in vocabulary order',()=>{
  const vocabulary=[{id:'one',title:'One'},{id:'two',title:'Two'}];
  assert.deepEqual(normalizeActiveLabelIds(['two','two','missing','one',42],vocabulary),['one','two']);
  assert.deepEqual(normalizeActiveLabelIds('one',vocabulary),[]);
});

test('requires a stable record identity and keeps the visible set bounded',()=>{
  assert.deepEqual(normalizePressRecord({id:' record ',title:' File ',subtitle:' metadata '}),{id:'record',title:'File',subtitle:'metadata'});
  assert.equal(normalizePressRecord({title:'Unknown record'}),null);
  assert.equal(normalizePressLabels(Array.from({length:28},(_,i)=>({id:String(i),title:'Label'}))).length,24);
});
