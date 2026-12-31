// Efeitos nítidos. No Máximo a cena nasce menor que a tela e a soma de vários quadros completa o detalhe. Isso serve pra parede; raio e vento mudam a cada quadro e ficavam na resolução baixa.
// Aqui a parte fina deles é redesenhada por cima da imagem pronta, no tamanho cheio da tela, respeitando o que está na frente. O brilho macio continua vindo da cena.
import * as THREE from 'three';
const lista = [], uProf = { value: null }, uTela = { value: new THREE.Vector2(1, 1) }, uPz = { value: new THREE.Vector2() }, cena = new THREE.Scene(); cena.matrixWorldAutoUpdate = false;
/** Marca uma malha (de ShaderMaterial) para ter o traço redesenhado na resolução da tela. corte: o que é mais apagado que isso fica só na cena; forca: quanto soma. */
export function nitido(m, { corte = .16, forca = .8 } = {}) {
  const o = m.material, mat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, defines: { ...o.defines, NITIDO: 1 }, vertexShader: o.vertexShader,
    fragmentShader: `uniform sampler2D nProf;uniform vec2 nTela,nPz;\n${o.fragmentShader.replace(/void\s+main\s*\(\s*\)/, 'void traco()')}
      void main(){float zc=texture2D(nProf,gl_FragCoord.xy/nTela).r,a=1./max(zc*nPz.x+nPz.y,1e-5),b=1./max(gl_FragCoord.z*nPz.x+nPz.y,1e-5),k=clamp((a-b)*4.+.6,0.,1.);if(k<=0.)discard;
        traco();vec3 c=max(gl_FragColor.rgb-${corte.toFixed(3)},0.)*${forca.toFixed(3)};c=1.-exp(-c*1.5);gl_FragColor=vec4(pow(c,vec3(.62))*k*smoothstep(0.,.10,max(c.r,max(c.g,c.b))),1.);}` });
  mat.uniforms = { ...o.uniforms, nProf: uProf, nTela: uTela, nPz: uPz }; // os mesmos objetos do original: anda junto sem copiar nada
  const p = new THREE.Mesh(m.geometry, mat); p.frustumCulled = false; p.matrixAutoUpdate = p.matrixWorldAutoUpdate = false; p.renderOrder = m.renderOrder; p.visible = false; cena.add(p); lista.push([m, p]); return m;
}
const aparece = m => { for (let o = m; o; o = o.parent) if (!o.visible) return false; return true; };
export function desenhaNitidos(renderer, camera, prof, pz) {
  let n = 0; for (const [m, p] of lista) { p.visible = !!m.parent && aparece(m); if (p.visible) { p.geometry = m.geometry; p.matrixWorld.copy(m.matrixWorld); n++; } } if (!n || !prof) return;
  uProf.value = prof; uPz.value.copy(pz); renderer.getDrawingBufferSize(uTela.value); const a = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(cena, camera); renderer.autoClear = a;
}
