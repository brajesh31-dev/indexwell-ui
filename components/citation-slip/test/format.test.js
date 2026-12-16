import test from 'node:test';
import assert from 'node:assert/strict';
import {CITATION_FORMATS,normalizeCitationRecord,normalizeCitationFormat,normalizeCitationUrl,formatCitation} from '../index.js';

const sample={id:'a17',title:'Coastal field guide',author:'Mira Shah',year:2024,collection:'North Ridge Archive',referenceCode:'A–17',url:'https://example.org/archive/coastal-guide'};

test('research, label, and Markdown formats use defined punctuation',()=>{
 assert.deepEqual(CITATION_FORMATS,['research-note','catalog-label','markdown-link']);
 assert.equal(formatCitation(sample),'Mira Shah (2024). Coastal field guide. North Ridge Archive, A–17. https://example.org/archive/coastal-guide');
 assert.equal(formatCitation(sample,'catalog-label'),'Coastal field guide · Mira Shah · 2024 · North Ridge Archive · A–17');
 assert.equal(formatCitation(sample,'markdown-link'),'[Coastal field guide](<https://example.org/archive/coastal-guide>) — Mira Shah, 2024, North Ridge Archive, A–17');
 assert.equal(normalizeCitationFormat('APA'),'research-note');
});

test('absent fields do not leave empty punctuation and an authorless year follows the title',()=>{
 assert.equal(formatCitation({id:'a',title:'Guide?',year:'2024'}),'Guide? (2024).');
 assert.equal(formatCitation({id:'a',title:'Guide!',referenceCode:'A1'}),'Guide! A1.');
 assert.equal(formatCitation({id:'a',title:'Guide!',author:'J.'}),'J. Guide!');
 assert.equal(formatCitation({id:'a',title:'Guide'} ,'markdown-link'),'Guide');
 assert.equal(formatCitation({title:'Guide'}),'');
});

test('accepts only bounded absolute HTTP(S) URL without credentials or control characters',()=>{
 assert.equal(normalizeCitationUrl(' HTTPS://EXAMPLE.ORG/a(b) '),'https://example.org/a(b)');
 assert.equal(normalizeCitationUrl('http://example.org'),'http://example.org/');
 for(const invalid of ['javascript:alert(1)','data:text/plain,a','file:///somewhere','/relative','//example.org','https:example.org','https://x:y@example.org','http://','https://example.org/a\rb','https://example.org/'+ 'a'.repeat(2048)]){
   assert.equal(normalizeCitationUrl(invalid),'',invalid);
 }
});

test('Markdown escapes control punctuation and encloses parenthesized links',()=>{
 const sample={id:'a',title:'[Look]*',author:'A_B',url:'https://example.org/p(a)'};
 const output=formatCitation(sample,'markdown-link');
 assert.equal(output,'[\\[Look\\]\\*](<https://example.org/p(a)>) — A\\_B');
 assert.equal(formatCitation({id:'a',title:'2. Files',url:'javascript:abc'},'markdown-link'),'2\\. Files');
 assert.equal(formatCitation({id:'a',title:'<img>'},'markdown-link'),'\\<img\\>');
});

test('normalization is defensive and preserves optional fields as plain text',()=>{
 const raw={id:'a',title:'  Coastal\n  guide  ',author:' <b>Mira</b> ',year:'20xx'};
 const result=normalizeCitationRecord(raw);
 assert.deepEqual(result,{id:'a',title:'Coastal guide',author:'<b>Mira</b>',year:'',collection:'',referenceCode:'',url:''});
 result.title='Change';
 assert.equal(raw.title,'  Coastal\n  guide  ');
});
