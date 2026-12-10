import {planGuidePath} from './route-guidance.js?v=mobile-blue-arrow-20261211';
import {createSurfacePicker,traceWalkHeights} from './walk-surfaces.js?v=mobile-blue-arrow-20261211';
export function installClickWalking(world,T,{onStart=()=>{}}={}){
 const player=world.player,canvas=player.canvas;let scene=world.scene??player.model;while(scene?.parent)scene=scene.parent;
 const surfaces=createSurfacePicker(scene,player,T);let zone=null,walk=null,press=null;
 function cancel(){if(player.autoWalk===walk)player.autoWalk=null;walk=null;canvas.dataset&&(canvas.dataset.clickWalking="stopped");}
 function pointerDown(e){press=e.button===0&&e.pointerType!=="touch"?{id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}:null;if(canvas.dataset)canvas.dataset.clickWalking=press?"pressed":"camera";}
 function pointerMove(e){if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>7)press.moved=true;}
 function resetPress(){press=null;}
 function pointerUp(event){
  const drag=press;press=null;
  const reason=event.pointerType==='touch'?'touch':event.button!==0?'camera':!drag?'no-press':drag.moved?'dragged':drag.id!==event.pointerId?'pointer-mismatch':player.pinch?'pinch':!player.active?'inactive':player.seated?'seated':player.photoMode?'photo':player.paused?.()?'paused':null;if(reason){if(canvas.dataset)canvas.dataset.clickWalking=reason;return;}
  // A left tap walks; dragging still goes to the original camera controls.
  event.preventDefault();event.stopImmediatePropagation();player.drag=null;player.pinch=null;onStart();player.autoWalk?.cancel?.();
  const hit=surfaces.pick(event.clientX,event.clientY,canvas);if(!hit){if(canvas.dataset)canvas.dataset.clickWalking="no-surface";return;}
  const path=planGuidePath(player,hit);if(path.length<2||Math.hypot(path.at(-1).x-hit.x,path.at(-1).z-hit.z)>.3){if(canvas.dataset)canvas.dataset.clickWalking="blocked";return;}
  const terrain=traceWalkHeights(player,path);if(!terrain.length||hit.normalY>.72&&Math.abs(terrain.at(-1).y-hit.y)>.75){if(canvas.dataset)canvas.dataset.clickWalking="different-floor:"+terrain.at(-1).y.toFixed(2)+":"+hit.y.toFixed(2);return;}
  player.clear();let index=1;
  walk={target:path[index],speedMultiplier:1,cancel,advance(){
   if(player.autoWalk!==walk){walk=null;return;}
   while(index<path.length&&Math.hypot(player.pos.x-path[index].x,player.pos.z-path[index].z)<.2)index++;
   if(index>=path.length){cancel();return;}walk.target=path[index];
  }};player.autoWalk=walk;if(canvas.dataset)canvas.dataset.clickWalking="moving";canvas.focus({preventScroll:true});
 }
 canvas.addEventListener('pointerdown',pointerDown,true);canvas.addEventListener('pointermove',pointerMove,true);canvas.addEventListener('pointercancel',resetPress,true);canvas.addEventListener('pointerup',pointerUp,true);
 const original=player.update;
 const wrapped=function(dt,now){
  const state=world.getState?.()??{},next=[state.zone,state.hallLevel,state.foyerFloor].join(':');
  if(zone!==next){if(zone!==null)cancel();zone=next;surfaces.refresh();}
  if(walk&&player.autoWalk===walk)walk.advance();
  return original.call(this,dt,now);
 };
 player.update=wrapped;
 return {dispose(){cancel();canvas.removeEventListener('pointerdown',pointerDown,true);canvas.removeEventListener('pointermove',pointerMove,true);canvas.removeEventListener('pointercancel',resetPress,true);canvas.removeEventListener('pointerup',pointerUp,true);if(player.update===wrapped)player.update=original;surfaces.dispose();}};
}
