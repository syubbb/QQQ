// Standalone exterior study. The venue engine, travel paths and live data stay untouched.
import { $ as Scene, Y as Group, X as Camera, cb as Renderer, D as Vec, N as Object3D,
 O as Color, _ as Fog, Ta as HemisphereLight, Xa as Sun, V as Mesh, ha as Instances,
 W as Box, sa as Cylinder, Ga as Sphere, Ba as Ico, Da as Plane, Q as Basic,
 Ja as Standard, pa as CanvasTexture, x as SRGB, a as DoubleSide, f as Repeat,
 U as Geometry, T as FloatAttribute } from './chunk-UTTWRDR2.js';

const $=id=>document.getElementById(id), canvas=$('scene'), scene=new Scene(), camera=new Camera(46,1,.12,950);
const renderer=new Renderer({canvas,antialias:true,alpha:false});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), pi=Math.PI, tau=2*pi, {sin,cos,hypot}=Math;
let seed=201204;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const pick=arr=>arr[Math.floor(rand()*arr.length)];
scene.fog=new Fog(0xd8e8e9,148,465);
const sun=new Sun(0xfff1d6,2.02);
sun.position.set(-80,135,86);
scene.add(new HemisphereLight(0xf5fbff,0xe6d9c5,1.89),sun);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=2;
renderer.shadowMap.autoUpdate=false;
renderer.shadowMap.needsUpdate=true;
sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-140,right:140,top:140,bottom:-140,near:1,far:420});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.set(2048,2048);
sun.shadow.normalBias=.15;sun.shadow.bias=-.00024;

function texture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new CanvasTexture(c);t.colorSpace=SRGB;return t;
}
// Painted sky shared by the dome and the windows.
const sky=texture(2048,1024,(g,w,h)=>{
 const grad=g.createLinearGradient(0,0,0,h);
 for(const [p,c] of [[0,'#4a93cc'],[.29,'#71bcee'],[.425,'#abdafa'],[.51,'#fff9df'],[1,'#c3dac6']])grad.addColorStop(p,c);
 g.fillStyle=grad;g.fillRect(0,0,w,h);
 for(let i=0;i<42;i++){
  const x=rand()*w,y=230+rand()*270,r=12+rand()*40;
  g.fillStyle='rgba(255,255,253,.58)';g.beginPath();
  for(let j=0;j<14;j++){
   const a=(rand()-.5)*4,b=r*(.3+rand()*.45)*(1-Math.abs(a)*.33);
   g.moveTo(x+a*r+b*1.8,y);g.ellipse(x+a*r,y+Math.abs(a)*r*.14,b*1.8,b,0,0,tau);
  }g.fill();
 }
});
sky.wrapS=Repeat;
const dome=new Mesh(new Sphere(630,64,40),new Basic({map:sky,side:1,fog:false,depthWrite:false}));
scene.add(dome);
const cube=new Box(),tube=new Cylinder(.5,.5,1,12),leaf=new Ico(.5,1),orb=new Sphere(.5,16,12);
const matte=new Standard({roughness:.88}), batches=new Map(), dummy=new Object3D();
function instance(geo,mat,x,y,z,w,h,d,col,ry=0,rz=0){
 if(!batches.has(geo))batches.set(geo,new Map());
 const group=batches.get(geo);
 if(!group.has(mat))group.set(mat,[]);
 dummy.position.set(x,y,z);dummy.rotation.set(0,ry,rz,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix();
 group.get(mat).push([dummy.matrix.clone(),new Color(col)]);
}
const box=(x,y,z,w,h,d,col,ry=0,rz=0)=>instance(cube,matte,x,y,z,w,h,d,col,ry,rz);
const pole=(x,y,z,r,h,c,rz=0)=>instance(tube,matte,x,y,z,r*2,h,r*2,c,0,rz);
const puff=(x,y,z,w,h,d,c)=>instance(leaf,matte,x,y,z,w,h,d,c,rand()*tau,rand()*.3);
function flush(){
 for(const [geo,materials] of batches)for(const [mat,items] of materials){
  const mesh=new Instances(geo,mat,items.length);
  items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
  mesh.castShadow=mat===matte;mesh.receiveShadow=true;scene.add(mesh);
 }
 batches.clear();
}
const glass=new Basic();
glass.onBeforeCompile=s=>{
 s.uniforms.skyMap={value:sky};
 s.vertexShader='varying vec3 pane,normalW;\n'+s.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 pane=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
 normalW=normalize(mat3(modelMatrix*instanceMatrix)*normal);`);
 s.fragmentShader='varying vec3 pane,normalW; uniform sampler2D skyMap;\n'+s.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec3 ray=reflect(normalize(pane-cameraPosition),normalW);
 vec2 uvSky=vec2(atan(ray.z,ray.x)/6.283185+.5,asin(clamp(ray.y,-1.,1.))/3.14159+.5);
 vec3 skyLight=texture2D(skyMap,uvSky).rgb;
 float stripe=mod(max(0.,pane.y-7.),4.85);
 float shadow=1.-.26*smoothstep(3.1,4.85,stripe);
 vec3 tint=mix(vec3(.028,.104,.145),vec3(.18,.39,.51),smoothstep(0.,64.,pane.y));
 float horizon=smoothstep(-.04,.13,ray.y);
 vec3 light=mix(tint,skyLight*vec3(.42,.72,.86),.52*horizon);
 diffuseColor.rgb*=light*shadow*(.86+.14*normalW.z);
 `);
};
const silver=0xe4e8e3,white=0xf5f4ed,dark=0x314e59,rail=0x879da5;
const end=36,front=x=>28+9*cos(x*pi/72);
const obstacles=[];
function block(x,z,w,d){obstacles.push([x,z,w/2+.42,d/2+.42])}
// Each bay follows the curved footprint. The frame, spandrel and sunshades
// stand proud of the glass, including the side elevations.
function facade(points,framed=false){
 for(let i=0;i<points.length-1;i++){
  const [u,v]=points[i],[a,b]=points[i+1],yaw=Math.atan2(v-b,a-u),len=hypot(a-u,b-v),x=(u+a)/2,z=(v+b)/2;
  const part=(y,offset,w,h,d,c,m=matte,dx=0)=>instance(cube,m,x+offset*sin(yaw)+dx*cos(yaw),y,z+offset*cos(yaw)-dx*sin(yaw),w,h,d,c,yaw);
  part(34,-.48,len+.06,68,.8,dark);
  part(3.45,.01,len+.025,6.9,.19,0xabbcca,glass);
  part(3.45,.14,.13,6.9,.24,rail,matte,-len/2);
  part(3.6,.12,len,.11,.18,rail);
  part(.32,.18,len,.64,.3,0x54666b);
  const step=4.85;
  for(let j=0;j<12;j++){
   const y=7+j*step;
   const grey=pick([215,226,231,234,238,245,248,255]);
   part(y+2.41,0,len+.025,step,.2,grey*65793,glass);
   part(y+.48,.115,len+.025,.96,.07,framed?0x597482:0x436170);
   part(y+1.02,.22,len+.06,.11,.52,silver);
   part(y+3.73,.13,len,.08,.12,rail);
   part(y+4.78,.18,len+.025,.14,.32,framed?white:rail);
   if(framed)part(y+.52,.51,len+.05,1.04,.82,silver);
  }
  part(36,.23,.12,58.35,.32,silver,matte,-len/2);
  if(i%(framed?2:4)===0){
   part(36.12,framed?.6:.32,framed?.71:.24,58.58,framed?1.12:.63,white,matte,-len/2);
   if(i%4===0)part(3.48,.34,.82,6.96,.88,white,matte,-len/2);
  }
  part(65.78,.13,len+.1,1.16,1.84,white);
  part(67.15,-.38,len+.03,1.76,.44,rail);
  part(68.28,.15,len+.08,.54,1.42,silver);
  part(6.9,.3,len+.1,.52,1.56,silver);
 }
}
const row=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
facade(row(48,t=>{const x=72*t-end;return [x,front(x)]}));
for(const s of [-1,1]){
 facade(row(12,t=>[s*45+18*(t-.5),31]),true);
 facade(row(40,t=>[s*54,1-s*60*(t-.5)]),true);
 box(45*s,34,1,17.95,68,59.9,0x708695);
 for(const x of [36,54])box(s*x,35,31.39,1.22,66.8,2.25,white);
 box(s*36,35,29,1.2,66.8,5,white);
 for(const z of [-28.8,-10,10,30])box(s*54.34,35,z,1.9,67,1.24,silver);
}
facade(row(72,t=>[54-t*108,-29]),true);
box(0,34,-1,72,68,55.8,0x8fa2a9);
for(let i=0;i<48;i++){
 const x=i*1.5-35.25,z=front(x);
 box(x,67.75,(z+26)/2,1.53,.53,z-26+.48,rail);
}
for(const s of [-1,1]){
 box(22*s,69.65,-4,24,3.25,23,0xb2c2c3);
 for(let j=0;j<5;j++)box(22*s,68.55+j*.58,7.65,24,.24,.38,0xe1e8e5);
}
// Entrance arcade, canopy, glazed doors, roof fins and planted ledges.
for(let i=-18;i<=18;i++){
 box(i*.72,5.56,39.48,.12,.24,5.95,silver);
}
box(0,5.32,39.58,26.6,.24,6.02,0xadc8cd);
box(0,5.5,42.63,26.8,.52,.36,silver);
for(const x of [-11,11]){
 pole(x,2.7,41.63,.21,5.4,silver);block(x,41.63,.44,.44);
}
for(const x of [-5,0,5]){
 box(x,2.1,37.34,4.78,4.2,.3,0x254856);
 box(x,4.24,37.58,4.94,.24,.46,silver);
 for(const dx of [-2.3,0,2.3])box(x+dx,2,37.54,.098,4,.15,rail);
 for(const dx of [-.21,.21])pole(x+dx,1.47,37.73,.05,1.2,white);
}
function sign(x,y,z,w,h,word,colors){
 const t=texture(1024,256,(g,W,H)=>{
  g.font='bold 208px Arial,sans-serif';g.textBaseline='middle';
  let px=(W-g.measureText(word).width)/2;
  [...word].forEach((c,i)=>{g.fillStyle=colors[i%colors.length];g.fillText(c,px,124);px+=g.measureText(c).width});
 });
 const m=new Mesh(new Plane(w,h),new Basic({map:t,transparent:true,depthWrite:false}));m.position.set(x,y,z);scene.add(m);
}
sign(0,7.65,38.32,15.5,3.85,'Google',['#4285f4','#ea4335','#fbbc05','#4285f4','#34a853','#ea4335']);
box(-15,1.1,45,5,2.2,.78,0x446269);block(-15,45,5,.78);
sign(-15,1.13,45.4,5,1.25,'TPKE',['#ffffff']);
// Landscaped perimeter and park. The garden and skyline are simplified
// from the campus master plan. Coordinates are illustrative, in metres.
const grass=0xb4d287,stone=0xe4decf;
box(0,-.36,0,1000,.5,1000,grass);
box(0,-.12,5,137,.24,92,stone);
box(0,-.135,53,138,.25,8,0xded9c8);
for(let i=-23;i<=23;i++)box(i*3,.008,42,.038,.015,19,0xb9b7ab);
for(let i=0;i<8;i++)box(0,.008,34+i*2.4,136,.015,.03,0xbebcb5);
function street(x,z,len,axis){
 const part=(u,v,y,w,d,c)=>box(x+(axis?v:u),y,z+(axis?u:v),axis?d:w,.08,axis?w:d,c);
 part(0,0,-.072,len,14,0x78868a);
 for(const s of [-1,1]){
  part(0,s*6.66,-.024,len,.16,0xf6eddf);
  part(0,s*7.24,.005,len,.4,0xc3c1b8);
  part(0,s*.13,-.026,len,.086,0xffd880);
  for(let i=-len/2;i<len/2;i+=7)part(i,s*3.4,-.022,3,.14,0xf7f6ec);
 }
 for(const at of [-42,45])for(let j=-7;j<=7;j++)part(at,j*.86,-.016,4,.44,white);
}
street(-76,0,460,true);street(76,0,460,true);street(0,-48,137,false);
const pondX=z=>-20+9*sin((z-72)*.085),pondWidth=z=>14*Math.sqrt(Math.max(0,1-((z-94)/34)**2))*(.8+.18*cos(z*.16));
function ribbon(start,end,fn,y,color){
 const pos=[],index=[];
 for(let i=0;i<=130;i++){
  const z=start+(end-start)*i/130,[x,r]=fn(z);
  pos.push(x-r,y,z,x+r,y,z);
  const k=i*2;if(i)index.push(k-2,k,k-1,k,k+1,k-1);
 }
 const geom=new Geometry();
 geom.setAttribute('position',new FloatAttribute(pos,3));geom.setIndex(index);geom.computeVertexNormals();
 const m=new Mesh(geom,new Standard({color,side:DoubleSide,roughness:.76}));m.receiveShadow=true;scene.add(m);
}
ribbon(60,128,z=>[pondX(z),pondWidth(z)+.64],-.078,0xd7d9ad);
ribbon(60,128,z=>[pondX(z),pondWidth(z)],-.046,0x6bbec3);
ribbon(57,149,z=>[8+9*sin((z-68)*.064),3],-.04,0xf2dfbd);
ribbon(57,146,z=>[-46+6*sin((z-68)*.07),2.3],-.045,0xeadcc1);
box(0,-.104,99,135,.14,4.2,0xeddfc8);
box(pondX(99),-.038,99,31,.17,4.42,0xbb895c);
for(let j=-29;j<=29;j++)box(pondX(99)+j*.51,.058,99,.045,.025,4.39,0x91684a);
for(let i=0;i<100;i++){
 const z=62+rand()*64;
 if(Math.abs(z-99)>2.5)box(pondX(z)+(rand()-.5)*pondWidth(z)*1.7,-.023,z,.22+rand()*1.29,.012,.036,0xaddee0);
}
function tree(x,z,h){
 const palette=pick([[0x427953,0x649e5a,0x84b957],[0x478275,0x6da876,0x8cc274],[0x7c9a43,0x9fbd5a,0xc4d66f],[0x548457,0x70a556,0x98be5a]]);
 pole(x,h*.26,z,h*.023,h*.54,0x775849);
 for(let i of [-1,1])pole(x+i*h*.085,h*.46,z,h*.015,h*.32,0x806051,i*-.61);
 for(let i=0;i<11;i++){
  const a=i*2.4,r=(i<8?.21:.08)*h,w=(.31+rand()*.25)*h;
  puff(x+r*cos(a),h*(.57+i*.032+rand()*.065),z+r*sin(a),w,w*.86,w,palette[i<4?0:i<8?1:2]);
 }
 block(x,z,h*.054,h*.054);
}
function lamp(x,z){
 pole(x,2.72,z,.085,5.44,0x3f5659);pole(x,.32,z,.18,.64,dark);
 pole(x,5.38,z,.38,.25,0xfff7ca);pole(x,5.56,z,.48,.13,dark);block(x,z,.32,.32);
}
function bench(x,z){
 for(let i=-2;i<=2;i++)box(x,.48,z+i*.14,2.85,.1,.126,0xbe855b);
 for(const u of [-1,1])box(x+u,.23,z,.12,.46,.64,dark);
 for(let j=0;j<2;j++)box(x,.76+j*.2,z-.31,2.85,.18,.1,0xa16d42);
 block(x,z,2.85,.76);
}
function planter(x,z,w,d){
 box(x,.27,z,w,.54,d,0xc7c5b7);block(x,z,w,d);
 for(let i=0;i<w*2;i++)puff(x-w*.46+rand()*w*.92,.72,z+(rand()-.5)*d*.6,1.4,.65+rand()*.6,1.25,pick([0x629557,0x85b85c,0xa1b94f]));
}
for(const s of [-1,1]){
 for(let i=0;i<6;i++){
  const z=-32+i*14;
  tree(65*s,z,6+rand()*3);lamp(67*s,z+6);
  tree(86*s,z,8+rand()*4);
 }
 for(const x of [22,38,53]){
  planter(x*s,42,10,3);tree(x*s,42,7+rand()*2);bench(x*s,44.32);lamp((x+6)*s,45);
 }
 for(let j=0;j<9;j++){
  const z=60+8*j;
  tree((55+rand()*9)*s,z,6+rand()*5);
  tree((82+rand()*5)*s,z,8+rand()*4);
 }
 for(let i=0;i<7;i++){
  tree(s*(10+i*8),-37,6+rand()*3);tree(s*(10+i*8),-61,7+rand()*5);
 }
}
for(let j=0;j<10;j++){
 const z=65+7*j;
 tree(21+5*sin(z*.11),z,6+rand()*3);
 tree(-39+3*cos(z*.15),z,5+rand()*3);
 if(j%2===0){lamp(12+9*sin((z-68)*.064),z);bench(26,z)}
}
for(let i=0;i<88;i++){
 const a=i*tau/88;
 tree(180*cos(a)+rand()*12,184*sin(a)+rand()*15,8+rand()*9);
}
// Two open sawtooth-roof remnants facing the park.
for(const z of [76,111]){
 box(39,-.035,z,16,.11,22,0xe7ddcc);
 for(let i=0;i<=4;i++){
  for(const x of [32,46])pole(x,2.67,z-10+i*5,.24,5.35,white);
  box(39,5.12,z-10+i*5,14.5,.52,.52,silver);
 }
 for(const x of [32,46])block(x,z,1,21);
 for(let i=0;i<4;i++){
  box(39,6.17,z-7.5+i*5,5.57,.39,14.9,white,-pi/2,.43);
  box(39,6.18,z-5+i*5,14.8,2.26,.17,0xb5d9d6);
 }
}
// Simplified neighboring offices and residential towers surround the park.
const cityMat=new Basic();
const neighbors=[];
function tower(x,z,w,d,h,c,style){
 // Store ranges so the orbit can cut away a whole foreground tower in one piece.
 const first=batches.get(cube).get(cityMat)?.length||0;
 const body=(x,y,z,w,h,d,c)=>instance(cube,cityMat,x,y,z,w,h,d,c);
 body(x,h/2,z,w,h,d,c);body(x,h+1,z,w*.52,2,d*.6,0xc5d0d2);
 for(let y=1;y<h-2;y+=style?4.4:3.6){
  body(x,y,z,w+.14,style?1.1:1.8,d+.14,style?0xe3e8de:0xf1e9de);
 }
 for(const s of [-1,1]){
  for(let i=0;i<=w;i+=style?5:8)body(x-w/2+i,h/2,z+s*d/2,style?.31:1.8,h,.62,0xd7dfdc);
  for(let i=0;i<d;i+=style?6:9)body(x+s*w/2,h/2,z-d/2+i,.6,h,style?.26:2,0xd5e0df);
 }
 neighbors.push({x,z,w,d,h,first,last:batches.get(cube).get(cityMat).length});
}
tower(-115,-42,47,58,52,0x7596a9,true);tower(-131,42,53,50,65,0x7dabb8,true);
tower(-30,-113,65,52,54,0x91a6b9,true);
tower(47,-118,60,49,75,0x82aaba,true);tower(112,-59,51,40,79,0x6797a9,true);
tower(133,135,60,57,60,0x73a0b2,true);
for(let i=0;i<40;i++){
 const a=i*tau/40,r=220+rand()*98;
 tower(r*cos(a),r*sin(a),22+rand()*22,24+rand()*17,23+rand()*67,pick([0x8faaba,0xb9bcb4,0xa3b8bb,0x95a7ba]),i%4===0);
}
// Border planting and small seasonal accents along the bank.
const shrub=new Ico(.5,0);
function clump(x,z,scale){
 for(let j=0;j<6;j++){
  const a=rand()*tau,u=x+cos(a)*scale*rand(),v=z+sin(a)*scale*.5;
  const h=scale*(.19+rand()*.24);
  instance(shrub,matte,u,h*.34,v,h*2.1,h,h*1.6,pick([0x78a85b,0xa0bd59,0x548f65,0x91be74]),a);
  if(j%3===0)instance(shrub,matte,u,h*.82,v,.23,.22,.24,pick([0xffdf84,0xffb8aa,0xf9f3de]));
 }
}
for(let s of [-1,1]){
 for(let j=0;j<34;j++){
  const z=61+j*1.97;
  if(Math.abs(z-99)<4)continue;
  const x=pondX(z)+s*(pondWidth(z)+.55);
  if(j%5!==1)clump(x,z,.96+rand()*.72);
  if(j%3===1)puff(x-.6*s,.1,z,1.15,.57,.97,0x98a497);
 }
 for(let i=0;i<10;i++){
  const z=60+i*8;
  clump((54+rand()*5)*s,z,2.15);clump((84+rand()*4)*s,z,2.25);
 }
 for(let x=14;x<60;x+=3)clump(s*x,54,1.25);
 for(const z of [-29,-10,9,28])bench(s*60,z);
 for(const x of [22,38,53])for(const dx of [-3,3])clump(x*s+dx,43.44,1.11);
}
for(let j=0;j<12;j++){
 const x=7+j*4.25;
 tree(x,141+rand()*4,5+rand()*5);
 clump(x,135,2);
}
// Continue the pedestrian paths beyond the walkable model.
box(0,-.107,146,139,.145,8,0xdfd9c6);
box(0,-.12,162,139,.11,13,0x838f91);
for(const x of [-91,91]){
 box(x,-.12,27,15,.17,302,0xd7d5c7);
 for(let z=30;z<142;z+=11){tree(x,z,8+rand()*4);lamp(x+3,z+4)}
}
for(const x of [-48,48])for(const z of [62,84,114,131])clump(x,z,2.15);
for(let i=0;i<12;i++){
 const x=-6+rand()*16,z=68+rand()*24;
 if(x<pondX(z)+pondWidth(z)+2||x>8+9*sin((z-68)*.064)-4)continue;
 clump(x,z,1.55);
}

flush();
const skyline=scene.children.find(m=>m.material===cityMat);
const towerMatrices=skyline.instanceMatrix.array.slice();
function clearSightline(){
 const {x,y,z}=camera.position,ax=x-tx,az=z-tz,dist=ax*ax+az*az;
 for(const t of neighbors){
  const f=clamp(((t.x-tx)*ax+(t.z-tz)*az)/Math.max(dist,.001),0,1);
  const hidden=!walking&&ty+f*(y-ty)<t.h+7&&hypot(t.x-tx-f*ax,t.z-tz-f*az)<hypot(t.w,t.d)*.5+14;
  if(hidden===!!t.hidden)continue;
  t.hidden=hidden;
  for(let i=t.first;i<t.last;i++)skyline.instanceMatrix.array[i*16+13]=hidden?-600:towerMatrices[i*16+13];
  skyline.instanceMatrix.needsUpdate=true;
 }
}
// Outdoor controls. An orbit camera and a separate, collision-limited walking
// camera keep the office sealed from all directions, including the curved bay.
const actor=new Group();scene.add(actor);
function part(x,y,z,w,h,d,color){
 const m=new Mesh(orb,new Standard({color}));m.position.set(x,y,z);m.scale.set(w,h,d);actor.add(m);return m;
}
part(0,1.43,0,.91,.88,.9,0xffdbb8);part(0,1.6,-.06,1,.77,.98,0x493125);
part(0,.8,0,.63,.79,.54,0xfaf0d5);part(0,.8,-.23,.48,.53,.27,0x38877e);
const legs=[],arms=[];
for(const s of [-1,1]){
 part(s*.164,1.37,.42,.057,.086,.052,0x422e27);
 part(s*.24,1.31,.36,.091,.049,.054,0xef9c78);
 legs.push(part(s*.144,.28,0,.234,.55,.28,0x547089));
 arms.push(part(s*.32,.78,0,.2,.52,.22,0xe9c59b));
}
const shadow=new Mesh(new Plane(1.65,1.65),new Basic({transparent:true,depthWrite:false,map:texture(128,128,g=>{
 const t=g.createRadialGradient(64,64,0,64,64,64);t.addColorStop(0,'#213a3b91');t.addColorStop(1,'#213a3b00');g.fillStyle=t;g.fillRect(0,0,128,128);
})}));
shadow.rotation.x=-pi/2;shadow.position.y=.09;actor.add(shadow);
const outside=(x,z)=>Math.abs(x)>56||z< -30||z>Math.max(32.95,Math.abs(x)<=36?front(x)+1.24:0);
function canWalk(x,z){
 if(Math.abs(x)>68||z< -39||z>129||!outside(x,z))return false;
 if(z>59.5&&z<128.5&&Math.abs(z-99)>1.7&&Math.abs(x-pondX(z))<pondWidth(z)+1)return false;
 return !obstacles.some(([u,v,w,d])=>Math.abs(x-u)<w&&Math.abs(z-v)<d);
}
const presets=[
 // horizontal rotation, elevation, distance, target X/Y/Z
 [-.31,-.04,160,0,29,9],[-.165,-.257,52,0,18,34],[.924,-.057,152,17,31,11],[-.26,.76,246,0,16,39]
];
const views=[...document.querySelectorAll('[data-view]')],stick=$('stick'),keys=new Set(),touches=new Map();
let walking=false,view=0,phase=0,joy=[0,0],stickId=null,hideTimer,pinch,goal=null;
let yaw,pitch,radius,tx,ty,tz,targetYaw,targetPitch,targetRadius,dirty=true;
function tip(msg){
 $('tip').textContent=msg;$('tip').style.opacity='1';clearTimeout(hideTimer);
 hideTimer=setTimeout(()=>$('tip').style.opacity='0',4100);
}
function clearMotion(){
 keys.clear();touches.clear();joy=[0,0];pinch=null;stickId=null;goal=null;stick.firstElementChild.style.transform='';
}
function setView(n){
 clearMotion();walking=n===-1;actor.visible=walking;
 document.body.classList.toggle('walking',walking);
 stick.hidden=!walking;$('walk').lastElementChild.textContent=walking?'全景':'漫步';
 views.forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
 if(walking){
  actor.position.set(0,0,54);actor.rotation.y=pi;
  [yaw,pitch,radius]=[0,.11,6.5];
  tip(matchMedia('(pointer:coarse)').matches?'左側搖桿移動・拖曳環視':'方向鍵或點地面移動・拖曳環視');
 }else{
  view=n;[yaw,pitch,radius,tx,ty,tz]=presets[n];
  tip(['拖曳環視・縮放看細節','入口廣場・戶外限定','街角立面','北公園與園區概覽'][n]);
 }
 targetYaw=yaw;targetPitch=pitch;targetRadius=radius;dirty=true;
}
views.forEach((b,i)=>b.onclick=()=>setView(i));
$('walk').onclick=()=>setView(walking?view:-1);
$('reset').onclick=()=>setView(walking?-1:view);
function zoom(f){
 targetRadius=clamp(targetRadius*f,walking?2.6:view===1?12:68,walking?13:view===1?120:270);
}
$('plus').onclick=()=>zoom(.83);$('minus').onclick=()=>zoom(1/.83);
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-170,170)*.0014))};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:0});
 if(touches.size>1)for(const t of touches.values())t.moved=10;
};
canvas.onpointermove=e=>{
 const p=touches.get(e.pointerId);if(!p)return;
 const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;p.moved+=hypot(dx,dy);
 if(touches.size===2){
  const [a,b]=touches.values(),d=hypot(a.x-b.x,a.y-b.y);
  if(pinch&&d>1)zoom(pinch/d);pinch=d;
 }else{
  targetYaw-=dx*.005;targetPitch=clamp(targetPitch+dy*.004,walking?-.85:-.65,1.33);
 }
};
function release(e){
 const p=touches.get(e.pointerId);touches.delete(e.pointerId);pinch=null;
 if(walking&&e.type==='pointerup'&&p&&p.moved<5&&e.button===0){
  const v=new Vec(2*p.x/innerWidth-1,1-2*p.y/innerHeight,.5).unproject(camera).sub(camera.position).normalize();
  if(v.y<-.02){
   const dest=camera.position.clone().addScaledVector(v,-camera.position.y/v.y);
   goal=canWalk(dest.x,dest.z)?dest:null;
  }else goal=null;
 }
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release;
function joystick(e){
 if(stickId!==e.pointerId)return;
 const r=stick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dz=e.clientY-r.top-r.height/2,scale=Math.max(33,hypot(dx,dz));
 joy=[dx/scale,dz/scale];stick.firstElementChild.style.transform='translate('+joy[0]*33+'px,'+joy[1]*33+'px)';
}
stick.onpointerdown=e=>{goal=null;stickId=e.pointerId;stick.setPointerCapture(stickId);joystick(e)};
stick.onpointermove=joystick;
stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
 if(e.pointerId===stickId){joy=[0,0];stickId=null;stick.firstElementChild.style.transform=''}
};
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'&&walking)setView(view);
 if(!walking||!/^Arrow|^Key[WASD]$/.test(e.code))return;
 e.preventDefault();keys.add(e.code);goal=null;
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',clearMotion);
document.addEventListener('visibilitychange',clearMotion);
function move(dt){
 const p=actor.position,down=(a,b)=>Number(keys.has(a)||keys.has(b));
 const u=joy[0]+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),v=joy[1]+down('KeyS','ArrowDown')-down('KeyW','ArrowUp');
 let dx=u*cos(yaw)+v*sin(yaw),dz=v*cos(yaw)-u*sin(yaw);
 if(goal){dx=goal.x-p.x;dz=goal.z-p.z;if(hypot(dx,dz)<.15){goal=null;dx=dz=0}}
 const norm=hypot(dx,dz),step=Math.min(5.7*dt,goal?norm:5.7*dt*Math.min(1,norm));
 let moved=false;
 if(norm>.06){
  dx*=step/norm;dz*=step/norm;
  if(canWalk(p.x+dx,p.z+dz)){p.x+=dx;p.z+=dz;moved=true}
  else if(goal)goal=null;
  else if(dx&&canWalk(p.x+dx,p.z)){p.x+=dx;moved=true}
  else if(dz&&canWalk(p.x,p.z+dz)){p.z+=dz;moved=true}
  actor.rotation.y=Math.atan2(dx,dz);dirty=true;
 }
 if(moved||phase){
  phase=moved?phase+dt*13:0;
  legs.forEach((leg,i)=>{const k=sin(phase+i*pi);leg.position.z=k*.135;leg.rotation.x=-k*.54;arms[i].rotation.x=k*.62});
  dirty=true;
 }
 tx=p.x;ty=1.44;tz=p.z;
}
function resize(){
 const a=innerWidth/innerHeight;
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,Math.sqrt(3000000/(innerWidth*innerHeight))));
 renderer.setSize(innerWidth,innerHeight,false);camera.aspect=a;dirty=true;
}
window.addEventListener('resize',resize);
let previous=performance.now();
function frame(now){
 const dt=clamp((now-previous)*.001,.001,.05);previous=now;
 requestAnimationFrame(frame);
 if(document.hidden)return;
 const blend=1-Math.exp(-17*dt);
 if(Math.abs(yaw-targetYaw)+Math.abs(pitch-targetPitch)+Math.abs(radius-targetRadius)>.00004){
  yaw+=(targetYaw-yaw)*blend;pitch+=(targetPitch-pitch)*blend;radius+=(targetRadius-radius)*blend;dirty=true;
 }
 if(walking)move(dt);
 if(!dirty)return;
 dirty=false;
 const sy=sin(yaw),cy=cos(yaw),cp=cos(pitch),sp=sin(pitch);
 let r=radius;
 if(!walking&&view===1){
  // Blend out of the close-up around the corners instead of clipping into the rear wall.
  const t=clamp((.93-cy)/.82,0,1),side=t*t*(3-2*t);
  tz=34*(1-side);r=Math.max(radius,12+side*77);
 }
 // Follow the camera ray from its target, stopping on the near side of the building.
 if(walking){
  for(let t=.2;t<=r;t+=.16){
   const x=tx+t*cp*sy,z=tz+t*cp*cy;
   if(Math.abs(x)<55.35&&z> -29.65&&z<Math.max(32.1,Math.abs(x)<=36?front(x)+.6:0)){
    r=t-.12;break;
   }
  }
  actor.visible=r>1.16;
 }
 const place=()=>camera.position.set(tx+r*cp*sy,Math.max(walking?1.12:view===1?3:16,ty+r*sp),tz+r*cp*cy);
 place();
 if(!walking){
  while(camera.position.y<74&&!outside(camera.position.x,camera.position.z)){r+=.75;place()}
 }
 camera.fov=walking?61:clamp(360/pi*Math.atan(.501/camera.aspect),47,110);
 camera.updateProjectionMatrix();camera.lookAt(tx,ty,tz);
 if(walking&&pitch<0)camera.rotateX(-pitch-Math.atan2(ty-camera.position.y,r*cp));
 clearSightline();dome.position.copy(camera.position);
 renderer.render(scene,camera);
}
canvas.addEventListener('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;dirty=true});
setView(0);resize();requestAnimationFrame(frame);
