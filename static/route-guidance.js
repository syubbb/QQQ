import {i as lineWalkable,j as detour} from './chunk-OGGOFZYC.js?v=guide-path-20261210';
export const GUIDE_STYLES = [
 {id:'mint',name:'薄荷雙箭頭',en:'Mint chevrons',color:'#82ffcf'},
 {id:'runway',name:'冰藍跑道線',en:'Ice runway',color:'#71eaff'},
 {id:'rails',name:'琥珀雙軌',en:'Amber rails',color:'#ffd56b'},
 {id:'dots',name:'紫光星點',en:'Violet dots',color:'#d3a1ff'},
 {id:'steps',name:'螢光腳印',en:'Luminous footsteps',color:'#c3ff7d'},
 {id:'triangles',name:'桃紅空心箭',en:'Pink triangles',color:'#ff8ccf'},
 {id:'pulse',name:'青綠光暈箭',en:'Teal halo',color:'#55ffd8'},
 {id:'rings',name:'電藍圓環',en:'Electric rings',color:'#8bc0ff'},
 {id:'diamonds',name:'金色菱形',en:'Golden diamonds',color:'#ffe49a'},
 {id:'spectrum',name:'極光流彩',en:'Aurora spectrum',color:'#9cffe9'}
];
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
export function sampleGuidePath(points,spacing=1.8,max=40) {
 const result=[];let remaining=1.1;
 for(let i=1;i<points.length && result.length<max;i++){
  const a=points[i-1],b=points[i],length=distance(a,b);if(length<1e-6)continue;
  const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
  for(;remaining<=length && result.length<max;remaining+=spacing)result.push({x:a.x+dx*remaining,z:a.z+dz*remaining,dx,dz});
  remaining-=length;
 }
 return result;
}
export function drawGuideGlyph(ctx,style,size=256) {
 ctx.clearRect(0,0,size,size);ctx.save();ctx.scale(size/256,size/256);
 ctx.strokeStyle=ctx.fillStyle=style.color;ctx.lineWidth=11;ctx.lineCap='round';ctx.lineJoin='round';ctx.shadowColor=style.color;ctx.shadowBlur=17;
 const line=(pts,close=false,fill=false)=>{ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(close)ctx.closePath();fill?ctx.fill():ctx.stroke();};
 const arrow=(y=75)=>line([[78,y+35],[128,y],[178,y+35]]);
 const circle=(x,y,r,fill=false)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);fill?ctx.fill():ctx.stroke();};
 switch(style.id){
 case 'mint':arrow(55);arrow(137);break;
 case 'runway':ctx.lineWidth=7;ctx.setLineDash([17,17]);line([[62,220],[62,45]]);line([[194,220],[194,45]]);ctx.setLineDash([]);arrow(70);line([[128,72],[128,197]]);break;
 case 'rails':ctx.lineWidth=6;line([[64,225],[64,40]]);line([[192,225],[192,40]]);arrow(70);arrow(145);break;
 case 'dots':for(let i=0;i<4;i++)circle(128,210-i*39,4+i*1.8,true);arrow(45);break;
 case 'steps':ctx.lineWidth=8;for(const [x,y,r] of [[102,145,-.2],[155,76,.2]]){ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.beginPath();ctx.ellipse(0,0,13,29,0,0,7);ctx.fill();circle(0,-37,10,true);ctx.restore();}break;
 case 'triangles':ctx.lineWidth=7;line([[86,115],[128,48],[170,115]],true);line([[86,210],[128,143],[170,210]],true);break;
 case 'pulse':ctx.shadowBlur=27;circle(128,130,77);ctx.lineWidth=13;arrow(86);line([[128,91],[128,167]]);break;
 case 'rings':ctx.lineWidth=5;circle(128,141,70);circle(128,141,87);arrow(87);line([[128,92],[128,181]]);break;
 case 'diamonds':ctx.lineWidth=7;line([[128,30],[172,89],[128,148],[84,89]],true);line([[105,186],[128,163],[151,186],[128,209]],true,true);break;
 case 'spectrum':{const g=ctx.createLinearGradient(55,0,198,256);g.addColorStop(0,'#ff9cf3');g.addColorStop(.5,'#89eaff');g.addColorStop(1,'#b5ff91');ctx.strokeStyle=g;ctx.lineWidth=16;arrow(48);arrow(121);ctx.lineWidth=5;line([[75,217],[181,217]]);break;}
 }
 ctx.restore();
}
export function createRouteGuidance(world,T,{getStyle=()=> 'mint',enabled=()=>true,onStatus=()=>{}}={}) {
 let scene=world.scene??world.player?.model;while(scene?.parent)scene=scene.parent;
 if(!scene||!world.automaticRoute)return {update(){},dispose(){}};
 const group=new T.Group();group.name='floor-route-guidance';scene.add(group);
 const textures=new Map(),records=[],geometry=new T.PlaneGeometry(.72,1.28,1,4),base=geometry.attributes.position.array.slice();
 let lastPlan=-Infinity,lastPos=null,lastZone=null,lastStyle=null,disposed=false;
 function texture(id){if(!textures.has(id)){const canvas=document.createElement('canvas');canvas.width=canvas.height=256;drawGuideGlyph(canvas.getContext('2d'),GUIDE_STYLES.find(s=>s.id===id)??GUIDE_STYLES[0]);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;textures.set(id,tex);}return textures.get(id);}
 function remove(record){group.remove(record.mesh);record.mesh.geometry.dispose();record.mesh.material.dispose();records.splice(records.indexOf(record),1);}
 function place(point,style,now){
  const mesh=new T.Mesh(geometry.clone(),new T.MeshBasicMaterial({map:texture(style),transparent:true,opacity:0,depthWrite:false,depthTest:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,blending:T.AdditiveBlending}));
  mesh.raycast=()=>{};mesh.renderOrder=2;
  const pos=mesh.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){const x=point.x-point.dz*base[i*3]+point.dx*base[i*3+1],z=point.z+point.dx*base[i*3]+point.dz*base[i*3+1];pos.setXYZ(i,x,world.player.ground(x,z)+.045,z);}
  pos.needsUpdate=true;mesh.geometry.computeBoundingSphere();group.add(mesh);
  const record={...point,mesh,born:now,retired:null,passed:null};records.push(record);return record;
 }
 function update(state={},now=performance.now()){
  if(disposed)return;
  const player=world.player,style=getStyle();
  group.visible=enabled()&&player.active&&!player.seated&&!player.photoMode&&!state.journey;
  if(!group.visible){lastPlan=-Infinity;return;}
  const zone=[state.zone,state.stationExit,state.hallLevel,state.foyerFloor].join(':');
  if(zone!==lastZone||style!==lastStyle){records.slice().forEach(remove);lastPlan=-Infinity;lastZone=zone;lastStyle=style;lastPos=null;}
  if(now-lastPlan>=850 && (!lastPos || distance(player.pos,lastPos)>.65 || now-lastPlan>2500)){
   lastPlan=now;lastPos={x:player.pos.x,z:player.pos.z};
   // The original venue's next waypoint/action remains the source of navigation truth.
   const route=world.automaticRoute(state),path=planGuidePath(player,route),points=sampleGuidePath(path);
   for(const record of records)if(record.retired===null)record.retired=now;
   for(const point of points){const existing=records.find(r=>r.passed===null&&distance(r,point)<.65&&r.dx*point.dx+r.dz*point.dz>.6);if(existing)existing.retired=null;else place(point,style,now);}
   onStatus({available:points.length>0,waiting:!!route?.wait,done:!!route?.done,markers:points.length});
  }
  for(const record of records.slice()){
   if(record.passed===null&&distance(player.pos,record)<.85)record.passed=now;
   const ending=record.passed??record.retired,fade=ending===null?1:Math.max(0,1-(now-ending)/(record.passed!==null?1200:450));
   record.mesh.material.opacity=.88*Math.min(1,(now-record.born)/250)*fade*(.92+.08*Math.sin(now/450));
   if(fade===0)remove(record);
  }
  // Bound retired geometry even during repeated replanning.
  while(records.length>96)remove(records.find(r=>r.retired!==null)??records[0]);
 }
 return {update,dispose(){if(disposed)return;disposed=true;records.slice().forEach(remove);geometry.dispose();textures.forEach(t=>t.dispose());group.removeFromParent();},get markerCount(){return records.length;}};
}
const ui={
 'zh-Hant':['地面導引','螢光標線樣式','顯示地面導引','走過淡化，偏離時重新引導。依目前場館的可行走路線規劃。','關閉'],
 'zh-Hans':['地面引导','荧光标线样式','显示地面引导','走过淡化，偏离时重新引导。按照当前场馆的可行走路线规划。','关闭'],
 ko:['바닥 길 안내','빛나는 안내선','바닥 안내선 표시','지나간 표시는 사라지고, 경로를 벗어나면 다시 안내합니다.','닫기'],
 ja:['床の道案内','光る案内線','床の案内線を表示','通過すると薄くなり、道を外れると再案内します。','閉じる'],
 en:['Floor guidance','Luminous route styles','Show floor guidance','Passed marks fade. Routes adjust when you take a wrong turn.','Close']
};
export function installGuidanceControls({getLanguage=()=> 'zh-Hant',storage=globalThis.localStorage}={}) {
 let selected='mint',show=true,language=null;
 try{const saved=JSON.parse(storage?.getItem('tour-floor-guide')??'null');if(GUIDE_STYLES.some(s=>s.id===saved?.style))selected=saved.style;show=saved?.enabled!==false;}catch{}
 const button=document.createElement('button');button.id='floorGuideButton';button.type='button';document.getElementById('toolsPanel').append(button);
 const dialog=document.createElement('dialog');dialog.id='floorGuideDialog';dialog.className='floor-guide-dialog';dialog.setAttribute('aria-labelledby','floorGuideTitle');document.body.append(dialog);
 function save(){try{storage?.setItem('tour-floor-guide',JSON.stringify({style:selected,enabled:show}));}catch{}}
 function render(){
  const lang=getLanguage(),text=ui[lang]??ui.en;language=lang;button.textContent=text[0];dialog.replaceChildren();
  const head=document.createElement('div');head.className='dialog-head';const title=document.createElement('h2');title.id='floorGuideTitle';title.textContent=text[1];const close=document.createElement('button');close.className='close';close.textContent='×';close.setAttribute('aria-label',text[4]);close.onclick=()=>dialog.close();head.append(title,close);
  const description=document.createElement('p');description.textContent=text[3];
  const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=show;check.onchange=()=>{show=check.checked;save();};label.append(check,document.createTextNode(' '+text[2]));
  const grid=document.createElement('div');grid.className='floor-guide-grid';
  for(const [index,style] of GUIDE_STYLES.entries()){
   const card=document.createElement('button');card.type='button';card.className='floor-guide-card';card.setAttribute('aria-pressed',String(selected===style.id));
   const preview=document.createElement('canvas');preview.width=preview.height=256;preview.setAttribute('aria-hidden','true');drawGuideGlyph(preview.getContext('2d'),style);
   const name=document.createElement('span');name.textContent=String(index+1).padStart(2,'0')+' '+(lang.startsWith('zh')?style.name:style.en);card.append(preview,name);
   card.onclick=()=>{selected=style.id;save();for(const item of grid.children)item.setAttribute('aria-pressed',String(item===card));};grid.append(card);
  }
  dialog.append(head,description,label,grid);
 }
 button.onclick=()=>{render();dialog.showModal();};render();
 return {getStyle:()=>selected,enabled:()=>show,syncLanguage(){if(language!==getLanguage())render();}};
}
