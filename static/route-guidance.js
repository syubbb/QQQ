import{traceWalkHeights,createSurfacePicker}from"./walk-surfaces.js?v=surface-index-20261210";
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
  const found=canWalk(player,from,goal)?[goal]:findPath(player,from,goal,distance(from,goal)>8?.8:.38);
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
 ctx.strokeStyle=style.color;ctx.lineWidth=11;ctx.lineCap='round';ctx.lineJoin='round';ctx.shadowColor=style.color;ctx.shadowBlur=17;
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
export function createRouteGuidance(world,T,{onStatus=()=>{}}={}) {
 let scene=world.scene??world.player?.model;while(scene?.parent)scene=scene.parent;
 if(!scene||!world.automaticRoute)return {update(){},dispose(){}};
 const player=world.player,group=new T.Group();group.name='floor-route-guidance';scene.add(group);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;drawGuideGlyph(canvas.getContext('2d'),GUIDE_STYLES[0],128);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 const surfaces=createSurfacePicker(scene,player,T);
 const records=[],pool=[],geometry=new T.PlaneGeometry(.72,1.28,1,4),base=geometry.attributes.position.array.slice();
 let path=[],routeKey=null,lastZone=null,lastPos=null,disposed=false,generation=0,failedAt=null;
 function release(record){record.mesh.visible=false;pool.push(record.mesh);records.splice(records.indexOf(record),1);}
 function reset(){for(const record of records.slice())release(record);path=[];routeKey=null;lastPos=null;failedAt=null;}
 function place(point,now){
  let mesh=pool.pop();
  if(!mesh){mesh=new T.Mesh(geometry.clone(),new T.MeshBasicMaterial({map:texture,transparent:true,opacity:.88,depthWrite:false,depthTest:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,blending:T.AdditiveBlending}));mesh.raycast=()=>{};mesh.renderOrder=2;group.add(mesh);}
  mesh.visible=true;mesh.material.opacity=.88;
  const pos=mesh.geometry.attributes.position;
  const saved={x:player.pos.x,y:player.pos.y,z:player.pos.z},rows=new Map();
  try{
   for(let i=0;i<pos.count;i++){
    const forward=base[i*3+1];let y=rows.get(forward);
    if(y===undefined){
     player.pos.set(point.x,point.y??saved.y,point.z);
     const cx=point.x+point.dx*forward,cz=point.z+point.dz*forward;
     y=surfaces.height(cx,cz,player.ground(cx,cz))+.045;rows.set(forward,y);
    }
    pos.setXYZ(i,point.x-point.dz*base[i*3]+point.dx*forward,y,point.z+point.dx*base[i*3]+point.dz*forward);
   }
  }finally{player.pos.set(saved.x,saved.y,saved.z);}
  pos.needsUpdate=true;mesh.geometry.computeBoundingSphere();
  records.push({...point,mesh,generation,retired:null,passed:null});
 }
 function update(state={},now=performance.now()){
  if(disposed)return;
  group.visible=player.active&&!player.seated&&!player.photoMode&&!state.journey&&['outside','outsideUpper'].includes(state.zone);
  if(!group.visible){if(path.length)reset();return;}
  const zone=[state.zone,state.stationExit,state.hallLevel,state.foyerFloor].join(':');
  if(zone!==lastZone){reset();lastZone=zone;surfaces.refresh();}
  const moved=!lastPos||distance(player.pos,lastPos)>.02;
  const route=world.automaticRoute(state);
  const key=route&&!route.done&&!route.wait?`${route.key??''}:${route.x}:${route.z}:${route.action??''}`:null;
  let projection=projectGuidePath(player.pos,path),replanned=false;
  const exhausted=path.length>1&&distance(player.pos,path.at(-1))<2&&route&&distance(path.at(-1),route)>1;
  if(key!==routeKey || exhausted || (key && ((!projection && (!failedAt||distance(player.pos,failedAt)>.35)) || projection?.distance>.55 || (moved && projection?.distance>.18 && !lineWalkable(player,player.pos,projection.point))))){
   routeKey=key;path=key?traceWalkHeights(player,planGuidePath(player,route)):[];projection=projectGuidePath(player.pos,path);generation++;replanned=true;failedAt=path.length?null:{x:player.pos.x,z:player.pos.z};
   for(const record of records)if(record.retired===null)record.retired=now;
   onStatus({available:path.length>1,waiting:!!route?.wait,done:!!route?.done});
  }
  if(path.length && (moved||replanned)){
   const progress=projection?.along??0;
   for(const record of records)if(record.passed===null&&record.generation===generation&&record.along<=progress+.15)record.passed=now;
   const offset=1.1+Math.max(0,Math.ceil((progress+.9-1.1)/1.8))*1.8;
   const points=sampleGuidePath(path,1.8,32,offset);
   for(const point of points){
    const existing=records.find(r=>r.retired===null&&r.passed===null&&distance(r,point)<.05&&r.dx*point.dx+r.dz*point.dz>.8);
    if(!existing)place(point,now);
   }
  }
  for(const record of records.slice()){
   const ending=record.passed??record.retired,fade=ending===null?1:Math.max(0,1-(now-ending)/(record.passed!==null?600:120));
   record.mesh.material.opacity=.88*fade;if(fade===0)release(record);
  }
  while(records.length>80)release(records.find(r=>r.retired!==null)??records[0]);
  lastPos={x:player.pos.x,z:player.pos.z};
 }
 // Physics calls this before the venue renders: no timeout and no extra-frame delay.
 const originalUpdate=player.update;
 const wrappedUpdate=typeof originalUpdate==='function'?function(dt,now){const result=originalUpdate.call(this,dt,now);update(world.getState?.()??{},now);return result;}:null;
 if(wrappedUpdate)player.update=wrappedUpdate;
 return {update,dispose(){if(disposed)return;disposed=true;if(player.update===wrappedUpdate)player.update=originalUpdate;for(const mesh of group.children){mesh.geometry.dispose();mesh.material.dispose();}geometry.dispose();texture.dispose();surfaces.dispose();records.length=pool.length=0;group.removeFromParent();},get markerCount(){return records.length;}};
}
