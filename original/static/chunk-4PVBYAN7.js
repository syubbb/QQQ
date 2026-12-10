var d="./static/daylight-sky-347e7a257cedabc8.webp",l;function h(){return l??=new Promise((e,a)=>{let t=new Image;t.decoding="async",t.onload=()=>e(t),t.onerror=()=>a(Error("Sky image unavailable")),t.src=d}).catch(e=>{throw l=null,e})}function v(e,a,t){let s=!1,c=new e.BoxGeometry,r=new e.ShaderMaterial({uniforms:{photo:{value:null}},side:e.BackSide,depthTest:!1,depthWrite:!1,toneMapped:!1,vertexShader:`
varying vec3 skyDirection;
void main(){
skyDirection=position;
vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0);
gl_Position=clip.xyww;
}`,fragmentShader:`
uniform sampler2D photo;
varying vec3 skyDirection;
void main(){
vec3 direction=normalize(skyDirection);
float height=max(direction.y,0.0);
vec3 daylight=vec3(0.0);
if(height<0.75){
float u=fract(atan(direction.x,direction.z)/6.2831853+0.55);
float v=clamp(0.14+height*1.18,0.14,0.99);
daylight=texture2D(photo,vec2(u,v)).rgb;
float seam=min(u,1.0-u);
if(seam<0.024){
vec3 edge=(texture2D(photo,vec2(0.0,v)).rgb+texture2D(photo,vec2(1.0,v)).rgb)*0.5;
daylight=mix(edge,daylight,smoothstep(0.0,0.024,seam));
}
}
if(height>0.42){
vec2 uv=vec2(0.65,0.48)+vec2(direction.x,-direction.z)*vec2(0.36,1.08)/(1.0+height);
vec3 overhead=texture2D(photo,uv).rgb;
daylight=height>=0.75?overhead:mix(daylight,overhead,smoothstep(0.42,0.75,height));
}
daylight=mix(vec3(0.533,0.738,0.88),daylight,smoothstep(-0.12,0.05,direction.y));
gl_FragColor=vec4(daylight,1.0);
#include <colorspace_fragment>
}`}),i=new e.Mesh(c,r);i.name="venue-daylight-sky",i.frustumCulled=!1,i.renderOrder=-1e3;let o=new e.Texture;return h().then(n=>{s||(o.image=n,o.colorSpace=e.SRGBColorSpace,o.needsUpdate=!0,r.uniforms.photo.value=o,a.add(i),t())}).catch(()=>{}),{setVisible(n){i.visible=n},dispose(){s=!0,i.removeFromParent(),o.dispose(),r.dispose(),c.dispose()}}}export{h as a,v as b};
