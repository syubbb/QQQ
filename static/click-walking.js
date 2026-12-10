import {planGuidePath} from './route-guidance.js?v=surface-index-20261210';
import {createSurfacePicker,traceWalkHeights} from './walk-surfaces.js?v=surface-index-20261210';
export function installClickWalking(world,T,{onStart=()=>{}}={}){
 const player=world.player,canvas=player.canvas;let scene=world.scene??player.model;while(scene?.parent)scene=scene.parent;
 const surfaces=createSurfacePicker(scene,player,T);let zone=null,walk=null;
 function cancel(){if(player.autoWalk===walk)player.autoWalk=null;walk=null;}
 function pointerUp(event){
  const drag=player.drag;
  if(event.pointerType==='touch'||event.button!==0||!drag||drag.moved||drag.id!==event.pointerId||player.pinch||!player.active||player.seated||player.photoMode||player.paused?.())return;
  // A left tap walks; dragging still goes to the original camera controls.
  event.preventDefault();event.stopImmediatePropagation();player.drag=null;player.pinch=null;onStart();player.autoWalk?.cancel?.();
  const hit=surfaces.pick(event.clientX,event.clientY,canvas);if(!hit)return;
  const path=planGuidePath(player,hit);if(path.length<2||Math.hypot(path.at(-1).x-hit.x,path.at(-1).z-hit.z)>.3)return;
  const terrain=traceWalkHeights(player,path);if(!terrain.length||Math.abs(terrain.at(-1).y-hit.y)>.45)return;
  player.clear();let index=1;
  walk={target:path[index],speedMultiplier:1,cancel,advance(){
   if(player.autoWalk!==walk){walk=null;return;}
   while(index<path.length&&Math.hypot(player.pos.x-path[index].x,player.pos.z-path[index].z)<.2)index++;
   if(index>=path.length){cancel();return;}walk.target=path[index];
  }};player.autoWalk=walk;canvas.focus({preventScroll:true});
 }
 canvas.addEventListener('pointerup',pointerUp,true);
 const original=player.update;
 const wrapped=function(dt,now){
  const state=world.getState?.()??{},next=[state.zone,state.hallLevel,state.foyerFloor].join(':');
  if(zone!==next){if(zone!==null)cancel();zone=next;surfaces.refresh();}
  if(walk&&player.autoWalk===walk)walk.advance();
  return original.call(this,dt,now);
 };
 player.update=wrapped;
 return {dispose(){cancel();canvas.removeEventListener('pointerup',pointerUp,true);if(player.update===wrapped)player.update=original;surfaces.dispose();}};
}
