// Ground functions select a floor using the player's current elevation.
// Advance that elevation along the route, then restore the real player exactly.
export function traceWalkHeights(player,path){
 if(!path.length)return [];
 const saved={x:player.pos.x,y:player.pos.y,z:player.pos.z},result=[{...path[0],y:saved.y}];
 try{
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.16));
   for(let n=1;n<=steps;n++){
    const x=a.x+(b.x-a.x)*n/steps,z=a.z+(b.z-a.z)*n/steps;
    const y=player.ground(x,z);if(!Number.isFinite(y))return result;
    player.pos.set(x,y,z);result.push({x,y,z});
   }
  }
 }finally{player.pos.set(saved.x,saved.y,saved.z);}
 return result;
}
export function createSurfacePicker(scene,player,T){
 const ray=new T.Raycaster(),normal=new T.Vector3(),matrix=new T.Matrix3(),bounds=new T.Box3(),cache=new Map();let floors=[];
 function refresh(){
  floors=[];cache.clear();scene.updateMatrixWorld(true);
  scene.traverseVisible(object=>{
   if(!object.isMesh||!object.geometry||object===player.model)return;
   for(let p=object;p;p=p.parent)if(p===player.model||p.name==='floor-route-guidance')return;
   const materials=Array.isArray(object.material)?object.material:[object.material];if(materials.every(m=>m?.transparent&&m.opacity<.3))return;
   bounds.setFromObject(object);const h=bounds.max.y-bounds.min.y,w=bounds.max.x-bounds.min.x,d=bounds.max.z-bounds.min.z;
   // Flat floors and individual stair treads. Exclude walls, whole buildings and chairs' backs.
   if(h<=.7&&w>.25&&d>.12)floors.push(object);
  });
 }
 function up(hit){return hit.face&&normal.copy(hit.face.normal).applyMatrix3(matrix.getNormalMatrix(hit.object.matrixWorld)).normalize().y>.72;}
 function height(x,z,expected){
  const key=[x.toFixed(2),z.toFixed(2),expected.toFixed(2)].join(':');if(cache.has(key))return cache.get(key);
  ray.set(new T.Vector3(x,expected+.36,z),new T.Vector3(0,-1,0));ray.near=0;ray.far=.72;
  const hits=ray.intersectObjects(floors,false).filter(up);const chosen=hits.sort((a,b)=>Math.abs(a.point.y-expected)-Math.abs(b.point.y-expected))[0];
  const y=chosen?.point.y??expected;cache.set(key,y);if(cache.size>4096)cache.delete(cache.keys().next().value);return y;
 }
 function pick(x,y,canvas){
  const rect=canvas.getBoundingClientRect();ray.near=0;ray.far=160;ray.setFromCamera(new T.Vector2((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1),player.camera);
  return ray.intersectObjects(floors,false).find(up)?.point.clone()??null;
 }
 refresh();return {refresh,height,pick,dispose(){floors=[];cache.clear();}};
}
