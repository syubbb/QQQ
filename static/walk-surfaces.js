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
 const ray=new T.Raycaster(),normal=new T.Vector3(),matrix=new T.Matrix3(),cache=new Map(),cells=new Map(),wide=[];
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),ab=new T.Vector3(),ac=new T.Vector3(),transform=new T.Matrix4(),instance=new T.Matrix4();let floors=[];
 const cell=(x,z)=>Math.floor(x/2)+':'+Math.floor(z/2);
 function refresh(){
  floors=[];cache.clear();cells.clear();wide.length=0;scene.updateMatrixWorld(true);
  scene.traverseVisible(object=>{
   if(!object.isMesh||!object.geometry||object.isSkinnedMesh)return;
   for(let p=object;p;p=p.parent)if(p===player.model||p.name==='floor-route-guidance'||p.userData?.tick)return;
   const materials=Array.isArray(object.material)?object.material:[object.material];if(materials.every(m=>m?.transparent&&m.opacity<.3))return;
   floors.push(object);
   const geometry=object.geometry,pos=geometry.attributes.position,index=geometry.index;if(!pos)return;
   // Index horizontal triangles, including treads merged into a whole building mesh.
   for(let n=0;n<(object.isInstancedMesh?object.count:1);n++){
    transform.copy(object.matrixWorld);if(object.isInstancedMesh){object.getMatrixAt(n,instance);transform.multiply(instance);}
    const count=index?index.count:pos.count;
    for(let i=0;i+2<count;i+=3){
     a.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(transform);b.fromBufferAttribute(pos,index?index.getX(i+1):i+1).applyMatrix4(transform);c.fromBufferAttribute(pos,index?index.getX(i+2):i+2).applyMatrix4(transform);
     normal.crossVectors(ab.subVectors(b,a),ac.subVectors(c,a));if(!normal.lengthSq()||Math.abs(normal.y/normal.length())<.72)continue;
     const triangle={ax:a.x,ay:a.y,az:a.z,bx:b.x,by:b.y,bz:b.z,cx:c.x,cy:c.y,cz:c.z};
     const x0=Math.floor(Math.min(a.x,b.x,c.x)/2),x1=Math.floor(Math.max(a.x,b.x,c.x)/2),z0=Math.floor(Math.min(a.z,b.z,c.z)/2),z1=Math.floor(Math.max(a.z,b.z,c.z)/2);
     if((x1-x0+1)*(z1-z0+1)>4096){wide.push(triangle);continue;}
     for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const key=x+':'+z;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(triangle);}
    }
   }
  });
 }
 function up(hit){return hit.face&&normal.copy(hit.face.normal).applyMatrix3(matrix.getNormalMatrix(hit.object.matrixWorld)).normalize().y>.72;}
 function height(x,z,expected){
  const key=[x.toFixed(2),z.toFixed(2),expected.toFixed(2)].join(':');if(cache.has(key))return cache.get(key);
  let chosen=null;
  for(const t of [...cells.get(cell(x,z))??[],...wide]){
   const den=(t.bz-t.cz)*(t.ax-t.cx)+(t.cx-t.bx)*(t.az-t.cz);if(Math.abs(den)<1e-10)continue;
   const u=((t.bz-t.cz)*(x-t.cx)+(t.cx-t.bx)*(z-t.cz))/den,v=((t.cz-t.az)*(x-t.cx)+(t.ax-t.cx)*(z-t.cz))/den;
   if(u<-.0001||v<-.0001||u+v>1.0001)continue;
   const y=u*t.ay+v*t.by+(1-u-v)*t.cy;if(Math.abs(y-expected)<.36&&(chosen===null||y>chosen))chosen=y;
  }
  chosen??=expected;cache.set(key,chosen);if(cache.size>4096)cache.delete(cache.keys().next().value);return chosen;
 }
 function pick(x,y,canvas){
  const rect=canvas.getBoundingClientRect();ray.near=0;ray.far=160;ray.setFromCamera(new T.Vector2((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1),player.camera);
  for(const hit of ray.intersectObjects(floors,false)){if(!hit.face)continue;let normalY=normal.copy(hit.face.normal).applyMatrix3(matrix.getNormalMatrix(hit.object.matrixWorld)).normalize().y;const material=Array.isArray(hit.object.material)?hit.object.material[hit.face.materialIndex]:hit.object.material;if(normalY<-.72&&material?.side===T.DoubleSide)normalY=-normalY;if(normalY<-.15)continue;return Object.assign(hit.point.clone(),{normalY});}return null;
 }
 refresh();return {refresh,height,pick,dispose(){floors=[];cache.clear();cells.clear();wide.length=0;}};
}
