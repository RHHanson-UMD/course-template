import path from 'node:path';
import {courseNavigation,courseSequence} from '../site/assets/course-sequence.js';
import {escape as e} from './lib/material.mjs';
import {attrs} from '../test/lib/html.mjs';
export function managed(text,name,body){
 const start=`<!-- ${name} -->`,end=`<!-- /${name} -->`;
 const a=text.indexOf(start),b=text.indexOf(end);
 if(a<0||b<a||text.indexOf(start,a+start.length)>=0||text.indexOf(end,b+end.length)>=0)throw Error(`Invalid ${name} markers`);
 return text.slice(0,a)+start+'\n'+body+'\n'+end+text.slice(b+end.length);
}
export function relativeHref(page,target){
 const [file,fragment]=target.split('#');
 const relative=path.posix.relative(path.posix.dirname(page),file)||path.posix.basename(file);
 return (relative.startsWith('.')?relative:'./'+relative)+(fragment?'#'+fragment:'');
}
export function header(page,config=courseNavigation){
 const item=x=>`<a href="${e(relativeHref(page,x.href))}"${page===x.href.split('#')[0]?' aria-current="page"':''}>${e(x.label)}</a>`;
 return `<header class="site-header"><div class="container nav-row"><a class="brand" href="${e(relativeHref(page,'index.html'))}">${e(config.brand)}</a><nav class="site-nav" aria-label="Primary">${config.primary.map(item).join('')}</nav><div class="nav-actions"><button class="theme-button" id="theme-toggle" type="button" aria-label="Toggle theme" title="Toggle theme">&#9790;</button><a class="nav-github" href="${e(config.source)}" target="_blank" rel="noopener noreferrer">Source ↗</a></div></div></header>\n<nav class="study-tools container" aria-label="Study tools">${config.tools.map(item).join('')}</nav>`;
}
export function topicGuide(parts=courseSequence){
 const ids=parts.flatMap(p=>p.lessons.map(l=>l.topic));
 if(ids.some(id=>typeof id!=='string'||!/^[-a-z0-9]+$/.test(id))||new Set(ids).size!==ids.length)throw Error('Topics need unique safe anchor IDs');
 return parts.map(p=>`<section aria-labelledby="guide-${p.id}"><h2 id="guide-${p.id}">${e(p.title)}</h2><ul class="guide-topics">`+p.lessons.map(l=>`<li data-topic="${e(l.topic)}"><h3>${e(l.title)}</h3><div><a href="./${e(l.href)}">Lesson</a> · <a href="./review.html">Practice</a> · <a href="./reference.html#${e(l.topic)}">Reference</a> · <a href="./mastery.html#${e(l.topic)}">Mastery</a></div></li>`).join('')+'</ul></section>').join('\n');
}
export function navigationOutput(files,config=courseNavigation){
 const output=new Map();
 for(const [name,original] of files){
  if(!name.endsWith('.html'))continue;
  let text=original;
  if(!text.includes('<!-- site-nav -->')){
   if(!/<header\b[^>]*class="site-header"[\s\S]*?<\/header>/.test(text))throw Error(`${name}: missing site header`);
   text=text.replace(/<header\b[^>]*class="site-header"[\s\S]*?<\/header>/,'<!-- site-nav -->\n<!-- /site-nav -->');
  }
  text=managed(text,'site-nav',header(name,config));
  if(name!=='index.html'&&name!=='search.html'){
   let main=text.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]||'';
   main=main.replace(/<!-- on-this-page -->[\s\S]*?<!-- \/on-this-page -->/,'');
   const links=[];
   for(const m of main.matchAll(/<(section|h[23])\b([^>]*)>/g)){
    const a=attrs(m[2]);const rest=main.slice(m.index+m[0].length);
    const label=(m[1]==='section'?rest.match(/^\s*<h[23][^>]*>([\s\S]*?)<\/h[23]>/)?.[1]:rest.match(/^([\s\S]*?)<\/h[23]>/)?.[1]||'')?.replace(/<[^>]*>/g,'').trim();
    if(a.id&&label&&!links.some(l=>l.id===a.id))links.push({id:a.id,label});
   }
   const row=links.length?'<nav class="on-this-page" aria-label="On this page">'+links.map(l=>`<a href="#${e(l.id)}">${e(l.label)}</a>`).join('')+'</nav>':'';
   if(text.includes('<!-- on-this-page -->'))text=managed(text,'on-this-page',row);
   else text=text.replace(/(<main\b[^>]*>)/,'$1\n<!-- on-this-page -->\n'+row+'\n<!-- /on-this-page -->\n');
  }
  output.set(name,text);
 }
 return output;
}
