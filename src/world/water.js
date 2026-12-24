// Rio: agua estilizada con espuma en la orilla y reflejo real de la ciudad
import * as THREE from 'three';
import { U, renderer, scene, camera, P } from '../core/engine.js';
import { BOUNDS as BB } from './layout.js';
import { GRID } from './ground.js';
import { dataTex } from './terrain.js';
let rt, mesh; const rc = new THREE.PerspectiveCamera(), TM = new THREE.Matrix4(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), .05)];
export const WY = 0;
export function buildWater() {
  const g = new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2); rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 0 });
  const m = new THREE.ShaderMaterial({ fog: false, uniforms: { ...U, tR: { value: rt.texture }, uTM: { value: TM }, uRefl: { value: 0 }, tD: { value: dataTex }, uFog: { value: scene.fog.color }, uFF: { value: new THREE.Vector2(90, 330) }, uB: { value: new THREE.Vector4(BB.x0, BB.z0, GRID.nx, GRID.nz) } },
    vertexShader: 'uniform mat4 uTM; varying vec3 vW; varying vec4 vR; varying float vZ; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vR=uTM*w; vec4 v=viewMatrix*w; vZ=-v.z; gl_Position=projectionMatrix*v; }',
    fragmentShader: `uniform sampler2D tR,tD; uniform float uTime,uNight,uRefl; uniform vec3 uSkyT,uSkyH,uSunC,uSunD,uFog; uniform vec2 uFF; uniform vec4 uB; varying vec3 vW; varying vec4 vR; varying float vZ;
 float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
 float H(vec2 w){ vec2 g=(w-uB.xy)/2.; if(g.x<0.||g.y<0.||g.x>uB.z-2.||g.y>uB.w-2.) return -5.5; ivec2 i=ivec2(floor(g)); vec2 f=fract(g); return mix(mix(texelFetch(tD,i,0).r,texelFetch(tD,i+ivec2(1,0),0).r,f.x),mix(texelFetch(tD,i+ivec2(0,1),0).r,texelFetch(tD,i+1,0).r,f.x),f.y); }
 void main(){ vec2 p=vW.xz; float t=uTime; float n1=ns(p*.16+vec2(t*.16,t*.05)), n2=ns(p*.42-vec2(t*.12,-t*.2)), n3=ns(p*1.3+vec2(t*.4,t*.3)); vec2 d=vec2(n1+n2*.6-.8, n2+n3*.4-.7);
  float depth=-H(p+d*.5); vec3 deep=mix(vec3(.05,.33,.42),vec3(.035,.09,.24),uNight), sh=mix(vec3(.23,.68,.64),vec3(.12,.34,.50),uNight); vec3 c=mix(sh,deep,smoothstep(.2,3.8,depth));
  vec3 V=normalize(cameraPosition-vW); float fr=pow(1.-max(V.y,0.),3.); vec3 sk=mix(uSkyH,uSkyT,.45); c=mix(c,sk,.18+.5*fr);
  if(uRefl>.5){ vec4 r=vR; r.xy+=vec2(d.x*.9,d.y*3.2)*r.w*.022; vec3 R=vec3(0.); for(int i=0;i<4;i++){ vec4 q=r; q.y+=(float(i)-1.5)*.011*r.w*(1.+n2); R+=texture2DProj(tR,q).rgb; } R*=.25; c=mix(c,R,mix(.42,.62,uNight)*(.72+.5*fr)); }
  float gl=smoothstep(.87,.91,ns(p*vec2(.7,2.3)+vec2(t*.5,t*.9)))*smoothstep(.62,.9,n1+.15); c+=gl*mix(uSunC,vec3(1.,.72,.42),.35)*.55;
  float a=fract(depth*1.15-t*.16+n2*.35); float foam=smoothstep(1.7,.1,depth)*smoothstep(.62,.72,a)*step(n3,.78)+smoothstep(.34,.18,depth+n2*.12); foam=clamp(foam,0.,1.); c=mix(c,mix(vec3(1.),vec3(.72,.68,1.),uNight*.6),foam*.8);
  float f=smoothstep(uFF.x,uFF.y,vZ); c=mix(c,uFog,f); gl_FragColor=vec4(c,1.); }` });
  mesh = new THREE.Mesh(g, m); mesh.position.y = WY; scene.add(mesh); return mesh;
}
const q = new THREE.Vector4(), v = new THREE.Vector3(), up = new THREE.Vector3(), tgt = new THREE.Vector3(); let sized = 0;
export function renderReflection() {
  const m = mesh.material, k = P().refl; m.uniforms.uFF.value.set(scene.fog.near, scene.fog.far); if (!k) { m.uniforms.uRefl.value = 0; return; } renderer.getDrawingBufferSize(q); const w = Math.floor(q.x * k * .75), h = Math.floor(q.y * k * .75); if (sized !== w * 1e5 + h) { rt.setSize(w, h); sized = w * 1e5 + h; }
  // camara espejo respecto a y = 0
  rc.copy(camera, false); camera.getWorldDirection(tgt); v.copy(camera.position); rc.position.set(v.x, -v.y, v.z); up.set(0, 1, 0).applyQuaternion(camera.quaternion); rc.up.set(up.x, -up.y, up.z).negate(); rc.up.set(-up.x, up.y, -up.z); rc.lookAt(v.x + tgt.x, -v.y - tgt.y, v.z + tgt.z); rc.projectionMatrix.copy(camera.projectionMatrix); rc.projectionMatrixInverse.copy(camera.projectionMatrixInverse); rc.updateMatrixWorld(); rc.layers.set(1);
  TM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
  const old = renderer.getRenderTarget(), sa = renderer.shadowMap.autoUpdate; mesh.visible = false; renderer.shadowMap.autoUpdate = false; renderer.clippingPlanes = clip; const hole = U.uHole.value; U.uHole.value = 0; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, rc); renderer.setRenderTarget(old); renderer.clippingPlanes = []; renderer.shadowMap.autoUpdate = sa; U.uHole.value = hole; mesh.visible = true; m.uniforms.uRefl.value = 1;
}
