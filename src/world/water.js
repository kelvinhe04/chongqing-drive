// Rio: degradado por profundidad con lineas de onda blancas (tecnica de folio-2025 de Bruno Simon, MIT) y reflejo suave de la ciudad
import * as THREE from 'three';
import { U, renderer, scene, camera, P } from '../core/engine.js';
import { BOUNDS as BB } from './layout.js';
import { GRID } from './ground.js';
import { dataTex } from './terrain.js';
let rt, mesh; const rc = new THREE.PerspectiveCamera(), TM = new THREE.Matrix4(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), .05)];
export const WY = 0;
export function buildWater() {
  const g = new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2); rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 0 });
  const m = new THREE.ShaderMaterial({ fog: false, uniforms: { ...U, tR: { value: rt.texture }, uTM: { value: TM }, uRefl: { value: 0 }, tD: { value: dataTex }, uB: { value: new THREE.Vector4(BB.x0, BB.z0, GRID.nx, GRID.nz) } },
    vertexShader: 'uniform mat4 uTM; varying vec3 vW; varying vec4 vR; varying float vZ; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vR=uTM*w; vec4 v=viewMatrix*w; vZ=-v.z; gl_Position=projectionMatrix*v; }',
    fragmentShader: `uniform sampler2D tR,tD,tNoise; uniform float uTime,uNight,uRefl; uniform vec3 uSkyT,uSkyH,uSunC,uShC,uFogA,uFogB; uniform vec2 uFogR,uRes,uWind; uniform vec4 uB; varying vec3 vW; varying vec4 vR; varying float vZ;
 float H(vec2 w){ vec2 g=(w-uB.xy)/2.; if(g.x<0.||g.y<0.||g.x>uB.z-2.||g.y>uB.w-2.) return -5.5; ivec2 i=ivec2(floor(g)); vec2 f=fract(g); return mix(mix(texelFetch(tD,i,0).r,texelFetch(tD,i+ivec2(1,0),0).r,f.x),mix(texelFetch(tD,i+ivec2(0,1),0).r,texelFetch(tD,i+1,0).r,f.x),f.y); }
 void main(){ vec2 p=vW.xz; float t=uTime; vec4 na=texture2D(tNoise,p*.011+t*.004*uWind), nb=texture2D(tNoise,p*.034-t*.006*uWind); float depth=max(-H(p+(nb.rg-.5)*1.6),0.); float pr=clamp(depth/5.2,0.,1.);
  vec3 a=vec3(.105,.539,.485), d2=vec3(.0065,.038,.115), md=vec3(.022,.20,.32); vec3 c=mix(a,md,smoothstep(.03,.42,pr)); c=mix(c,d2,smoothstep(.35,1.,pr)); c*=uSunC; c=mix(c,c*uShC*3.2+uShC*.05,uNight*.35);
  vec3 V=normalize(cameraPosition-vW); float fr=pow(1.-max(V.y,0.),3.);
  if(uRefl>.5){ vec4 r=vR; r.xy+=(nb.ba-.5)*vec2(.05,.16)*r.w; vec3 R=vec3(0.); for(int i=0;i<4;i++){ vec4 q=r; q.y+=(float(i)-1.5)*.012*r.w; R+=min(texture2DProj(tR,q).rgb,vec3(2.2)); } R*=.25; c=mix(c,R,(.20+.55*fr)*mix(.8,1.35,uNight)*smoothstep(0.,.25,pr)); } else c=mix(c,mix(uSkyH,uSkyT,.4),.12+.4*fr);
  // ondas que viajan desde la orilla y se rompen con el ruido
  float bs=(pr+t*.021)*9.; float ix=floor(bs); float n=texture2D(tNoise,(p+ix/.345)*.029).r; float rp=fract(bs)-(1.-mix(-.3,1.,clamp(1.-pr*1.25,0.,1.)))+n-.72; float line=smoothstep(.0,.02+fwidth(rp),rp); float sh=smoothstep(.20,.12,depth+(nb.a-.5)*.10);
  // rayas de corriente en lo hondo
  float cu=texture2D(tNoise,vec2(p.x*.010+p.y*.004-t*.006,p.y*.055-p.x*.014)).b; float st=smoothstep(.79,.80+fwidth(cu)*1.5,cu)*smoothstep(.4,.7,pr)*smoothstep(.45,.6,na.g);
  float w=max(max(line*smoothstep(1.,.7,pr),sh),st*.55); c=mix(c,mix(vec3(1.),vec3(.55,.60,1.),uNight*.55)*mix(uSunC,vec3(1.),.35),w*.92);
  vec2 s=gl_FragCoord.xy/uRes; vec3 f=mix(uFogA,uFogB,smoothstep(0.,1.15,length(s-vec2(0.,1.)))); c=mix(c,f,smoothstep(uFogR.x,uFogR.y,vZ)); gl_FragColor=vec4(c,1.); }` });
  mesh = new THREE.Mesh(g, m); mesh.position.y = WY; scene.add(mesh); return mesh;
}
const q = new THREE.Vector4(), v = new THREE.Vector3(), up = new THREE.Vector3(), tgt = new THREE.Vector3(); let sized = 0;
export function renderReflection() {
  const m = mesh.material, k = P().refl; if (!k) { m.uniforms.uRefl.value = 0; return; } renderer.getDrawingBufferSize(q); const w = Math.floor(q.x * k * .75), h = Math.floor(q.y * k * .75); if (sized !== w * 1e5 + h) { rt.setSize(w, h); sized = w * 1e5 + h; }
  // camara espejo respecto a y = 0
  rc.copy(camera, false); camera.getWorldDirection(tgt); v.copy(camera.position); rc.position.set(v.x, -v.y, v.z); up.set(0, 1, 0).applyQuaternion(camera.quaternion); rc.up.set(up.x, -up.y, up.z).negate(); rc.up.set(-up.x, up.y, -up.z); rc.lookAt(v.x + tgt.x, -v.y - tgt.y, v.z + tgt.z); rc.projectionMatrix.copy(camera.projectionMatrix); rc.projectionMatrixInverse.copy(camera.projectionMatrixInverse); rc.updateMatrixWorld(); rc.layers.set(1);
  TM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
  const old = renderer.getRenderTarget(), sa = renderer.shadowMap.autoUpdate; mesh.visible = false; renderer.shadowMap.autoUpdate = false; renderer.clippingPlanes = clip; const hole = U.uHole.value; U.uHole.value = 0; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, rc); renderer.setRenderTarget(old); renderer.clippingPlanes = []; renderer.shadowMap.autoUpdate = sa; U.uHole.value = hole; mesh.visible = true; m.uniforms.uRefl.value = 1;
}
