import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const handlers={},saved=new Map();let requests=0;
const cache={match:async request=>saved.get(typeof request==='string'?request:request.url),put:async(request,response)=>saved.set(typeof request==='string'?request:request.url,response)};
const caches={open:async()=>cache,keys:async()=>[],delete:async()=>true};
runInNewContext(readFileSync(new URL('../asset-cache.js',import.meta.url),'utf8'),{URL,Request,self:{location:new URL('https://syubbb.github.io/QQQ/asset-cache.js'),addEventListener:(n,f)=>handlers[n]=f,skipWaiting:async()=>{},clients:{claim:async()=>{}}},caches,fetch:async()=>{requests++;return new Response('asset');}});
async function get(path){let promise=null,completion=[];handlers.fetch({request:new Request('https://syubbb.github.io'+path),respondWith:p=>promise=p,waitUntil:p=>completion.push(p)});if(!promise)return null;const result=await promise;await Promise.all(completion);return result;}
assert(await get('/QQQ/static/chunk-test.js?v=one'));assert.equal(requests,1);
assert(await get('/QQQ/static/chunk-test.js?v=one'));assert.equal(requests,1,'repeat static request must avoid network');
assert(await get('/QQQ/static/chunk-test.js?v=two'));assert.equal(requests,2,'cache key must preserve asset revisions');
assert.equal(await get('/QQQ/data/performances-2026-12-10.json'),null);
assert.equal(await get('/QQQ/index.html'),null);
assert.equal(await get('/unrelated/static/asset.js'),null);
console.log('PASS: repeat static requests use cache; new revisions, live schedules, HTML and unrelated paths never use stale cached content.');
