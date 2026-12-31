// Marcas de pneu: um pool instanciado de tiras no chão. Cada chamada estica a tira desde a última marca da mesma roda e tudo some aos poucos.
import * as THREE from 'three';

const N = 260, VIDA = 14, LARG = .24;
export function criarRastros(cena) {
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position);
  const at = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, L = at('tira', 4), E = at('ex', 2); g.instanceCount = 0;
  const uT = { value: 0 };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8, side: THREE.DoubleSide, uniforms: { uT },
    vertexShader: `attribute vec4 tira;attribute vec2 ex;uniform float uT;varying vec3 q;varying vec2 w;void main(){vec2 d=tira.zw-tira.xy;float l=max(length(d),.001);d/=l;vec2 n=vec2(-d.y,d.x);
      vec2 p=mix(tira.xy,tira.zw,position.y+.5)+d*position.y*.08+n*position.x*${LARG.toFixed(2)};w=p;q=vec3(position.x*2.,ex.y*clamp(1.-(uT-ex.x)/${VIDA.toFixed(1)},0.,1.),0.);gl_Position=projectionMatrix*viewMatrix*vec4(p.x,.066,p.y,1.);}`,
    fragmentShader: 'varying vec3 q;varying vec2 w;void main(){float r=abs(q.x);float s=.78+.22*step(.5,fract(r*2.6+.1));float a=q.y*s*(1.-smoothstep(.8,1.,r));gl_FragColor=vec4(vec3(.012,.011,.013),a);}',
  })); m.frustumCulled = false; m.renderOrder = 1.4; m.visible = false; cena.add(m);
  let prox = 0, ult = -99, agora = 0; const rodas = Array.from({ length: 6 }, () => ({ x: 0, z: 0, t: -9 }));
  return {
    // x, z = onde o pneu toca; h = rumo do carro; forca 0..1
    marca(x, z, h = 0, forca = 1) {
      if (!(forca > .02) || !isFinite(x + z + h)) return; let r = null, dm = 2.6;
      for (const q of rodas) { const d = Math.hypot(q.x - x, q.z - z); if (agora - q.t < .2 && q.t !== agora && d < dm) { dm = d; r = q; } }
      if (r && dm < .16) { r.t = agora - 1e-4; return; }
      const de = r ? [r.x, r.z] : [x - Math.sin(h) * .4, z - Math.cos(h) * .4]; if (!r) r = rodas.reduce((a, q) => q.t < a.t ? q : a);
      r.x = x; r.z = z; r.t = agora; L.setXYZW(prox, de[0], de[1], x, z); E.setXY(prox, agora, Math.min(1, forca) * .8); prox = (prox + 1) % N; g.instanceCount = Math.min(N, Math.max(g.instanceCount, prox || N)); L.needsUpdate = E.needsUpdate = true; ult = agora;
    },
    anima(t) { agora = uT.value = t; m.visible = t - ult < VIDA; if (!m.visible && g.instanceCount) { g.instanceCount = 0; prox = 0; } },
  };
}
