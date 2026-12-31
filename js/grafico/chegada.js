// A linha de chegada: arco quadriculado com letreiro, dois postes acesos e a faixa no chão (ou boiando no rio).
import * as THREE from 'three';
export function criarChegada(cena) {
  const g = new THREE.Group(); g.name = 'chegada'; g.userData.inteiro = true; g.visible = false; cena.add(g);
  const tela = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const xadrez = (x, w, y, h, n) => { for (let j = 0; j < h / n; j++) for (let i = 0; i < w / n; i++) { x.fillStyle = (i + j) % 2 ? '#fbf7ff' : '#14003d'; x.fillRect(i * n, y + j * n, n, n); } };
  const placa = nome => tela(1024, 192, x => { xadrez(x, 1024, 0, 192, 32); x.fillStyle = '#7a00ff'; x.fillRect(128, 32, 768, 128); x.fillStyle = '#fff'; x.font = '900 112px "Titan One",Impact,"Arial Black",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(nome, 512, 100, 720); });
  const placas = {}, op = { fog: false, toneMapped: true }, mPlaca = new THREE.MeshBasicMaterial({ ...op, map: placas.CHEGADA = placa('CHEGADA') }), mChao = new THREE.MeshBasicMaterial({ ...op, map: tela(512, 128, x => xadrez(x, 512, 0, 128, 32)), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), mAz = new THREE.MeshBasicMaterial(op), mEsc = new THREE.MeshBasicMaterial({ ...op, color: '#24105c' }); mPlaca.color.setScalar(1.25); mChao.color.setScalar(1.1); mAz.color.set('#00a3ff').multiplyScalar(3);
  document.fonts?.ready.then(() => { for (const n in placas) { const t = placas[n], novo = placa(n); t.image = novo.image; t.needsUpdate = true; } });
  const malha = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; g.add(m); return m; }, frente = malha(new THREE.PlaneGeometry(1, 1), mPlaca), costas = malha(new THREE.PlaneGeometry(1, 1).rotateY(Math.PI), mPlaca), chao = malha(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mChao);
  const postes = [-1, 1].map(s => ({ s, p: malha(new THREE.CylinderGeometry(.24, .3, 1, 12).translate(0, .5, 0), mEsc), l: malha(new THREE.CylinderGeometry(.3, .3, 1, 12), mAz), b: malha(new THREE.SphereGeometry(.42, 14, 10), mAz) }));
  // fuga: nada de pórtico, só uma marca discreta no chão
  const marca = malha(new THREE.RingGeometry(.8, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...op, color: '#19b4ff', transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })), portico = g.children.filter(q => q !== marca); marca.visible = false; marca.scale.setScalar(1.7); marca.position.y = .07; marca.renderOrder = 3;
  return {
    /** l: { x, z, h (rumo de quem chega), w (largura), y (altura do chão), nome } */
    poe(l) {
      marca.visible = !!l.marca; for (const q of portico) q.visible = !l.marca; if (l.marca) { g.position.set(l.x, l.y || 0, l.z); g.rotation.y = 0; return; }
      const w = l.w || 14, alto = l.alto || 6.2, ph = Math.min(2.6, w * .1875); placas[l.nome || 'CHEGADA'] ||= placa(l.nome); mPlaca.map = placas[l.nome || 'CHEGADA']; g.position.set(l.x, l.y || 0, l.z); g.rotation.y = l.h; // quem chega olha pra +z do grupo e vê as costas dele
      for (const [m, z] of [[costas, -.1], [frente, .1]]) { m.scale.set(w, ph, 1); m.position.set(0, alto - ph / 2, z); }
      chao.scale.set(w, 1, 2.4); chao.position.set(0, .06, 0); for (const { s, p, l: luz, b } of postes) { p.position.set(s * w / 2, -.4, 0); p.scale.y = alto + .5; b.position.set(s * w / 2, alto + .4, 0); luz.position.set(s * w / 2, 1.5, 0); luz.scale.set(1.06, .5, 1.06); }
    },
    mostra(v) { g.visible = !!v; }, get visivel() { return g.visible; },
  };
}
/** Passou da linha? s: metros depois dela. */
export function cruzou(l, o) { const dx = o.x - l.x, dz = o.z - l.z, s = dx * Math.sin(l.h) + dz * Math.cos(l.h); return s > -.6 && s < 14 && Math.abs(dx * Math.cos(l.h) - dz * Math.sin(l.h)) < l.w / 2 + 1; }
