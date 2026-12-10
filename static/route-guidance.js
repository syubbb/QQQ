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
 const initial=remaining.find(point=>distance(point,start)>.25)??remaining.at(-1);
 const delta=Math.atan2(initial.x-start.x,initial.z-start.z)-heading;
 const joinDistance=Math.cos(delta)<.8?6.5:3;
 let travelled=0,join=null,index=1;
 for(;index<remaining.length;index++){
  const a=remaining[index-1],b=remaining[index],length=distance(a,b);
  if(travelled+length>=joinDistance){const t=(joinDistance-travelled)/length;join={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};break;}
  travelled+=length;
 }
 if(!join){join=remaining.at(-1);index=remaining.length-1;}
 const ahead=Math.sin(heading)*(join.x-start.x)+Math.cos(heading)*(join.z-start.z);
 const side=Math.cos(heading)*(join.x-start.x)-Math.sin(heading)*(join.z-start.z);
 const turning=Math.abs(Math.atan2(side,ahead))>Math.PI/5;
 for(const lead of turning?[5,3.6,2.9,1.8,.55]:[1.15,.55,.25]){
  const forward={x:start.x+Math.sin(heading)*lead,z:start.z+Math.cos(heading)*lead};
  if(!canWalk(player,start,forward))continue;
  const toJoin={x:join.x-start.x,z:join.z-start.z};
  const away=Math.sin(heading)*toJoin.x+Math.cos(heading)*toJoin.z<0;
  const lowAlignedView=!!player.camera&&(player.viewPitch??.1)<.42&&Math.cos((player.viewYaw??heading)-heading)>.8;
  const preferredSide=side<0?-1:1;
  const sidePaths=[preferredSide,-preferredSide].map(side=>[start,forward,{x:forward.x+Math.cos(heading)*side*(away?Math.max(1.45,lead*.85):1.45),z:forward.z-Math.sin(heading)*side*(away?Math.max(1.45,lead*.85):1.45)},join]);
  // A small, collision-checked near-foot lane keeps the next chevrons outside the avatar silhouette.
  const variants=away?sidePaths:lowAlignedView?[...sidePaths,[start,forward,join]]:[[start,forward,join]];
  for(const points of variants){
   if(!points.slice(1).every((point,i)=>canWalk(player,points[i],point)))continue;
   const prefix=traceWalkHeights(player,points);return [...prefix,...remaining.slice(index)];
  }
 }
 return remaining;
}
// Detect crossings between samples as well as points inside the avatar's clearance.
function segmentDistance(center,a,b){
 const x=b.x-a.x,z=b.z-a.z,length=x*x+z*z;
 const t=length?Math.max(0,Math.min(1,((center.x-a.x)*x+(center.z-a.z)*z)/length)):0;
 return Math.hypot(a.x+x*t-center.x,a.z+z*t-center.z);
}

export function avoidAvatar(player,path,canWalk=lineWalkable){
 const center={x:player.pos.x,z:player.pos.z};
 const clearance=1.25;
 const departure=path.findIndex(p=>distance(center,p)>=clearance);
 if(departure<0)return path;
 let crossing=-1;
 for(let i=departure;i<path.length-1;i++){
  if(segmentDistance(center,path[i],path[i+1])<clearance)crossing=i;
 }
 if(crossing<0)return path;
 const exit=path.findIndex((p,i)=>i>crossing&&distance(center,p)>=1.7);
 if(exit<0)return path.slice(0,departure+1);
 const end=path[exit];
 const heading=Number.isFinite(player.heading)?player.heading:player.model?.rotation?.y??player.viewYaw??0;
 const endAngle=Math.atan2(end.x-center.x,end.z-center.z);
 const sweep=Math.atan2(Math.sin(endAngle-heading),Math.cos(endAngle-heading));
 for(const radius of [3.2,2.5,1.8]){
  for(const angle of [sweep,sweep+(sweep>0?-2:2)*Math.PI]){
   const count=Math.max(2,Math.ceil(Math.abs(angle)/(Math.PI/14)));
   const arc=Array.from({length:count+1},(_,i)=>{
    const a=heading+angle*i/count;
    return {x:center.x+Math.sin(a)*radius,z:center.z+Math.cos(a)*radius};
   });
   const next=[{...center,y:player.pos.y},...arc,end];
   if(next.slice(1).every((point,i)=>canWalk(player,next[i],point)&&(i===0||segmentDistance(center,next[i],point)>=clearance))){
    return [...traceWalkHeights(player,next),...path.slice(exit+1)];
   }
  }
 }
 // A narrow corridor may have no safe return arc. Continue beyond the occupied area.
 return path.slice(exit);
}

// Round only corners that have room for a walkable arc.
export function roundGuideCorners(player,path,canWalk=lineWalkable){
 if(path.length<3)return path;
 const anchors=[path[0]];
 for(let i=1;i<path.length-1;i++){
  const a=path[i-1],b=path[i],c=path[i+1];
  const incoming=Math.atan2(b.x-a.x,b.z-a.z),outgoing=Math.atan2(c.x-b.x,c.z-b.z);
  if(Math.cos(outgoing-incoming)<.999)anchors.push(b);
 }
 anchors.push(path.at(-1));
 const rounded=[anchors[0]];
 let hasArc=false;
 for(let i=1;i<anchors.length-1;i++){
  const a=anchors[i-1],b=anchors[i],c=anchors[i+1];
  const incoming=distance(a,b),outgoing=distance(b,c);
  const trim=Math.min(3.3,incoming*.48,outgoing*.48);
  if(trim<.15){rounded.push(b);continue;}
  const start={x:b.x+(a.x-b.x)*trim/incoming,z:b.z+(a.z-b.z)*trim/incoming};
  const end={x:b.x+(c.x-b.x)*trim/outgoing,z:b.z+(c.z-b.z)*trim/outgoing};
  const curve=Array.from({length:13},(_,n)=>{
   const t=n/12,u=1-t;
   return {x:u*u*start.x+2*u*t*b.x+t*t*end.x,z:u*u*start.z+2*u*t*b.z+t*t*end.z};
  });
  if(curve.every((point,n)=>canWalk(player,n?curve[n-1]:rounded.at(-1),point))&&canWalk(player,end,c)){
   rounded.push(...curve);hasArc=true;
  }else rounded.push(b);
 }
 if(!hasArc)return path;
 rounded.push(anchors.at(-1));
 return traceWalkHeights(player,rounded);
}

// Search along the curve for a safe mark instead of discarding an entire spacing interval.
export function layoutGuideMarkers(path,avatar,offset){
 const candidates=sampleGuidePath(path,.15,500,offset);
 const marks=[];
 let nextAlong=offset;
 for(let i=0;i<candidates.length && marks.length<35;i++){
  const point=candidates[i];
  if(point.along<nextAlong-.001)continue;
  const ahead=candidates[Math.min(i+5,candidates.length-1)];
  const behind=candidates[Math.max(i-5,0)];
  const turning=behind.dx*ahead.dx+behind.dz*ahead.dz<.98;
  const delayed=point.along>nextAlong+.16;
  const sizes=turning||delayed?[1,.88,.76]:[1];
  for(const scale of sizes){
   const dx=avatar.x-point.x,dz=avatar.z-point.z;
   const forwardGap=Math.max(0,Math.abs(dx*point.dx+dz*point.dz)-.37*scale);
   const sidewaysGap=Math.max(0,Math.abs(-dx*point.dz+dz*point.dx)-.32*scale);
   if(Math.hypot(forwardGap,sidewaysGap)<.55)continue;
   if(marks.some(mark=>distance(mark,point)<1.55*(scale+mark.scale)/2&&
      Math.abs((mark.y??avatar.y)-(point.y??avatar.y))<.65))continue;
   marks.push({...point,scale});
   nextAlong=point.along+(turning?1.5:1.85);
   break;
  }
 }
 return marks;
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
 const surfaces=createSurfacePicker(scene,player,T);
 const records=[],pool=[],geometry=new T.PlaneGeometry(1.2,1.65,4,10),base=geometry.attributes.position.array.slice();
 let path=[],routeKey=null,lastZone=null,lastPos=null,disposed=false,failedAt=null,lastHeading=null;
 function release(record){record.mesh.visible=false;pool.push(record.mesh);records.splice(records.indexOf(record),1);}
 function reset(){for(const record of records.slice())release(record);path=[];routeKey=null;lastPos=null;failedAt=null;lastHeading=null;}
 function place(point,now){
  let mesh=pool.pop();
  if(!mesh){mesh=new T.Mesh(geometry.clone(),new T.MeshBasicMaterial({map:texture,transparent:true,opacity:.88,depthWrite:false,depthTest:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,blending:T.NormalBlending,toneMapped:false}));mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.renderOrder=2;group.add(mesh);}
  mesh.visible=true;mesh.material.opacity=.88;
  const pos=mesh.geometry.attributes.position;
  const saved={x:player.pos.x,y:player.pos.y,z:player.pos.z};
  try{
   player.pos.set(point.x,point.y??saved.y,point.z);
   for(let i=0;i<pos.count;i++){
    const across=base[i*3]*point.scale,forward=base[i*3+1]*point.scale;
    const x=point.x-point.dz*across+point.dx*forward;
    const z=point.z+point.dx*across+point.dz*forward;
    const ground=player.ground(x,z);
    const y=surfaces.height(x,z,Number.isFinite(ground)?ground:point.y??saved.y)+.065;
    pos.setXYZ(i,x,y,z);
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
    const oriented=orientGuidePath(player,path);
    const visiblePath=avoidAvatar(player,roundGuideCorners(player,oriented));
    const beginsAtAvatar=visiblePath.length>0&&distance(player.pos,visiblePath[0])<.1;
    const startOffset=!beginsAtAvatar?.25:visiblePath!==oriented?1.1:2.75;
    for(const point of layoutGuideMarkers(visiblePath,player.pos,startOffset))place(point,now);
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
 return {update,dispose(){if(disposed)return;disposed=true;if(player.update===wrappedUpdate)player.update=originalUpdate;for(const mesh of group.children){mesh.geometry.dispose();mesh.material.dispose();}geometry.dispose();texture.dispose();surfaces.dispose();records.length=pool.length=0;group.removeFromParent();},get markerCount(){return records.length;}};
}
