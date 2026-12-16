import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeFindingAidRecords,searchFindingAid} from '../index.js';
const rec=(id,title,type='register',summary='',reference='')=>({id,title,type,summary,reference});
const ordered=[rec('meta','Tide tables','register','Harbor charts'),rec('phrase','Harbor Charts Survey','chart'),
 rec('exact','Harbor Charts','chart'),rec('title','Charts of the Harbor','chart'),rec('both','Harbor Notes','manuscript','Charts'),rec('exact2','Harbor Charts','manuscript')];
test('exact, title prefix, all title terms, mixed and metadata rank; ties stable',()=>{
 assert.deepEqual(searchFindingAid(ordered,'harbor charts').map(x=>x.id),['exact','exact2','phrase','title','both','meta']);
});
test('folds equivalent accents and case, supports word prefixes and coded references',()=>{
 const records=[rec('one','Café Ledger','register','','RG-038'),rec('two','CAFÉ index')];
 assert.deepEqual(searchFindingAid(records,'CAFE led').map(x=>x.id),['one']);
 assert.deepEqual(searchFindingAid(records,'cafe\u0301 rg 038').map(x=>x.id),['one']);
 assert.deepEqual(searchFindingAid(records,'af'),[]);
});
test('exact archive type filter, blank search keeps input order, all terms required',()=>{
 assert.deepEqual(searchFindingAid(ordered,'','manuscript').map(x=>x.id),['both','exact2']);
 assert.deepEqual(searchFindingAid(ordered,'harbor missing'),[]);
 assert.deepEqual(searchFindingAid(ordered,'','unknown'),[]);
});
test('bounded input, defensive outputs and first valid stable ID wins',()=>{
 const sample=rec('one','Title'); const records=[null,{id:'one'},sample,rec('one','Other'),...Array.from({length:160},(_,i)=>rec(String(i),'Title'))];
 const output=normalizeFindingAidRecords(records);
 assert.equal(output.length,125);
 output[0].title='Other';
 assert.equal(sample.title,'Title');
 assert.equal(normalizeFindingAidRecords(records)[0].title,'Title');
});
