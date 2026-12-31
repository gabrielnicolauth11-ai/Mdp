// A força da Marina: névoa vermelha que sobe e gira em volta dela, e a mesma névoa estourando onde o raio dela cai. Nada de faísca: isso é do Gabriel.
import * as THREE from 'three';
import { U } from './util.js';
const { min, max, exp } = Math;
export const RUBRA = [[.16, 0, .012], [.95, .018, .045], [.95, .018, .045]], DOURADA = [[.13, .02, .22], [1.45, .78, .05], [.52, .06, 1.25]], AREIA = [[.20, .10, .05], [.92, .55, .26], [.70, .36, .16]];
/** cores: [fundo, fiapo, segundo fiapo]. A segunda cor aparece em manchas no meio da primeira. */
export function criarNevoa(cena, cores = RUBRA) {
  // três panos numa malha só: um atrás do corpo, um ralo na frente, e o que se arrasta no chão
  const g = new THREE.BufferGeometry(), P = [], I = []; for (let k = 0; k < 3; k++) { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(x, y, k); const o = k * 4; I.push(o, o + 1, o + 2, o, o + 2, o + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const VERT = `varying vec2 v;varying float q;uniform vec2 arr;uniform float raio;void main(){v=position.xy;q=position.z;vec4 p;
    if(q>1.5){p=viewMatrix*vec4((modelMatrix*vec4(position.x*raio*1.5+arr.x*.5,.07,position.y*raio*1.5+arr.y*.5,1.)).xyz,1.);}
    else{vec3 c=(modelMatrix*vec4(0.,.98*raio,0.,1.)).xyz+vec3(arr.x,0.,arr.y)*(q<.5?.55:.2);p=viewMatrix*vec4(c,1.);p.xy+=position.xy*vec2(1.25,1.28)*raio;p.z+=(q<.5?-.42:.42)*raio;}
    gl_Position=projectionMatrix*p;}`;
  // fiapos: crista de ruído (onde ele cruza o meio) por cima de um corpo ralo de fumaça
  const FRAG = `varying vec2 v;varying float q;uniform sampler2D uRuido;uniform float t,f;uniform vec3 k0,k1,k2;
    float n(vec2 p){return texture2D(uRuido,p).r;}
    float fio(float x){x=1.-abs(x*2.-1.)*2.6;return max(x,0.);}
    void main(){float r=length(v),d,c0;
      if(q>1.5){if(r>1.)discard;float a=atan(v.y,v.x)*.159;vec2 u=vec2(a*2.+r*.35-t*.05,r*.42-t*.06);float s=n(u),z=n(v*.33+vec2(t*.04,-t*.03));c0=smoothstep(.35,.75,s*.55+z*.55);d=(c0*.55+fio(n(u*1.9+z*.3))*.55*c0)*(1.-smoothstep(.30,1.,r))*smoothstep(.04,.32,r);}
      else{float h=(v.y+1.)*.5,k=q<.5?0.:.37;float g=(n(vec2(h*.22-t*.09+k,t*.04))-.5)*1.25*h+sin(h*4.5-t*1.3+k*9.)*.14*h;float x=v.x-g;
        float z=n(vec2(x*.26+k,h*.34-t*.13)),s=n(vec2(x*.62+z*.35,h*.62-t*.27+k)),m=n(vec2(x*1.4-z*.4,h*1.2-t*.45));
        c0=smoothstep(.34,.72,z*.55+s*.50);float w=fio(s*.6+m*.4);d=c0*.42+w*(.25+c0)*.75;
        float larg=.98-.40*h;d*=(1.-smoothstep(.25,1.,abs(x)/larg))*smoothstep(.04,.34,h)*(1.-smoothstep(.40,1.,h));d*=q<.5?1.5:.65*(1.-smoothstep(.25,.80,h));}
      d=clamp(d*f,0.,1.);if(d<.004)discard;float mm=smoothstep(.44,.58,n(v*.27+vec2(t*.05,-t*.09)+q*.3));vec3 c=mix(k0,mix(k1,k2,mm),smoothstep(.05,.75,d));gl_FragColor=vec4(c*d,d*.80);}`;
  const nova = ordem => { const u = { k0: { value: new THREE.Color(...cores[0]) }, k1: { value: new THREE.Color(...cores[1]) }, k2: { value: new THREE.Color(...cores[2]) }, uRuido: U.uRuido, t: { value: Math.random() * 40 }, f: { value: 0 }, arr: { value: new THREE.Vector2() }, raio: { value: 1 } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: u, vertexShader: VERT, fragmentShader: FRAG })); m.frustumCulled = false; m.renderOrder = ordem; m.visible = false; m.userData.inteiro = m.userData.loja = m.userData.casa = true; cena.add(m); return { m, u, k: 9 }; };
  const corpo = nova(6.2), golpes = [nova(6.1), nova(6.1)]; let vez = 0, ax = 0, az = 0, x0 = null, z0 = 0;
  return {
    corpo: corpo.m,
    /** p: a Marina; forca 0 a 1,3. A névoa fica pra trás quando ela corre. */
    passo(dt, p, forca) {
      const u = corpo.u; u.f.value += (forca - u.f.value) * min(1, dt * (forca > u.f.value ? 7 : 2.2)); u.t.value += dt * (1 + u.f.value * .6); corpo.m.visible = u.f.value > .02;
      if (corpo.m.visible && p) { const vx = x0 === null || dt <= 0 ? 0 : (x0 - p.x) / dt, vz = x0 === null || dt <= 0 ? 0 : (z0 - p.z) / dt, l = Math.hypot(vx, vz), k = l > 25 ? 0 : min(1, .11 * l) / max(l, .01); ax += (vx * k - ax) * min(1, dt * 4); az += (vz * k - az) * min(1, dt * 4); u.arr.value.set(ax, az); x0 = p.x; z0 = p.z; corpo.m.position.set(p.x, p.y || 0, p.z); } else { x0 = null; ax = az = 0; }
      for (const o of golpes) { if (o.k > 2.4) { o.m.visible = false; continue; } o.k += dt; o.u.t.value += dt * 2.2; o.u.raio.value = 1.5 + 2.4 * (1 - exp(-o.k * 3)); o.u.f.value = min(1, o.k * 9) * exp(-o.k * 1.5) * 1.5; }
    },
    golpe(x, z) { const o = golpes[vez = 1 - vez]; o.k = 0; o.m.position.set(x, 0, z); o.m.visible = true; o.u.f.value = 0; },
    mostra(x, z, v) { for (const o of [corpo, ...golpes]) { o.m.visible = v; o.m.position.set(x, 0, z); o.u.f.value = v ? .6 : 0; } },
  };
}
