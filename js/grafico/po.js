// O poder do Victor: um pó verde que se solta do corpo dele quando ele usa a magia. Quando ele ROUBA, o pó sai da vítima e corre pra mão dele.
import * as THREE from 'three';
import { U } from './util.js';
const N = 520;
export function criarPo(cena) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(N * 3), S = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) S[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('s', new THREE.BufferAttribute(S, 4));
  const u = { t: { value: 0 }, f: { value: 0 }, r: { value: 0 }, dono: { value: new THREE.Vector3() }, alvo: { value: new THREE.Vector3() }, mao: { value: new THREE.Vector3() }, uAltura: U.uAltura };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: u,
    vertexShader: `attribute vec4 s;uniform float t,f,r,uAltura;uniform vec3 dono,alvo,mao;varying float a,b;
    void main(){float u=fract(s.x+t*(.22+.30*s.y)),ang=s.z*6.283,gr=step(.86,s.w);
      vec3 o=vec3(sin(ang)*(.17+.10*s.y),.15+1.55*s.w*s.w+.25*s.y,cos(ang)*(.13+.08*s.y));if(o.y>1.62)o.y=1.1;
      float g2=ang+u*(1.6+2.2*s.y),ab=.21+u*(.35+1.10*s.x)*(.55+.45*f);vec3 sai=dono+vec3(sin(g2)*ab,o.y+.32*sin(u*3.1416)*s.y+.10*sin(t*2.3+s.z*40.)-u*u*.30,cos(g2)*ab);sai.y=max(sai.y,.03);
      vec3 q=alvo+o,k=mix(q,mao,smoothstep(0.,1.,u*u*(1.4-.4*u)));k+=vec3(sin(t*7.+s.z*30.),cos(t*6.+s.w*30.),sin(t*5.+s.x*30.))*.16*sin(u*3.1416);
      vec3 p=mix(sai,k,step(.30,r)*step(s.y,r));vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
      a=smoothstep(0.,.10,u)*(1.-smoothstep(.55,1.,u))*step(s.x*.75,f)*min(1.,f*2.);b=gr;gl_PointSize=max(1.4,(gr>.5?.17+.12*s.x:.018+.030*s.x)*uAltura/max(.4,-v.z)*1.25);if(a<.01)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: `varying float a,b;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);if(d>1.)discard;float k=b>.5?(1.-d)*(1.-d)*.20:1.-smoothstep(.35,1.,d);vec3 c=b>.5?vec3(.03,.50,.20):vec3(.06,1.30,.24);gl_FragColor=vec4(c*k*a,k*a*(b>.5?1.6:.95));}` })); m.frustumCulled = false; m.renderOrder = 6.1; m.visible = false; m.userData.inteiro = m.userData.loja = m.userData.casa = true; cena.add(m);
  let quer = 0, pico = 0, rouba = 0;
  return {
    /** forca: quanto fica saindo; pico: estouro que passa sozinho; roubando 0 a 1: quanto do pó vem da vítima. */
    liga(forca, p = 0, roubando = 0) { quer = forca; pico = Math.max(pico, p); rouba = roubando; },
    passo(dt, d, v) { pico = Math.max(0, pico - dt * .9); const q = d ? Math.min(1.3, Math.max(quer, pico)) : 0; u.f.value += (q - u.f.value) * Math.min(1, dt * (q > u.f.value ? 7 : 1.8)); u.r.value += (rouba - u.r.value) * Math.min(1, dt * 5); u.t.value += dt; m.visible = u.f.value > .02; if (!d || !m.visible) return; u.dono.value.set(d.x, d.y || 0, d.z); u.mao.value.set(d.x + Math.sin(d.h) * .45, 1.18, d.z + Math.cos(d.h) * .45); if (v) u.alvo.value.set(v.x, v.y || 0, v.z); },
    apaga() { quer = pico = rouba = 0; u.f.value = 0; m.visible = false; }, mostra(x, z, on) { m.visible = on; u.f.value = on ? .8 : 0; u.dono.value.set(x, 0, z); u.alvo.value.set(x + 2, 0, z); u.mao.value.set(x, 1.2, z); },
  };
}
