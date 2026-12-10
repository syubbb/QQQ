import{traceWalkHeights,createSurfacePicker}from"./walk-surfaces.js?v=arrow-clearance-20261211";
import {i as lineWalkable,j as detour} from './chunk-OGGOFZYC.js?v=guide-path-20261210';
export const GUIDE_STYLES = [{id:'mint',name:'薄荷雙箭頭',color:'#82ffcf'}];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// Reuse the original automatic walking collision checks and bounded detour search.
// Never fall back to drawing a straight line through an obstacle.
export function planGuidePath(player,route,{canWalk=lineWalkable,findPath=detour}={}) {
 if(!route || route.done || route.wait || !Number.isFinite(route.x) || !Number.isFinite(route.z))return [];
 const start={x:player.pos.x,z:player.pos.z},points=[start];
 const goals=[...(route.via??[]),route].map(p=>Array.isArray(p)?{x:p[0],z:p[1]}:{x:p.x,z:p.z});
 let length=0;
 for(const goal of goals){
  if(!Number.isFinite(goal.x)||!Number.isFinite(goal.z))break;
  const from=points.at(-1);if(distance(from,goal)<.35)continue;
  let found=canWalk(player,from,goal)?[goal]:null;
  if(!found){for(const step of [distance(from,goal)>8?.8:.38,1.6,3.2]){found=findPath(player,from,goal,step);if(found?.length)break;}}
  if(!found?.length)break;
  let blocked=false;
  for(const point of found){
   if(!canWalk(player,points.at(-1),point)){blocked=true;break;}
   length+=distance(points.at(-1),point);points.push({x:point.x,z:point.z});if(length>70)break;
  }
  if(blocked||length>70)break;
 }
 return points.length>1?points:[];
}
export function sampleGuidePath(points,spacing=1.8,max=40,offset=1.1) {
 const result=[];let remaining=offset,along=0;
 for(let i=1;i<points.length && result.length<max;i++){
  const a=points[i-1],b=points[i],length=distance(a,b);if(length<1e-6)continue;
  const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
  for(;remaining<=length && result.length<max;remaining+=spacing)result.push({x:a.x+dx*remaining,z:a.z+dz*remaining,dx,dz,y:Number.isFinite(a.y)&&Number.isFinite(b.y)?a.y+(b.y-a.y)*remaining/length:undefined,along:along+remaining});
  remaining-=length;along+=length;
 }
 return result;
}
export function drawGuideGlyph(ctx,style=GUIDE_STYLES[0],size=256) {
 ctx.clearRect(0,0,size,size);ctx.save();ctx.scale(size/256,size/256);
 ctx.strokeStyle=style.color;ctx.lineWidth=20;ctx.lineCap='round';ctx.lineJoin='round';ctx.shadowColor=style.color;ctx.shadowBlur=17;
 for(const y of [55,137]){ctx.beginPath();ctx.moveTo(78,y+35);ctx.lineTo(128,y);ctx.lineTo(178,y+35);ctx.stroke();}
 ctx.restore();
}
export function projectGuidePath(pos,path){
 let best=null,along=0;
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);if(!length)continue;
  const t=Math.max(0,Math.min(1,((pos.x-a.x)*dx+(pos.z-a.z)*dz)/(length*length)));
  const point={x:a.x+dx*t,z:a.z+dz*t},gap=distance(pos,point);
  if(!best||gap<best.distance)best={point,distance:gap,along:along+length*t,index:i};along+=length;
 }
 return best;
}
export function guidanceVisible(state,player,{selectingSeats=false}={}){
 const zone=String(state.zone??'').toLowerCase();
 return !!player.active&&!player.seated&&!player.photoMode&&!state.journey&&!selectingSeats&&!/^(hall\d*|auditorium|seating|seatmap|seat)$/.test(zone);
}
// Keep the destination, but connect it from the avatar's current facing direction.
export function orientGuidePath(player,path,{canWalk=lineWalkable}={}){
 if(path.length<2)return path;
 const start={x:player.pos.x,y:player.pos.y,z:player.pos.z};
 const heading=Number.isFinite(player.heading)?player.heading:player.model?.rotation?.y??player.viewYaw??0;
 const projection=projectGuidePath(start,path);if(!projection)return path;
 const remaining=[start,...path.slice(projection.index)];
 // Join a few metres ahead so an about-face creates a short return curve instead of a line behind the player.
 let travelled=0,join=null,index=1;
 for(;index<remaining.length;index++){
  const a=remaining[index-1],b=remaining[index],length=distance(a,b);
  if(travelled+length>=3){const t=(3-travelled)/length;join={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};break;}
  travelled+=length;
 }
 if(!join){join=remaining.at(-1);index=remaining.length-1;}
 for(const lead of [1.15,.55,.25]){
  const forward={x:start.x+Math.sin(heading)*lead,z:start.z+Math.cos(heading)*lead};
  if(!canWalk(player,start,forward))continue;
  const toJoin={x:join.x-start.x,z:join.z-start.z};
  const away=Math.sin(heading)*toJoin.x+Math.cos(heading)*toJoin.z<0;
  const lowAlignedView=!!player.camera&&(player.viewPitch??.1)<.42&&Math.cos((player.viewYaw??heading)-heading)>.8;
  const sidePaths=[1,-1].map(side=>[start,forward,{x:forward.x+Math.cos(heading)*side*1.45,z:forward.z-Math.sin(heading)*side*1.45},join]);
  // A small, collision-checked near-foot lane keeps the next chevrons outside the avatar silhouette.
  const variants=away?sidePaths:lowAlignedView?[...sidePaths,[start,forward,join]]:[[start,forward,join]];
  for(const points of variants){
   if(!points.slice(1).every((point,i)=>canWalk(player,points[i],point)))continue;
   const prefix=traceWalkHeights(player,points);return [...prefix,...remaining.slice(index)];
  }
 }
 return remaining;
}
export function turnCue(player,path,heading,canWalk=lineWalkable){
 const projection=projectGuidePath(player.pos,path);
 if(!projection)return null;
 const [target]=sampleGuidePath(path,1,1,projection.along+3);
 const next=target??path.at(-1);
 const dx=next.x-player.pos.x,dz=next.z-player.pos.z;
 if(Math.hypot(dx,dz)<1)return null;
 const angle=Math.atan2(Math.sin(Math.atan2(dx,dz)-heading),Math.cos(Math.atan2(dx,dz)-heading));
 if(Math.abs(angle)<Math.PI/5)return null;
 const forwardX=Math.sin(heading),forwardZ=Math.cos(heading);
 for(const lead of [2.75,2,1.4]){
  const point={x:player.pos.x+forwardX*lead,z:player.pos.z+forwardZ*lead};
  if(!canWalk(player,player.pos,point))continue;
  const surface=traceWalkHeights(player,[player.pos,point]).at(-1);
  return {...point,y:surface.y,dx:forwardX,dz:forwardZ,turn:(Math.abs(angle)>Math.PI*.76?'return-':'turn-')+(angle>0?'right':'left')};
 }
 return null;
}

function drawTurnGlyph(ctx,kind,color){
 ctx.save();
 if(kind.endsWith('left')){ctx.translate(128,0);ctx.scale(-1,1);}
 ctx.strokeStyle=color;ctx.lineWidth=9;ctx.lineCap='round';ctx.lineJoin='round';
 ctx.shadowColor=color;ctx.shadowBlur=8;ctx.beginPath();ctx.moveTo(39,105);
 if(kind.startsWith('return')){
  ctx.lineTo(39,48);ctx.bezierCurveTo(39,16,89,16,89,48);ctx.lineTo(89,91);
  ctx.moveTo(75,77);ctx.lineTo(89,91);ctx.lineTo(103,77);
 }else{
  ctx.lineTo(39,64);ctx.quadraticCurveTo(39,37,66,37);ctx.lineTo(97,37);
  ctx.moveTo(83,23);ctx.lineTo(97,37);ctx.lineTo(83,51);
 }
 ctx.stroke();ctx.restore();
}

export function createRouteGuidance(world,T,{onStatus=()=>{}}={}) {
 let scene=world.scene??world.player?.model;while(scene?.parent)scene=scene.parent;
 if(!scene||!world.automaticRoute)return {update(){},dispose(){}};
 const player=world.player,group=new T.Group();group.name='floor-route-guidance';scene.add(group);
 const mobile=globalThis.matchMedia?.('(pointer: coarse), (max-width: 760px)').matches;
 const style=mobile?{...GUIDE_STYLES[0],color:'#a6ddff'}:GUIDE_STYLES[0];
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;drawGuideGlyph(canvas.getContext('2d'),style,128);
 const guidePixel=Array.from(canvas.getContext('2d').getImageData?.(64,28,1,1)?.data??[]);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 const turnTextures=new Map();
 function markerTexture(kind){
  if(!kind)return texture;
  if(!turnTextures.has(kind)){
   const image=document.createElement('canvas');image.width=image.height=128;
   drawTurnGlyph(image.getContext('2d'),kind,style.color);
   const map=new T.CanvasTexture(image);map.colorSpace=T.SRGBColorSpace;turnTextures.set(kind,map);
  }
  return turnTextures.get(kind);
 }
 const surfaces=createSurfacePicker(scene,player,T);
 const records=[],pool=[],geometry=new T.PlaneGeometry(1.2,1.65,1,6),base=geometry.attributes.position.array.slice();
 let path=[],routeKey=null,lastZone=null,lastPos=null,disposed=false,failedAt=null,lastHeading=null;
 function release(record){record.mesh.visible=false;pool.push(record.mesh);records.splice(records.indexOf(record),1);}
 function reset(){for(const record of records.slice())release(record);path=[];routeKey=null;lastPos=null;failedAt=null;lastHeading=null;}
 function place(point,now){
  let mesh=pool.pop();
  if(!mesh){mesh=new T.Mesh(geometry.clone(),new T.MeshBasicMaterial({map:texture,transparent:true,opacity:.88,depthWrite:false,depthTest:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,blending:T.NormalBlending,toneMapped:false}));mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.renderOrder=2;group.add(mesh);}
  mesh.visible=true;mesh.material.opacity=.88;mesh.material.map=markerTexture(point.turn);
  const pos=mesh.geometry.attributes.position;
  const saved={x:player.pos.x,y:player.pos.y,z:player.pos.z},rows=new Map();
  try{
   for(let i=0;i<pos.count;i++){
    const forward=base[i*3+1];let y=rows.get(forward);
    if(y===undefined){
     player.pos.set(point.x,point.y??saved.y,point.z);
     const cx=point.x+point.dx*forward,cz=point.z+point.dz*forward;
     const ground=player.ground(cx,cz);y=surfaces.height(cx,cz,Number.isFinite(ground)?ground:point.y??saved.y)+.065;rows.set(forward,y);
    }
    pos.setXYZ(i,point.x-point.dz*base[i*3]+point.dx*forward,y,point.z+point.dx*base[i*3]+point.dz*forward);
   }
  }finally{player.pos.set(saved.x,saved.y,saved.z);}
  pos.needsUpdate=true;mesh.geometry.computeBoundingSphere();
  records.push({...point,mesh});
 }
 function update(state={},now=performance.now()){
  if(disposed)return;
  const selectingSeats=!!document.getElementById?.('seatDialog')?.open||!!document.getElementById?.('shareSeat')?.open;
  group.visible=guidanceVisible(state,player,{selectingSeats});
  if(player.canvas?.dataset)player.canvas.dataset.floorGuideVisible=String(group.visible);
  if(!group.visible){if(path.length)reset();return;}
  const zone=[state.zone,state.stationExit,state.hallLevel,state.foyerFloor].join(':');
  if(zone!==lastZone){reset();lastZone=zone;surfaces.refresh();}
  const moved=!lastPos||distance(player.pos,lastPos)>.002;
  const heading=Number.isFinite(player.heading)?player.heading:player.model?.rotation?.y??player.viewYaw??0;
  const turned=lastHeading===null||Math.abs(Math.atan2(Math.sin(heading-lastHeading),Math.cos(heading-lastHeading)))>.07;
  const route=world.automaticRoute(state);
  const key=route&&!route.done&&!route.wait?`${route.key??''}:${route.x}:${route.z}:${route.action??''}`:null;
  let projection=projectGuidePath(player.pos,path),replanned=false;
  const exhausted=path.length>1&&distance(player.pos,path.at(-1))<2&&route&&distance(path.at(-1),route)>1;
  if(key!==routeKey || exhausted || (key && ((!projection && (!failedAt||distance(player.pos,failedAt)>.35)) || projection?.distance>.55 || (moved && projection?.distance>.18 && !lineWalkable(player,player.pos,projection.point))))){
   routeKey=key;path=key?traceWalkHeights(player,planGuidePath(player,route)):[];projection=projectGuidePath(player.pos,path);replanned=true;failedAt=path.length?null:{x:player.pos.x,z:player.pos.z};
   
   onStatus({available:path.length>1,waiting:!!route?.wait,done:!!route?.done});
  }
  if(replanned||moved||turned){
   // Replace the entire old route atomically in this frame; no passed-mark fade or overlapping routes.
   for(const record of records.slice())release(record);
   if(path.length){
    const visiblePath=orientGuidePath(player,path),points=sampleGuidePath(visiblePath,1.65,35,1.1+1.65);
    const cue=turnCue(player,path,heading);
    if(cue)place(cue,now);
    for(const point of points){
     if(cue&&(point.along<4.4||distance(point,cue)<1.4))continue;
     const dx=player.pos.x-point.x,dz=player.pos.z-point.z;
     // Keep the painted chevrons clear of the avatar, including on a return bend.
     const forwardGap=Math.max(0,Math.abs(dx*point.dx+dz*point.dz)-.37);
     const sidewaysGap=Math.max(0,Math.abs(-dx*point.dz+dz*point.dx)-.32);
     if(Math.hypot(forwardGap,sidewaysGap)>=.55)place(point,now);
    }
   }
   lastHeading=heading;lastPos={x:player.pos.x,z:player.pos.z};
  }
  if(player.canvas?.dataset){
   player.canvas.dataset.floorGuideMarkers=String(records.length);
   const first=records[0],center=first?.mesh.geometry.boundingSphere?.center;
   player.canvas.dataset.floorGuideDebug=JSON.stringify({root:scene.type,attached:group.parent===scene,rootVisible:scene.visible,meshVisible:first?.mesh.visible,position:[player.pos.x,player.pos.y,player.pos.z],point:first?[first.x,first.y,first.z]:null,center:center?[center.x,center.y,center.z]:null,groupPosition:group.position.toArray(),rootPosition:scene.position.toArray(),layers:[player.camera?.layers.mask,group.layers.mask,first?.mesh.layers.mask],blend:first?.mesh.material.blending,pixel:guidePixel,camera:player.camera?.position.toArray()});
  }
 }
 // Physics calls this before the venue renders: no timeout and no extra-frame delay.
 const originalUpdate=player.update;
 const wrappedUpdate=typeof originalUpdate==='function'?function(dt,now){const result=originalUpdate.call(this,dt,now);update(world.getState?.()??{},now);return result;}:null;
 if(wrappedUpdate)player.update=wrappedUpdate;
 return {update,dispose(){if(disposed)return;disposed=true;if(player.update===wrappedUpdate)player.update=originalUpdate;for(const mesh of group.children){mesh.geometry.dispose();mesh.material.dispose();}geometry.dispose();texture.dispose();for(const map of turnTextures.values())map.dispose();surfaces.dispose();records.length=pool.length=0;group.removeFromParent();},get markerCount(){return records.length;}};
}
