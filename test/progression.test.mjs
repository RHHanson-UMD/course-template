import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {courseSequence} from '../site/assets/course-sequence.js';
import {buildSequence,sequenceOutput} from '../scripts/build-sequence.mjs';
import {readSite} from './lib/pages.mjs';
import {html} from './lib/html.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
test('index catalog and lesson neighbors independently match the declared progression',()=>{
 const files=readSite(path.join(root,'site')),flat=courseSequence.flatMap(p=>p.lessons);
 const catalog=files.get('index.html').split('<!-- lesson-catalog -->')[1];
 assert.deepEqual(html(catalog).tags.filter(t=>t.tag==='a').map(t=>t.attributes.href),flat.map(l=>'./'+l.href));
 for(const part of courseSequence)assert.ok(catalog.includes(`id="part-${part.id}"`));
 for(const [i,l] of flat.entries()){
  const text=files.get(l.href),bars=[...text.matchAll(/<nav class="lesson-sequence"[^>]*>([\s\S]*?)<\/nav>/g)];assert.equal(bars.length,1,l.href);
  assert.match(bars[0][0],/aria-label="Lesson sequence"/);
  const links=html(bars[0][0]).tags.filter(t=>t.tag==='a').map(t=>t.attributes);
  const expected=[];
  if(i)expected.push({rel:'prev',href:path.posix.relative(path.posix.dirname(l.href),flat[i-1].href)});
  if(i+1<flat.length)expected.push({rel:'next',href:path.posix.relative(path.posix.dirname(l.href),flat[i+1].href)});
  assert.deepEqual(links,expected);assert.match(bars[0][0],/Builds on:/);assert.match(bars[0][0],/Next:/);
 }
});
test('running the generator twice leaves every committed site byte unchanged',()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'template-progression-'));
 try{
  fs.cpSync(path.join(root,'site'),path.join(temp,'site'),{recursive:true});fs.cpSync(path.join(root,'content'),path.join(temp,'content'),{recursive:true});
  const before=readSite(path.join(temp,'site'));buildSequence(temp);assert.deepEqual(readSite(path.join(temp,'site')),before);buildSequence(temp);assert.deepEqual(readSite(path.join(temp,'site')),before);
  const page=path.join(temp,'site/practice.html');fs.writeFileSync(page,fs.readFileSync(page,'utf8').replace('>Topics<','>Edited nav<'));
  assert.throws(()=>buildSequence(temp,{check:true}),/need rebuilding/);
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
});
test('nested lesson paths link relative to their own directory; unsafe or duplicate targets fail',()=>{
 const files=new Map([['index.html','<!-- lesson-catalog --><!-- lesson-catalog -->'],['start.html','<main></main>'],['ideas/end.html','<main></main>']]);
 const seq=[{id:'ideas',title:'Ideas & practice',lessons:[{href:'start.html',title:'Start'},{href:'ideas/end.html',title:'End'}]}];
 const output=sequenceOutput(files,seq);assert.match(output.get('ideas/end.html'),/href="\.\.\/start.html"/);assert.match(output.get('index.html'),/Ideas &amp; practice/);
 for(const href of ['../outside.html','/start.html','%2e%2e/outside.html','missing.html','index.html']){const bad=structuredClone(seq);bad[0].lessons[0].href=href;assert.throws(()=>sequenceOutput(files,bad));}
 const dup=structuredClone(seq);dup[0].lessons.push(dup[0].lessons[0]);assert.throws(()=>sequenceOutput(files,dup));
});
