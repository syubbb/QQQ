import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stepWalkInput} from '../static/walk-input.js';
import {installInputSafety} from '../static/movement-controls.js';
// Starts smoothly, is independent of frame frequency, and never drifts on release.
const outcomes=[];
for(const fps of [30,60,120]){
 const state={x:0,y:0};
 for(let n=0;n<fps;n++)stepWalkInput(state,1,1,1/fps);
 assert(Math.hypot(state.x,state.y)<=1.000001);outcomes.push({...state});
 stepWalkInput(state,0,0,1/fps);assert.deepEqual(state,{x:0,y:0});
 stepWalkInput(state,.01,-.01,1/fps);assert.deepEqual(state,{x:0,y:0});
}
assert(Math.abs(outcomes[0].y-outcomes[2].y)<1e-6);
const start={x:0,y:0};stepWalkInput(start,0,1,1/60);assert(start.y>0 && start.y<.4);
const delayed={x:0,y:0},bounded={x:0,y:0};stepWalkInput(delayed,1,0,2);stepWalkInput(bounded,1,0,.05);assert.deepEqual(delayed,bounded);
const win=new EventTarget(),doc=new EventTarget(),canvas=new EventTarget(),joystick=new EventTarget();
let held=42,route=0,cancels=0,clears=0;
const player={autoWalk:{cancel(){cancels++;}},clear(){clears++;}};
installInputSafety({window:win,document:doc,canvas,joystick,getPlayer:()=>player,clearJoystick(){held=null;},releaseJoystick(id){if(id===held)held=null;},stopRoute(){route++;}});
const event=(type,props={})=>{const e=new Event(type,{cancelable:true});Object.assign(e,props);return e;};
win.dispatchEvent(event('pointerup',{pointerId:17}));assert.equal(held,42);
win.dispatchEvent(event('pointerup',{pointerId:42}));assert.equal(held,null);
let e=event('contextmenu');doc.dispatchEvent(e);assert(e.defaultPrevented);assert.equal(route,0);assert.equal(cancels,0);assert.equal(clears,0);
e=event('pointerdown',{pointerType:'mouse',button:2});canvas.dispatchEvent(e);assert(e.defaultPrevented);assert.equal(route,1);assert.equal(clears,0);
for(const name of ['blur','pagehide','touchcancel']){const before=clears;win.dispatchEvent(event(name));assert(clears>before);}
doc.hidden=true;let before=clears;doc.dispatchEvent(event('visibilitychange'));assert(clears>before);
before=clears;win.dispatchEvent(event('keydown',{code:'Escape'}));assert.equal(clears,before+1);assert.equal(route,clears+1);
before=route;win.dispatchEvent(event('keydown',{code:'KeyW'}));assert.equal(route,before+1);
before=route;joystick.dispatchEvent(event('pointerdown'));assert.equal(route,before+1);
before=clears;joystick.dispatchEvent(event('lostpointercapture'));assert.equal(clears,before+1);
// Focusing the automatic action must preserve its stop toggle; clicking it must not restart the route.
const automatic={closest(selector){return selector==='#autoEntryAction'||selector.includes('button')?automatic:null;}};
e=event('focusin');Object.defineProperty(e,'target',{value:automatic});before=route;doc.dispatchEvent(e);assert.equal(route,before);
const root=new URL('../',import.meta.url),html=readFileSync(new URL('index.html',root),'utf8'),app=readFileSync(new URL('static/app-IJN4JDBK.js',root),'utf8');
assert(!/siteVersion|version-switch|我的版本|原版/.test(html));assert(!/refinePersonalWorld|personal-style/.test(app));
assert(html.includes('mobile-blue-arrow-20261211'));
assert(!/has-entry-footer|welcome-handle|data-open="privacy"/.test(html));
assert(/<footer id="entryFooter" class="entry-footer" hidden><\/footer>/.test(html));
console.log('PASS: smooth frame-independent input, immediate release, bounded stalls, right-click suppression, route takeover, pointer identity and interruption cancellation; original single-version UI.');
// Exercise the actual bundled player update rather than only the smoothing helper.
const {db:T}=await import('../static/chunk-UTTWRDR2.js');
const {runInNewContext}=await import('node:vm');
// Load the actual class source without running browser texture initialization.
const playerSource=readFileSync(new URL('static/chunk-GCVNO3UR.js',root),'utf8');
const playerWindow=new EventTarget(),playerDocument=new EventTarget();
const Player=runInNewContext(playerSource.slice(playerSource.indexOf('var q=51'),playerSource.indexOf('function vt('))+';ft',{z:T.MathUtils,stepWalkInput,O:()=>{},B:T.Vector3,et:T.Vector2,st:T.Ray,ht:T.Raycaster,G:()=>new T.Group(),AbortController,window:playerWindow,document:playerDocument,performance});
function makePlayer(){
 const p=Object.create(Player.prototype),model=new T.Group();
 model.userData.tick=()=>{};model.userData.applyActions=()=>{};
 Object.assign(p,{active:true,model,pos:new T.Vector3(),walkInput:{x:0,y:0},keys:new Set(['KeyW']),paused:()=>false,joyX:0,joyY:0,viewYaw:0,heading:0,manualViewUntil:0,ground:()=>0,free:()=>true,follow:()=>{},jumpStarted:-Infinity,cheerStarted:-Infinity});return p;
}
const p=makePlayer();p.update(1/60,1000);assert(p.pos.z>0 && p.pos.z<9.1/60);
p.keys.clear();const stopped=p.pos.clone();for(let n=0;n<120;n++)p.update(1/60,1100+n*17);assert(p.pos.equals(stopped));
const stalled=makePlayer(),normal=makePlayer();stalled.update(4,1000);normal.update(.05,1000);assert(stalled.pos.distanceTo(normal.pos)<1e-8);
const joy=makePlayer();joy.keys.clear();joy.joyY=-1;for(let n=0;n<180;n++)joy.update(1/60,1000+n*17);const atThree=joy.pos.z;for(let n=0;n<60;n++)joy.update(1/60,5000+n*17);assert(Math.abs(joy.pos.z-atThree-9.1)<1e-5);
joy.joyY=0;const released=joy.pos.clone();joy.update(1/60,7000);assert(joy.pos.equals(released));
console.log('PASS: actual player stops on keyboard/joystick release, caps a stalled frame, and maintains constant joystick walking speed.');

const pointerCanvas=new EventTarget();Object.assign(pointerCanvas,{focus(){},setPointerCapture(){},clientWidth:1000,clientHeight:700});
let picks=0;
const pointerPlayer=new Player(pointerCanvas,new T.PerspectiveCamera(),{paused:()=>false,onPick:()=>picks++,free:()=>true,ground:()=>0,solids:()=>[]});pointerPlayer.active=true;
installInputSafety({window:playerWindow,document:playerDocument,canvas:pointerCanvas,getPlayer:()=>pointerPlayer,stopRoute(){},clearJoystick(){},releaseJoystick(){}});
pointerCanvas.dispatchEvent(event('pointerdown',{pointerType:'mouse',pointerId:1,button:2,clientX:100,clientY:100}));
assert(pointerPlayer.drag);const oldYaw=pointerPlayer.yaw;
playerDocument.dispatchEvent(event('contextmenu'));assert(pointerPlayer.drag);
pointerCanvas.dispatchEvent(event('pointermove',{pointerId:1,clientX:200,clientY:100}));assert.notEqual(pointerPlayer.yaw,oldYaw);
pointerCanvas.dispatchEvent(event('pointerup',{pointerId:1,clientX:200,clientY:100}));assert.equal(picks,0);
pointerCanvas.dispatchEvent(event('pointerdown',{pointerType:'mouse',pointerId:2,button:2,clientX:100,clientY:100}));
pointerCanvas.dispatchEvent(event('pointerup',{pointerId:2,clientX:100,clientY:100}));assert.equal(picks,0);
pointerCanvas.dispatchEvent(event('pointerdown',{pointerType:'mouse',pointerId:3,button:0,clientX:100,clientY:100}));
pointerCanvas.dispatchEvent(event('pointerup',{pointerId:3,clientX:100,clientY:100}));assert.equal(picks,1);
console.log('PASS: actual player right-drag rotates through contextmenu events, right-click never picks seats, and left-click picking remains available.');

// Pointer deltas accumulate between rendered frames; large drags must not be truncated.
pointerCanvas.dispatchEvent(event('pointerdown',{pointerType:'mouse',pointerId:4,button:2,clientX:100,clientY:100}));
const dragStart=pointerPlayer.yaw;
pointerCanvas.dispatchEvent(event('pointermove',{pointerId:4,clientX:300,clientY:100}));
pointerCanvas.dispatchEvent(event('pointermove',{pointerId:4,clientX:700,clientY:100}));
assert(Math.abs((pointerPlayer.yaw-dragStart)+600*.0038)<1e-9);
const views=[];
for(const fps of [30,60,120]){
 const view=Object.create(Player.prototype);Object.assign(view,{yaw:2.2,viewYaw:0,pitch:.5,viewPitch:.1,drag:{moved:true},manualViewUntil:Infinity,canChangeView:()=>true});
 for(let n=0;n<fps/2;n++){const old=view.viewYaw;view.updateView(1/fps,n*1000/fps);assert(view.viewYaw>=old&&view.viewYaw<=2.2);}
 assert(2.2-view.viewYaw<.001);views.push(view.viewYaw);
}
assert(Math.max(...views)-Math.min(...views)<.001);
console.log('PASS: fast mouse drags preserve every delta and camera easing converges smoothly across 30/60/120 FPS.');
