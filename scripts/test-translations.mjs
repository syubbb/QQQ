import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createTranslator,observeTranslations} from '../static/tour-controls.js';
const root=new URL('../',import.meta.url),app=readFileSync(new URL('static/app-IJN4JDBK.js',root),'utf8');
// Use the original translation engine and dictionaries, including contextual cast keys.
const makeTranslator=runInNewContext(app.slice(app.indexOf('var Et=/'),app.indexOf('async function On('))+';ai');
const locales={};let entries=0;
for(const name of readdirSync(new URL('static/',root)).filter(p=>/^locale-.*\.json$/.test(p))){
 const language=name.slice(7).replace(/-[a-f0-9]+\.json$/,'');
 const dictionary=JSON.parse(readFileSync(new URL('static/'+name,root),'utf8'));
 const active=makeTranslator(dictionary),wrapped=createTranslator(active,language);locales[language]=active;
 for(const [key,expected] of Object.entries(dictionary)){
  const match=key.match(/^(castRole|castName):(.*)$/);
  if(!match)continue;
  const [,context,source]=match;assert.equal(wrapped.translate(source,context),expected);
  const record=wrapped.describe(expected);assert.equal(wrapped.translate(record.value,record.context),expected);entries++;
 }
}
assert.equal(locales['zh-Hant']('미스 프로스','castRole'),'普羅斯小姐');
assert.equal(locales['zh-Hant']('나유진','castName'),'Na Yu-jin');
// A render observer must preserve contextual identity across language switches and added content.
let mutation;
globalThis.MutationObserver=class{constructor(callback){mutation=callback;}observe(){}disconnect(){}};
const korean=value=>value,translator=createTranslator(korean,'ko');
const element={nodeType:1,childNodes:[],matches:()=>false,closest:()=>false,hasAttribute:()=>false,contains:()=>true};
const roles=['미스 프로스','시드니 칼튼','찰스 다네이','루시 마네트','마담 드파르주'];
const names=['나유진','신성록','백형훈','이지혜','이영미'];
const cases=[...roles.map(source=>({source,context:'castRole'})),...names.map(source=>({source,context:'castName'}))];
const nodes=cases.map(({source,context})=>({nodeType:3,parentElement:element,nodeValue:translator.translate(source,context)}));
element.childNodes=nodes;
const observer=observeTranslations(element,translator);
for(const language of ['zh-Hant','en','ja','zh-Hans','ko','zh-Hant']){
 const active=language==='ko'?korean:locales[language];translator.set(active,language);observer.refresh();
 nodes.forEach((node,index)=>assert.equal(node.nodeValue,active(cases[index].source,cases[index].context)));
}
const dynamic={nodeType:3,parentElement:element,nodeValue:translator.translate('신성록','castName')};element.childNodes.push(dynamic);
mutation([{type:'childList',addedNodes:[dynamic]}]);assert.equal(dynamic.nodeValue,'Shin Sung-rok');
translator.set(korean,'ko');observer.refresh();assert.equal(dynamic.nodeValue,'신성록');
observer.disconnect();
console.log(`PASS: ${entries} original contextual translations across ${Object.keys(locales).length} locales; Korean/Chinese/English/Japanese switching and dynamic casts retain role/name context.`);
