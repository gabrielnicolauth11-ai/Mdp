// O feixe que mostra pra onde ir: um fio de luz macio que nasce num anel no chão, com faíscas subindo e ondas abrindo. Nada de cano chapado.
import * as THREE from 'three';
import { U } from './util.js';
const geo = new THREE.BufferGeometry(); { const P = [], I = []; for (const k of [0, 1]) { const o = P.length / 3; for (const [x, y] of k ? [[-1, -1], [1, -1], [1, 1], [-1, 1]] : [[-1, 0], [1, 0], [1, 1], [-1, 1]]) P.push(x, y, k); I.push(o, o + 1, o + 2, o, o + 2, o + 3); } geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); }
const VERT = `varying vec3 v;varying float perto;uniform float larg,alto,raio;void main(){v=position;vec3 c=(modelMatrix*vec4(0.,0.,0.,1.)).xyz,p=c;vec2 d=normalize(cameraPosition.xz-c.xz+1e-4);float z=length(cameraPosition.xz-c.xz);perto=smoothstep(1.5,7.,z);
  if(position.z<.5){p.xz+=vec2(d.y,-d.x)*position.x*larg*(1.+z*.012);p.y+=position.y*alto;}else p+=vec3(position.x*raio,.08,position.y*raio);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const FRAG = `varying vec3 v;varying float perto;uniform vec3 c;uniform float t,f;float h(float n){return fract(sin(n*91.7)*4375.5);}
  void main(){float a=0.,b=0.;
    if(v.z<.5){float x=v.x,y=v.y,s=(1.-y)*(1.-y)*smoothstep(0.,.012,y);x+=sin(y*7.-t*1.4)*.035;a=exp(-x*x*34.)*.50*s+exp(-x*x*5.5)*(1.-x*x)*.26*s;b=exp(-x*x*420.)*.62*s;
      for(int i=0;i<7;i++){float k=float(i),u=fract(h(k)+t*(.10+.09*h(k+3.))),px=(h(k+9.)-.5)*1.05+sin(t*1.1+k*2.)*.08;vec2 q=vec2((v.x-px)*1.,(y-u)*7.);b+=exp(-dot(q,q)*620.)*1.6*(1.-u)*smoothstep(0.,.08,u);}}
    else{float r=length(v.xy);if(r>1.)discard;float w=fwidth(r)*1.2+.012;a=exp(-pow((r-.80)/w,2.)*.7)*.75+exp(-abs(r-.80)*16.)*.22+(1.-r)*(1.-r)*.20;for(int i=0;i<2;i++){float u=fract(t*.38+float(i)*.5);a+=exp(-pow((r-u*.80)/.035,2.))*.42*(1.-u)*smoothstep(0.,.2,u);}
      float an=atan(v.y,v.x)*.9549+t*.35;b=exp(-pow((r-.92)/.022,2.))*smoothstep(.30,.36,abs(fract(an)-.5))*.55;}
    gl_FragColor=vec4((c*a*1.7+mix(c,vec3(1.),.72)*b*1.5)*f*perto,1.);}`;
/** raio: do anel no chão; larg: do fio; alto: até onde sobe. */
export function criarFeixe(cor = '#19b4ff', { raio = 2.6, larg = 1.3, alto = 20, forca = 1 } = {}) {
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(cor) }, t: U.uTempo, f: { value: forca }, raio: { value: raio }, larg: { value: larg }, alto: { value: alto } }, vertexShader: VERT, fragmentShader: FRAG })); m.frustumCulled = false; m.renderOrder = 4; return m;
}
