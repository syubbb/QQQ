import assert from 'node:assert/strict';
import {db as T} from '../static/chunk-UTTWRDR2.js';
import {traceWalkHeights,createSurfacePicker} from '../static/walk-surfaces.js';
import {installClickWalking} from '../static/click-walking.js';
const climber={pos:new T.Vector3(),ground(x,z){const y=Math.ceil(z*5)/5;return y>this.pos.y+.4?0:y;}};
assert.equal(climber.ground(0,6),0);
const heights=traceWalkHeights(climber,[{x:0,z:0},{x:0,z:6}]);assert(Math.abs(heights.at(-1).y-6)<1e-6);assert.deepEqual(climber.pos.toArray(),[0,0,0]);
const scene=new T.Scene(),model=new T.Group();scene.add(model);
const floor=new T.Mesh(new T.BoxGeometry(20,.1,20),new T.MeshBasicMaterial());floor.position.y=-.05;scene.add(floor);
const upper=new T.Mesh(new T.BoxGeometry(2,.1,2),new T.MeshBasicMaterial());upper.position.set(7,3.95,0);scene.add(upper);
const camera=new T.PerspectiveCamera(60,1,.1,100);camera.position.set(0,8,8);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
const canvas=new EventTarget();canvas.getBoundingClientRect=()=>({left:0,top:0,width:400,height:400});canvas.focus=()=>{};
const player={model,canvas,camera,pos:new T.Vector3(0,0,4),ground:()=>0,free:()=>true,active:true,paused:()=>false,clear(){this.drag=null;},update(){}};
// A merged building mesh has a tall bounding box but still contains a valid tread.
const merged=new T.BufferGeometry();merged.setAttribute('position',new T.Float32BufferAttribute([4,2,3,4,2,5,6,2,5,4,2,3,6,2,5,6,2,3,4,2,3,4,8,3,6,8,3],3));
scene.add(new T.Mesh(merged,new T.MeshBasicMaterial()));
const raised=new T.Mesh(new T.BoxGeometry(2,.16,2),new T.MeshBasicMaterial());raised.position.set(3,.08,0);scene.add(raised);
const backfaceFloor=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({side:T.DoubleSide}));backfaceFloor.rotation.x=Math.PI/2;backfaceFloor.position.set(-4,.2,0);scene.add(backfaceFloor);
const surfaces=createSurfacePicker(scene,player,T);assert(Math.abs(surfaces.height(-4,0,0)-.2)<1e-6,"double-sided downward-wound pavement is still a visible floor");assert(Math.abs(surfaces.height(3,0,0)-.16)<1e-6,"overlapping road/sidewalk must use the visible top surface");assert(Math.abs(surfaces.height(5,4,2.12)-2)<1e-6);assert(Math.abs(surfaces.height(7,0,4)-4)<1e-6);assert(Math.abs(surfaces.height(7,0,0))<1e-6);const backCamera=camera.clone();backCamera.position.set(-4,8,8);backCamera.lookAt(-4,.2,0);backCamera.updateMatrixWorld(true);player.camera=backCamera;assert(Math.abs(surfaces.pick(200,200,canvas).y-.2)<1e-5);player.camera=camera;surfaces.dispose();
let starts=0;const original=player.update;
const click=installClickWalking({scene,player,getState:()=>({zone:'outside'})},T,{onStart(){starts++;}});
function up(button=0,moved=false,type='mouse'){
 player.drag={id:1,moved};const down=new Event('pointerdown');Object.assign(down,{pointerId:1,button,pointerType:type,clientX:200,clientY:200});canvas.dispatchEvent(down);if(moved){const move=new Event('pointermove');Object.assign(move,{pointerId:1,clientX:230,clientY:200});canvas.dispatchEvent(move);}const event=new Event('pointerup',{cancelable:true});Object.assign(event,{pointerType:type,button,pointerId:1,clientX:200,clientY:200});canvas.dispatchEvent(event);return event;
}
assert(up().defaultPrevented);assert.equal(starts,1);assert(player.autoWalk);assert(Math.abs(player.autoWalk.target.z)<.01);
player.pos.copy(new T.Vector3(player.autoWalk.target.x,0,player.autoWalk.target.z));player.update(1/60,10);assert.equal(player.autoWalk,null,'arriving at target stops walking');
up(2);up(0,true);up(0,false,'touch');assert.equal(starts,1,'right clicks, drags and touches must not start click walking');
player.pos.z=4;up();player.autoWalk.cancel();assert.equal(player.autoWalk,null);
click.dispose();assert.equal(player.update,original);
console.log('PASS: continuous stair floor context, floor-specific physical surface projection, left-tap route, arrival/cancel stop, and preserved right-drag/touch camera gestures.');
