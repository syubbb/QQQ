import assert from 'node:assert/strict';
import {db as T} from '../static/chunk-UTTWRDR2.js';
import {GUIDE_STYLES,planGuidePath,sampleGuidePath,drawGuideGlyph,createRouteGuidance,orientGuidePath,guidanceVisible,roundGuideCorners,avoidAvatar,layoutGuideMarkers} from '../static/route-guidance.js';
const player={pos:new T.Vector3(0,0,0),ground:()=>0,free:(x,z)=>!(Math.abs(x)<1.2 && z>3 && z<7)};
const before=player.pos.clone(),route={x:0,z:12};
const planned=planGuidePath(player,route);assert(planned.length>2,'blocked direct route needs a detour');assert(player.pos.equals(before),'planning must restore the player position');
for(let i=1;i<planned.length;i++)for(let n=0;n<=80;n++){const a=planned[i-1],b=planned[i];assert(player.free(a.x+(b.x-a.x)*n/80,a.z+(b.z-a.z)*n/80),'route crosses obstacle');}
const samples=sampleGuidePath(planned);assert(samples.length>3);assert(samples.every(p=>player.free(p.x,p.z)));
assert.deepEqual(planGuidePath(player,{wait:true}),[]);assert.deepEqual(planGuidePath(player,{done:'arrived'}),[]);
assert.deepEqual(planGuidePath(player,route,{canWalk:()=>false,findPath:()=>null}),[],'unreachable routes must not draw through walls');
assert.deepEqual(planGuidePath(player,{x:NaN,z:0}),[]);
assert(sampleGuidePath([{x:0,z:0},{x:0,z:1000}]).length<=40);
function context(){return new Proxy({}, {get(obj,key){return obj[key]??(()=>{});},set(obj,key,value){obj[key]=value;return true;}});}
assert.equal(GUIDE_STYLES.length,1);assert.equal(GUIDE_STYLES[0].id,'mint');
globalThis.document={createElement:()=>({getContext:()=>context()})};
const scene=new T.Scene(),model=new T.Group();scene.add(model);
Object.assign(player,{model,active:true,free:()=>true});let goal={x:0,z:20};
const world={scene,player,automaticRoute:()=>goal};
const guide=createRouteGuidance(world,T,{});guide.update({zone:'outside'},0);
assert(guide.markerCount>0);assert.equal(player.autoWalk,undefined,'guide must not start automatic walking');
const group=scene.getObjectByName('floor-route-guidance'),first=group.children[0];
assert(Math.abs(first.geometry.boundingSphere.center.z-2.75)<1e-5,'first visible arrow starts at the former second marker');
for(const mesh of group.children){const positions=mesh.geometry.attributes.position;for(let i=0;i<positions.count;i++)assert(Math.abs(positions.getY(i)-.065)<1e-5);}
guide.update({zone:'outside'},3000);assert(first.visible,'stationary route must remain visible without timed fade');assert.equal(first.material.opacity,.88);assert.equal(first.material.blending,T.NormalBlending,'mint must retain color on bright floors');
player.heading=Math.PI/2;guide.update({zone:'outside'},3001);
const facing=sampleGuidePath(orientGuidePath(player,[{x:0,y:0,z:0},{x:0,y:0,z:20}]),1.65,36,.35);
assert(facing[0].dx>.99 && Math.abs(facing[0].dz)<.01,'first arrow must follow avatar facing from its feet');
player.heading=Math.PI;
const returning=sampleGuidePath(orientGuidePath(player,[{x:0,y:0,z:0},{x:0,y:0,z:20}]),1.65,36,.35);assert(returning[0].dz<-.99);
assert(guidanceVisible({zone:'lobby'},player));assert(guidanceVisible({zone:'stairs'},player));assert(guidanceVisible({zone:'plaza'},player));assert(!guidanceVisible({zone:'hall'},player));assert(!guidanceVisible({zone:'lobby'},player,{selectingSeats:true}));
player.heading=Math.PI/2;goal={x:40,z:0};guide.update({zone:'outside'},3002);
assert(group.children.filter(m=>m.visible).every(m=>{m.geometry.computeBoundingBox();return m.geometry.boundingBox.max.z<3;}),'old route must disappear in the same update');
assert(group.children.filter(m=>m.visible).every(m=>m.material.opacity===.88));
player.pos.set(5,0,4);guide.update({zone:'outside'},2500);assert(group.children.some(mesh=>{const p=mesh.geometry.attributes.position;return p.getX(0)>2;}),'route must be replanned from deviated position');
// No debounce: deviation must create a new route during the very next update.
const previous=group.children.filter(m=>m.visible).map(m=>m.geometry.attributes.position.getX(0));
player.pos.set(-5,0,4);guide.update({zone:'outside'},2501);
assert(group.children.some(mesh=>mesh.visible&&mesh.geometry.attributes.position.getX(0)<-1.5));
guide.update({zone:'lobby'},2800);assert.equal(group.visible,true);
guide.update({zone:'hall'},2801);assert.equal(group.visible,false);assert(guide.markerCount<=80);
player.seated=true;guide.update({zone:'hall'},2900);assert.equal(group.visible,false);
guide.dispose();assert.equal(group.parent,null);assert.equal(guide.markerCount,0);
console.log('PASS: collision-aware detours, no teleport/autowalk, wrong-turn replanning, persistent route, terrain placement, facing-led mint arrows, atomic rerouting, immediate opacity, lobby/plaza coverage, visibility and resource cleanup.');

const sameFramePlayer={...player,pos:new T.Vector3(),active:true,seated:false,update(){this.pos.x=4;}};
const frameScene=new T.Scene();sameFramePlayer.model=new T.Group();frameScene.add(sameFramePlayer.model);
const original=sameFramePlayer.update;
const sameFrame=createRouteGuidance({scene:frameScene,player:sameFramePlayer,automaticRoute:()=>({x:0,z:20}),getState:()=>({zone:'outside'})},T);
sameFramePlayer.update(1/60,1);assert(sameFrame.markerCount>0);assert(frameScene.getObjectByName('floor-route-guidance').children.some(m=>m.material.opacity===.88));sameFrame.dispose();assert.equal(sameFramePlayer.update,original);
console.log('PASS: guide updates inside player physics before rendering, without waiting for onFrame or a timer.');

const wideWall={pos:new T.Vector3(),ground:()=>0,free:(x,z)=>!(Math.abs(x)<15&&z>4&&z<9)};
const widePath=planGuidePath(wideWall,{x:0,z:20});assert(widePath.length>2,'larger outdoor detour must not silently lose all arrows');
console.log('PASS: wider outdoor obstacles can reconnect using multiple grid scales.');

// At a low, wide third-person view, a straight centered route can be hidden by the avatar.
const camera=new T.PerspectiveCamera(48,2,.09,310);camera.zoom=.5;camera.position.set(0,1.3,-4.4);camera.lookAt(0,.7,2);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
const viewer={pos:new T.Vector3(),ground:()=>0,free:()=>true,heading:0,viewYaw:0,viewPitch:.1,camera};
const lane=orientGuidePath(viewer,[{x:0,y:0,z:0},{x:0,y:0,z:20}]);
const projected=sampleGuidePath(lane,1.65,6,1.1).map(p=>new T.Vector3(p.x,p.y+.065,p.z).project(camera));
const avatarCorners=[];for(const x of [-.5,.5])for(const y of [0,1.2])for(const z of [-.3,.3])avatarCorners.push(new T.Vector3(x,y,z).project(camera));
const bodyWidth=Math.max(...avatarCorners.map(p=>Math.abs(p.x)));
assert(projected.some(p=>Math.abs(p.x)>bodyWidth+.02),'near-foot arrows must extend beyond the avatar silhouette at 50% zoom');
for(let n=1;n<lane.length;n++)assert(viewer.free(lane[n].x,lane[n].z));
console.log('PASS: low-angle 50% camera keeps a reachable near-foot arrow outside the avatar silhouette.');

const turning={pos:new T.Vector3(),ground:()=>0,free:()=>true,heading:0};
for(const end of [{x:15,z:0},{x:-15,z:0},{x:0,z:-15}]){
 const oriented=orientGuidePath(turning,[turning.pos,end]);
 const rounded=roundGuideCorners(turning,oriented);
 assert.notEqual(rounded,oriented);
 const markers=sampleGuidePath(rounded,1.85,7,2.75);
 assert(markers[0].z>1.4,'start the arc in front of the avatar');
 assert(markers.some(p=>Math.abs(p.dx)>.12&&Math.abs(p.dz)>.12),'use intermediate arc directions');
 assert.equal(roundGuideCorners(turning,oriented,()=>false),oriented,'keep original corners when the arc is blocked');
}

const turnScene=new T.Scene();
const avatar={...turning,active:true,model:new T.Group()};
turnScene.add(avatar.model);
const wideGuide=createRouteGuidance({scene:turnScene,player:avatar,automaticRoute:()=>({x:0,z:-30})},T);
wideGuide.update({zone:'outside'},0);
const centers=turnScene.getObjectByName('floor-route-guidance').children.filter(m=>m.visible).map(m=>m.geometry.boundingSphere.center);
assert(centers.length>=5);
assert(Math.abs(centers[0].z-1.1)<.15,"wide turn starts just in front of the avatar");
assert(Math.max(...centers.map(p=>Math.abs(p.x)))>2,'open-space U-turn must sweep visibly to the side');
for(let i=0;i<centers.length;i++)for(let j=0;j<i;j++){
 assert(Math.hypot(centers[i].x-centers[j].x,centers[i].z-centers[j].z)>=1.17,'folded routes must not stack marks');
}
wideGuide.dispose();

const crossingPath=[{x:0,z:0},{x:0,z:3},{x:0,z:-5},{x:0,z:-12}];
const bypass=avoidAvatar(turning,crossingPath);
assert.deepEqual(bypass.at(-1),crossingPath.at(-1));
assert(bypass.some(point=>Math.abs(point.x)>2.5));
for(let i=1,departed=false;i<bypass.length;i++){
 const a=bypass[i-1],b=bypass[i];
 if(Math.hypot(a.x,a.z)>=1.25)departed=true;
 if(!departed)continue;
 for(let n=0;n<=10;n++)assert(Math.hypot(a.x+(b.x-a.x)*n/10,a.z+(b.z-a.z)*n/10)>=1.249);
}
const restricted=avoidAvatar(turning,crossingPath,()=>false);
assert(restricted.every(point=>Math.hypot(point.x,point.z)>=1.7));

// Exercise a full rotation, with the same route planner and the production marker layout.
const gaps=[];
for(let degree=0;degree<360;degree+=5){
 turning.heading=degree*Math.PI/180;
 const oriented=orientGuidePath(turning,[turning.pos,{x:0,z:32}]);
 const route=avoidAvatar(turning,roundGuideCorners(turning,oriented));
 const marks=layoutGuideMarkers(route,turning.pos,1.1);
 assert(marks.length>=12,'keep the guidance populated across all headings');
 for(let i=1;i<marks.length;i++)gaps.push(marks[i].along-marks[i-1].along);
}
assert(Math.max(...gaps)<=2.7,'open-ground turns must not drop a full arrow interval: '+Math.max(...gaps));
