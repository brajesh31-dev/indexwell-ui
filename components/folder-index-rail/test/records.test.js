import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeFolderFiles } from '../index.js';

test('keeps stable IDs and plain text without leaking source references', () => {
  const source = [{id:'  proof ',title:'  <em>Proof</em>  ',kind:'missing',checks:[' color ',null,' ']},
    {id:'proof',title:'Duplicate'}, {id:'',title:'No ID'}, {id:'b',title:'Notes',kind:'notes'}];
  const files=normalizeFolderFiles(source);
  assert.deepEqual(files.map(({id,title,kind,checks})=>({id,title,kind,checks})), [
    {id:'proof',title:'<em>Proof</em>',kind:'brief',checks:['color']},
    {id:'b',title:'Notes',kind:'notes',checks:[]},
  ]);
  files[0].checks.push('added in a snapshot');
  assert.deepEqual(source[0].checks,[' color ',null,' ']);
});

test('limits unusually large folder indexes and confines whitespace-only entries', () => {
  const result=normalizeFolderFiles(Array.from({length:30},(_,i)=>({id:`r${i}`,title:'Long'.repeat(40),checks:Array(9).fill('item')})));
  assert.equal(result.length,24);
  assert.equal(result[0].title.length,64);
  assert.equal(result[0].checks.length,5);
  assert.deepEqual(normalizeFolderFiles('not an array'),[]);
});
