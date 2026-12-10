import assert from 'node:assert/strict';
import {db as T} from '../static/chunk-UTTWRDR2.js';
import {GUIDE_STYLES,planGuidePath,sampleGuidePath,drawGuideGlyph,createRouteGuidance} from '../static/route-guidance.js';
const player={pos:new T.Vector3(0,0,0),ground:()=>0,free:(x,z)=>!(Math.abs(x)<1.2 && z>3 && z<7)};
const before=player.pos.clone(),route={x:0,z:12};
const planned=planGuidePath(player,route);assert(planned.length>2,'blocked direct route needs a detour');assert(player.pos.equals(before),'planning must restore the player position');
for(let i=1;i<planned.length;i++)for(let n=0;n<=80;n++){const a=planned[i-1],b=planned[i];assert(player.free(a.x+(b.x-a.x)*n/80,a.z+(b.z-a.z)*n/80),'route crosses obstacle');}
const samples=sampleGuidePath(planned);assert(samples.length>3);assert(samples.every(p=>player.free(p.x,p.z)));
assert.deepEqual(planGuidePath(player,{wait:true}),[]);assert.deepEqual(planGuidePath(player,{done:'arrived'}),[]);
assert.deepEqual(planGuidePath(player,route,{canWalk:()=>false,findPath:()=>null}),[],'unreachable routes must not draw through walls');
assert.deepEqual(planGuidePath(player,{x:NaN,z:0}),[]);
assert(sampleGuidePath([{x:0,z:0},{x:0,z:1000}]).length<=40);
const traces=[];
function context(){const calls=[];traces.push(calls);return new Proxy({}, {get(obj,key){if(key==='createLinearGradient')return()=>({addColorStop(){}});return obj[key]??((...args)=>calls.push([key,...args]));},set(obj,key,value){obj[key]=value;return true;}});}
assert.equal(GUIDE_STYLES.length,10);assert.equal(new Set(GUIDE_STYLES.map(s=>s.id)).size,10);
for(const style of GUIDE_STYLES)drawGuideGlyph(context(),style);
assert.equal(new Set(traces.map(x=>JSON.stringify(x))).size,10,'all ten glyph geometries must differ');
globalThis.document={createElement:()=>({getContext:()=>context()})};
const scene=new T.Scene(),model=new T.Group();scene.add(model);
Object.assign(player,{model,active:true,free:()=>true});let style='mint',enabled=true,goal={x:0,z:20};
const world={scene,player,automaticRoute:()=>goal};
const guide=createRouteGuidance(world,T,{getStyle:()=>style,enabled:()=>enabled});guide.update({zone:'outside'},0);
assert(guide.markerCount>0);assert.equal(player.autoWalk,undefined,'guide must not start automatic walking');
const group=scene.getObjectByName('floor-route-guidance'),first=group.children[0];
for(const mesh of group.children){const positions=mesh.geometry.attributes.position;for(let i=0;i<positions.count;i++)assert(Math.abs(positions.getY(i)-.045)<1e-5);}
player.pos.z=1.1;guide.update({zone:'outside'},300);assert(first.material.opacity>0);
guide.update({zone:'outside'},1550);assert.equal(first.parent,null,'walked-over marks must finish fading');
player.pos.set(5,0,4);guide.update({zone:'outside'},2500);assert(group.children.some(mesh=>{const p=mesh.geometry.attributes.position;return p.getX(0)>2;}),'route must be replanned from deviated position');
style='rings';guide.update({zone:'outside'},2600);assert(guide.markerCount>0);
enabled=false;guide.update({zone:'outside'},2700);assert.equal(group.visible,false);
enabled=true;guide.update({zone:'hall'},2800);assert.equal(group.visible,true);assert(guide.markerCount<=96);
player.seated=true;guide.update({zone:'hall'},2900);assert.equal(group.visible,false);
guide.dispose();assert.equal(group.parent,null);assert.equal(guide.markerCount,0);
console.log('PASS: collision-aware detours, no teleport/autowalk, wrong-turn replanning, walk-over fade, terrain placement, ten distinct glyphs, visibility and resource cleanup.');
