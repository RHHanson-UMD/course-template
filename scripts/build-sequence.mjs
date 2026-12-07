import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {courseSequence} from '../site/assets/course-sequence.js';
import {escape as e,readSite,replaceBlock,lessons,writeOutputs} from './lib/material.mjs';
import {navigationOutput,topicGuide} from './build-navigation.mjs';
import {searchIndex} from './build-search-index.js';
import {resourcesOutput} from './build-resources.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
export function sequenceOutput(files, parts=courseSequence) {
  const flat=lessons(parts,files), outputs=new Map();
  const catalog=parts.map(p=>`<section aria-labelledby="part-${p.id}"><h3 class="part-heading" id="part-${p.id}">${e(p.title)}</h3><ul class="lesson-catalog">`+p.lessons.map(l=>`<li${l.topic?` data-topic="${e(l.topic)}"`:""}><a href="./${e(l.href)}">${e(l.title)}</a></li>`).join('')+'</ul></section>').join('\n');
  outputs.set('index.html',replaceBlock(files.get('index.html'),'lesson-catalog',catalog));
  for(const [i,l] of flat.entries()){
    const relative=other=>path.posix.relative(path.posix.dirname(l.href),other.href);
    const previous=i?`<a rel="prev" href="${e(relative(flat[i-1]))}">Builds on: ${e(flat[i-1].title)}</a>`:'<span>Builds on: Start here</span>';
    const next=i+1<flat.length?`<a rel="next" href="${e(relative(flat[i+1]))}">Next: ${e(flat[i+1].title)}</a>`:'<span>Next: End of this path</span>';
    const bar=`<nav class="lesson-sequence" aria-label="Lesson sequence">${previous}${next}</nav>`;
    let text=files.get(l.href);
    if(!text.includes('<!-- lesson-sequence -->')){
      if(!text.includes('</main>'))throw new Error(`${l.href}: missing main`);
      text=text.replace('</main>','<!-- lesson-sequence -->\n<!-- lesson-sequence -->\n</main>');
    }
    outputs.set(l.href,replaceBlock(text,'lesson-sequence',bar));
  }
  return outputs;
}
export function buildSequence(root=ROOT,{check=false}={}) {
  const files=readSite(path.join(root,'site'));
  const outputs=sequenceOutput(files);
  const apply=updates=>{for(const [name,text] of updates){files.set(name,text);outputs.set(name,text);}};
  apply(outputs);
  apply(new Map([['study-guide.html',replaceBlock(files.get('study-guide.html'),'study-guide',topicGuide())]]));
  const sources=JSON.parse(fs.readFileSync(path.join(root,'content/open-sources.json'),'utf8'));
  apply(resourcesOutput(files,sources));
  apply(navigationOutput(files));
  apply(new Map([['search-index.json',JSON.stringify(searchIndex(files),null,2)+'\n']]));
  if(check){const stale=[...outputs].filter(([name,text])=>fs.readFileSync(path.join(root,'site',name),'utf8')!==text).map(([name])=>name);if(stale.length)throw Error('Generated files need rebuilding: '+stale.join(', '));}
  else writeOutputs(root,outputs);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))buildSequence(ROOT,{check:process.argv.includes('--check')});
