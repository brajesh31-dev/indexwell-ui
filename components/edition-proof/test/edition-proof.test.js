import assert from 'node:assert/strict';
import test from 'node:test';
import {compareEditionFields,normalizeEditionFields} from '../index.js';

const field = (id,value,label=id) => ({id,value,label});
test('matches stable IDs, preserves earlier order, appends newly added fields', () => {
  const rows = compareEditionFields([field('x','1'),field('y','2'),field('z','4')],[
    field('y','3','New label'),field('x','1'),field('new','5')
  ]);
  assert.deepEqual(rows.map(({id,status})=>[id,status]),[
    ['x','unchanged'],['y','changed'],['z','removed'],['new','added']
  ]);
  assert.equal(rows[1].label,'New label');
});
test('missing is null, distinct from empty, including empty additions and removals', () => {
  assert.deepEqual(compareEditionFields([field('old',''),field('keep','')],[field('keep',''),field('new','')]).map(
    ({before,after,status}) => [before,after,status]), [['',null,'removed'],['','','unchanged'],[null,'','added']]);
});
test('retains literal markup, spacing, and line breaks; label rename is metadata', () => {
  const content='  <b>reference</b>\n\n';
  assert.deepEqual(compareEditionFields([field('same',content,'Earlier')],[field('same',content,'Later')]),[
    {id:'same',label:'Later',before:content,after:content,status:'unchanged'}
  ]);
});
test('normalizes malformed input, bounds processed entries and value sizes', () => {
  assert.deepEqual(normalizeEditionFields({}),[]);
  assert.deepEqual(normalizeEditionFields([null,field(' x ','  ',''),field('x','later'),field('bad',4)]),[field('x','  ')]);
  assert.equal(normalizeEditionFields(Array.from({length:80},(_,i)=>field(String(i),'x'.repeat(4001)))).length,64);
  assert.equal(normalizeEditionFields([field('x','a'.repeat(4010))])[0].value.length,4000);
});
