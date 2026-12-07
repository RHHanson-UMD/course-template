import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {readSite} from './lib/pages.mjs';
import {html} from './lib/html.mjs';
import {courseSequence} from '../site/assets/course-sequence.js';
import {navigationOutput,header} from '../scripts/build-navigation.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),files=readSite(path.join(root,'site'));
function normalize(name,block){return block.replace(/ aria-current="page"/g,'').replace(/href="([^"#]+)(#[^"]*)?"/g,(_,href,hash='')=>`href="${new URL(href,'https://example.test/course/'+name).pathname}${hash}"`);}
test('every HTML page shares exactly one normalized header and study-tools block',()=>{
 let expected;
 for(const [name,text] of files){if(!name.endsWith('.html'))continue;
  assert.equal(text.split('<!-- site-nav -->').length,2,name);assert.equal(text.split('<!-- /site-nav -->').length,2,name);
  const block=text.split('<!-- site-nav -->')[1].split('<!-- /site-nav -->')[0];const normalized=normalize(name,block);
  expected??=normalized;assert.equal(normalized,expected,name);
  for(const [label,labels] of [['Primary',['Topics','Study guide','Resources','Search']],['Study tools',['Mixed review','Reference sheet','Mastery checks']]]){
   const nav=block.match(new RegExp(`<nav[^>]*aria-label="${label}"[^>]*>([\\s\\S]*?)<\\/nav>`))[1];
   const anchors=[...nav.matchAll(/<a\b([^>]*)>(.*?)<\/a>/g)];assert.deepEqual(anchors.map(a=>a[2]),labels,name);
   for(const a of html(nav).tags.filter(t=>t.tag==='a')){assert.ok(!a.attributes.href.startsWith('#'));if(a.attributes['aria-current'])assert.equal(new URL(a.attributes.href,'https://example.test/course/'+name).pathname,'/course/'+name);}
  }
  assert.doesNotMatch(text,/Learning path|href="#path"|id="path"/i);
  assert.doesNotMatch(text,/https:\/\/rhhanson-umd.github.io\/(?:resources.html|#resources)/);
 }
});
test('Topics and study guide have identical configured area and topic order with all tool links',()=>{
 const catalog=files.get('index.html').split('<!-- lesson-catalog -->')[1],guide=files.get('study-guide.html').split('<!-- study-guide -->')[1];
 const ids=s=>[...s.matchAll(/data-topic="([^"]+)"/g)].map(m=>m[1]);const expected=courseSequence.flatMap(p=>p.lessons.map(l=>l.topic));assert.deepEqual(ids(catalog),expected);assert.deepEqual(ids(guide),expected);
 assert.deepEqual([...guide.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map(m=>m[1]),courseSequence.map(p=>p.title));
 for(const p of courseSequence)for(const l of p.lessons){const row=guide.match(new RegExp(`<li data-topic="${l.topic}">([\\s\\S]*?)<\\/li>`))[1];assert.deepEqual([...row.matchAll(/<a[^>]*>(.*?)<\/a>/g)].map(m=>m[1]),['Lesson','Practice','Reference','Mastery']);assert.ok(files.get('reference.html').includes(`id="${l.topic}"`));assert.ok(files.get('mastery.html').includes(`id="${l.topic}"`));}
});
test('in-page navigation follows section order and --check detects generated drift',()=>{
 for(const name of ['practice.html','review.html','study-guide.html','reference.html','mastery.html','resources.html']){
  const text=files.get(name),nav=text.match(/<nav class="on-this-page"[^>]*>([\s\S]*?)<\/nav>/);assert.ok(nav,name);
  const links=html(nav[1]).tags.filter(t=>t.tag==='a');const positions=links.map(l=>text.indexOf(`id="${l.attributes.href.slice(1)}"`));assert.deepEqual(positions,[...positions].sort((a,b)=>a-b));assert.ok(positions.every(n=>n>0));
 }
 const check=spawnSync(process.execPath,['scripts/build-sequence.mjs','--check'],{cwd:root,encoding:'utf8'});assert.equal(check.status,0,check.stderr);
 const nested=header('visualizations/example.html');assert.match(nested,/href="..\/resources.html"/);
 const drift=new Map(files);drift.set('practice.html',files.get('practice.html').replace('>Topics<','>Wrong<'));assert.notEqual(navigationOutput(drift).get('practice.html'),drift.get('practice.html'));
});
