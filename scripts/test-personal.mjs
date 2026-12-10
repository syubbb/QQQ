import assert from 'node:assert/strict';
import {db as T} from '../static/chunk-UTTWRDR2.js';
import {roundedGeometry,refinePersonalWorld} from '../static/personal-style.js';
import {installInputSafety} from '../static/personal-input.js';
for(const [size,scale] of [[[.55,.15,.5],[1,1,1]],[[1,1,1],[10,.2,4]],[[2,3,4],[1,1,1]]]){
 const source=new T.BoxGeometry(...size);source.computeBoundingBox();
 const rounded=roundedGeometry(T,source,new T.Vector3(...scale));assert(rounded);
 for(const axis of ['x','y','z']){
  assert(Math.abs(rounded.boundingBox.min[axis]-source.boundingBox.min[axis])<1e-5);
  assert(Math.abs(rounded.boundingBox.max[axis]-source.boundingBox.max[axis])<1e-5);
 }
 assert([...rounded.attributes.normal.array].every(Number.isFinite));
 rounded.dispose();source.dispose();
}
const root=new T.Scene(),avatar=new T.Group(),body=new T.Group(),face=new T.Group();face.position.y=.102;body.add(face);avatar.add(body);avatar.userData.motionParts={body,face};root.add(avatar);
const mesh=new T.Mesh(new T.BoxGeometry(.6,.2,.5),new T.MeshStandardMaterial({color:0xabcdef}));root.add(mesh);
const world={player:{model:avatar}};refinePersonalWorld(world,T,{zone:'outside'});
assert.equal(world.personalDetailStats.roundedObjects,1);
assert.equal(mesh.geometry.userData.personalRounded,true);
assert.equal(body.scale.y,1.8);
assert(Math.abs((face.position.y+.718*face.scale.y)*body.scale.y-.82*1.8)<1e-6);
refinePersonalWorld(world,T,{zone:'hall'});assert.equal(body.scale.y,1.8);
const win=new EventTarget(),doc=new EventTarget(),canvas=new EventTarget(),joystick=new EventTarget();
let held=42,route=0,cancels=0,clears=0;
const player={autoWalk:{cancel(){cancels++;}},clear(){clears++;}};
installInputSafety({window:win,document:doc,canvas,joystick,getPlayer:()=>player,clearJoystick(){held=null;},releaseJoystick(id){if(id===held)held=null;},stopRoute(){route++;}});
const event=(type,props={})=>{const e=new Event(type,{cancelable:true});Object.assign(e,props);return e;};
win.dispatchEvent(event('pointerup',{pointerId:17}));assert.equal(held,42);
win.dispatchEvent(event('pointerup',{pointerId:42}));assert.equal(held,null);
let e=event('contextmenu');canvas.dispatchEvent(e);assert(e.defaultPrevented);assert.equal(route,1);assert.equal(cancels,1);assert.equal(clears,1);
e=event('pointerdown',{pointerType:'mouse',button:2});canvas.dispatchEvent(e);assert(e.defaultPrevented);
for(const name of ['blur','pagehide','touchcancel']){let before=clears;win.dispatchEvent(event(name));assert(clears>before);}
doc.hidden=true;let before=clears;doc.dispatchEvent(event('visibilitychange'));assert(clears>before);
win.dispatchEvent(event('keydown',{code:'Escape'}));assert.equal(route,clears);assert.equal(cancels,clears);
console.log('PASS: geometry bounds/normals, anchored non-repeated avatar scaling, right-click cancellation, joystick pointer identity, and focus/cancel stop conditions.');
