import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRevisionList, projectRevisionIndex } from '../index.js';

test('preserves chronological input order and drops duplicate or incomplete IDs',()=>{
  const source=[{id:' proof ',label:' <em>First proof</em> ',changes:[' Trim margin ',null,' ']},
    {id:'proof',label:'Duplicate'}, {id:'missing',label:''}, {id:'signoff',label:'Sign-off',date:'16 Dec'}];
  const normalized=normalizeRevisionList(source);
  assert.deepEqual(normalized.map(({id,label,changes})=>({id,label,changes})),[
    {id:'proof',label:'<em>First proof</em>',changes:['Trim margin']},{id:'signoff',label:'Sign-off',changes:[]},
  ]);
  normalized[0].changes.push('not original');
  assert.deepEqual(source[0].changes,[' Trim margin ',null,' ']);
});

test('projects a physical coordinate to a bounded discrete revision index',()=>{
  assert.equal(projectRevisionIndex(90,120,300,3),0);
  assert.equal(projectRevisionIndex(270,120,300,3),1);
  assert.equal(projectRevisionIndex(455,120,300,3),2);
  assert.equal(projectRevisionIndex(200,120,0,3),0);
  assert.equal(projectRevisionIndex(200,120,300,0),-1);
});

test('bounds inputs for a concise revision readout',()=>{
  const data=Array.from({length:29},(_,i)=>({id:String(i),label:'Revision',changes:Array(10).fill('x'.repeat(200))}));
  const r=normalizeRevisionList(data);
  assert.equal(r.length,24);
  assert.equal(r[0].changes.length,8);
  assert.equal(r[0].changes[0].length,140);
  assert.deepEqual(normalizeRevisionList(undefined),[]);
});
