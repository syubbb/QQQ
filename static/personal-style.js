// Actual geometry refinements. Seat coordinates, footprints and collision maps stay unchanged.
export function roundedGeometry(T, geometry, scale) {
  const p=geometry.parameters;
  if(!p || !['BoxGeometry','CylinderGeometry','SphereGeometry'].includes(geometry.type)) return null;
  if(geometry.type==='CylinderGeometry') {
    if(p.radialSegments>=20) return null;
    return new T.CylinderGeometry(p.radiusTop,p.radiusBottom,p.height,20,p.heightSegments,p.openEnded,p.thetaStart,p.thetaLength);
  }
  if(geometry.type==='SphereGeometry') {
    if(p.widthSegments>=20 && p.heightSegments>=14) return null;
    return new T.SphereGeometry(p.radius,Math.max(20,p.widthSegments),Math.max(14,p.heightSegments),p.phiStart,p.phiLength,p.thetaStart,p.thetaLength);
  }
  const factors=[Math.abs(scale.x),Math.abs(scale.y),Math.abs(scale.z)];
  if(factors.some(value=>value<0.00001)) return null;
  const size=[p.width*factors[0],p.height*factors[1],p.depth*factors[2]];
  if(Math.min(...size)<0.06 || Math.max(...size)>80) return null;
  const radius=Math.min(0.08,Math.min(...size)*0.24);
  const result=new T.BoxGeometry(...size,4,4,4);
  const position=result.attributes.position;
  const normal=result.attributes.normal;
  for(let i=0;i<position.count;i++) {
    const point=[position.getX(i),position.getY(i),position.getZ(i)];
    const core=point.map((v,axis)=>Math.max(-size[axis]/2+radius,Math.min(size[axis]/2-radius,v)));
    const delta=point.map((v,axis)=>v-core[axis]);
    const length=Math.hypot(...delta);
    const direction=length?delta.map(v=>v/length):[0,1,0];
    position.setXYZ(i,...core.map((v,axis)=>v+direction[axis]*radius));
    normal.setXYZ(i,...direction);
  }
  // Return to original object-local dimensions, retaining non-uniform mesh scales.
  result.scale(...factors.map(v=>1/v));
  result.computeBoundingBox();result.computeBoundingSphere();
  result.userData.personalRounded=true;
  return result;
}
const worlds=new WeakMap();
export function refinePersonalWorld(world,T,state={}) {
  if(!world?.player?.model || !T?.BoxGeometry) return;
  let root=world.player.model;
  while(root.parent)root=root.parent;
  let saved=worlds.get(world);
  if(saved && saved.root===root && saved.zone===state.zone && saved.avatar===world.player.model) return;
  if(!saved || saved.root!==root) saved={root,geometry:new Map(),materials:new Map(),count:0};
  saved.zone=state.zone;saved.avatar=world.player.model;
  root.traverse(object=>{
    const face=object.userData?.motionParts?.face;
    if(face && !face.userData.personalProportions) {
      const body=object.userData.motionParts.body;
      const stretch=1.8;
      body.scale.y*=stretch;
      face.scale.multiply(new T.Vector3(0.36,0.38/stretch,0.4));
      // Keep the chin/neck joint anchored while lengthening torso and legs.
      face.position.y+=0.718*(1-0.38/stretch);
      face.userData.personalProportions=true;
    }
    if(!object.isMesh || object.isSkinnedMesh || !object.geometry || object.geometry.userData.personalRounded) return;
    const geometry=object.geometry;
    const key=geometry.uuid+':'+[object.scale.x,object.scale.y,object.scale.z].map(v=>v.toFixed(4)).join(',');
    if(!saved.geometry.has(key)) saved.geometry.set(key,roundedGeometry(T,geometry,object.scale));
    const upgraded=saved.geometry.get(key);
    if(upgraded){upgraded.userData.personalRounded=true;object.geometry=upgraded;saved.count++;}
    // Retain each venue's original colors, maps, transparency and material identity.
    const material=old=>{
      if(!old?.isMeshStandardMaterial || old.userData?.personalSurface) return old;
      if(!saved.materials.has(old)){
        const copy=old.clone();
        copy.flatShading=false;
        if(!copy.transparent && copy.metalness<0.2) copy.roughness=Math.max(0.64,copy.roughness);
        copy.userData.personalSurface=true;copy.needsUpdate=true;saved.materials.set(old,copy);
      }
      return saved.materials.get(old);
    };
    object.material=Array.isArray(object.material)?object.material.map(material):material(object.material);
  });
  worlds.set(world,saved);
  world.personalDetailStats={roundedObjects:saved.count};
  const canvas=world.player.canvas;
  if(canvas)canvas.dataset.personalRoundedObjects=String(saved.count);
}
