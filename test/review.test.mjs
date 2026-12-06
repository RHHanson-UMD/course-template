import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {html} from './lib/html.mjs';
test('review scaffold keeps placeholder, labelled mastery and Clear handler',()=>{
 const source=fs.readFileSync(new URL('../site/review.html',import.meta.url),'utf8');assert.match(source,/COURSE-XXX-mastery-v1/);assert.match(source,/removeItem\(key\)/);assert.match(source,/mastery-clear.*addEventListener\('click'/);assert.match(source,/practice.js/);assert.match(source,/TODO-COURSE/);
 for(const t of html(source).tags)if(t.attributes.type==='checkbox')assert.equal(t.enclosed,true);
});
