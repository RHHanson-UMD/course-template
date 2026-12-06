import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {readSite} from './lib/pages.mjs';
import {prohibitedWording} from './lib/no-dates.mjs';
// Deliberately no page exceptions. Metadata in content/figures.json is not HTML.
const EXCLUSIONS = [];
test('site wording uses material progression without dates or numbered lessons',()=>{
 for(const [name,text] of readSite(fileURLToPath(new URL('../site/',import.meta.url))))if(name.endsWith('.html')&&!EXCLUSIONS.includes(name))assert.deepEqual(prohibitedWording(text),[],name);
});
test('wording gate examines accessible fields and title as well as body',()=>{
 for(const value of ['September 3','Sep 3','9/3','Lecture 17','Lesson 2','lecture of','2026-12-06','Sep&nbsp;3','Sep 3&#48;']){
  for(const source of [`<p>${value}</p>`,`<title>${value}</title>`,`<meta name="description" content="${value}">`,...['alt','title','aria-label'].map(a=>`<img ${a}="${value}">`)])assert.ok(prohibitedWording(source).length,source);
 }
 assert.ok(prohibitedWording('<p>Lesson <b>4</b></p>').length);
});
test('book years, hidden content, scripts, styles and comments do not invent visible dates',()=>{
 assert.deepEqual(prohibitedWording('<p>Book citation (2009).</p><!-- Sep 3 --><script>const s="Lesson 4 <img title=\"Sep 3\">";</script><style>/* Sep 3 */</style><p hidden>September 3</p><p style="display:none">Lesson 4</p>'),[]);
});
