// A fenda no céu sobre o Encontro das Águas, e o estalo que abre ela.
// A rachadura é um desenho só, feito no carregamento (distância até o risco + hora em que cada risco nasce + caco de vidro): crescer é mexer em um número.
import * as THREE from 'three';
import { U, sorteio, espelha, LAB } from './util.js';

const X0 = 190, Z0 = -262, LONGE = 1000, N = 448, ALC = .055; // ALC: até onde (em fração do quadro) a distância é guardada

function desenha() {
  const rnd = sorteio(4242), S = [], R = (a, b) => a + rnd() * (b - a), C = [.5, .5], pts = [];
  // galho: anda torto, em pedaços retos, como vidro
  const galho = (x, y, a, comp, w, t0, nivel) => {
    const l = [[x, y, t0]]; let andou = 0, t = t0;
    while (andou < comp) {
      const p = R(.022, .055) * (nivel ? .75 : 1), b = a + R(-.62, .62), nx = x + Math.cos(b) * p, ny = y + Math.sin(b) * p, k = 1 - andou / comp, t1 = t + p / .5;
      S.push([x, y, nx, ny, t, t1, w * (.18 + .82 * k), w * (.18 + .82 * Math.max(0, 1 - (andou + p) / comp))]); x = nx; y = ny; t = t1; andou += p; l.push([x, y, t]);
      if (nivel < 2 && rnd() < (nivel ? .22 : .42)) galho(x, y, a + (rnd() < .5 ? -1 : 1) * R(.5, 1.15), comp * R(.18, .42) * k + .03, w * .45 * k, t, nivel + 1);
    }
    return l;
  };
  const M = 11;
  for (let i = 0; i < M; i++) { const a = i / M * 6.283 + R(-.16, .16) + .5, mestre = i === 2 || i === 7 || i === 8, c = mestre ? R(.42, .46) : R(.2, .36); pts.push(galho(C[0], C[1], a, c, mestre ? 1 : R(.3, .55), .02, 0)); }
  // anéis que ligam um galho ao outro e fecham os cacos
  const raioDe = q => Math.hypot(q[0] - C[0], q[1] - C[1]);
  for (const r of [.065, .125, .2]) for (let i = 0; i < M; i++) {
    const acha = l => l.reduce((m, q) => Math.abs(raioDe(q) - r) < Math.abs(raioDe(m) - r) ? q : m); if (rnd() < .22) continue;
    const a = acha(pts[i]), b = acha(pts[(i + 1) % M]), mx = (a[0] + b[0]) / 2 + R(-.012, .012), my = (a[1] + b[1]) / 2 + R(-.012, .012), t = r / .5 + .16;
    S.push([a[0], a[1], mx, my, t, t + .05, .16, .1], [mx, my, b[0], b[1], t + .05, t + .1, .1, .16]);
  }
  const D = new Float32Array(N * N).fill(1), T = new Float32Array(N * N).fill(1), W = new Float32Array(N * N);
  for (const [ax, ay, bx, by, t0, t1, w0, w1] of S) {
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy, lo = v => Math.max(0, Math.floor((v - ALC) * N)), hi = v => Math.min(N - 1, Math.ceil((v + ALC) * N));
    const i0 = lo(Math.min(ax, bx)), i1 = hi(Math.max(ax, bx)), j0 = lo(Math.min(ay, by)), j1 = hi(Math.max(ay, by));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = (i + .5) / N, y = (j + .5) / N, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2)), w = w0 + (w1 - w0) * u, d = Math.hypot(x - ax - dx * u, y - ay - dy * u), k = j * N + i;
      if (d - w * .012 < D[k] - W[k] * .012) { D[k] = d; T[k] = t0 + (t1 - t0) * u; W[k] = w; }
    }
  }
  // cacos: cada região cercada de risco ganha um tom próprio (preenchimento a partir de cada ponto livre)
  const cel = new Int16Array(N * N).fill(-1), tom = [], fila = new Int32Array(N * N);
  for (let s = 0; s < N * N; s++) {
    if (cel[s] >= 0 || D[s] < .0035) continue; let a = 0, b = 0, borda = false; const id = tom.length; fila[b++] = s; cel[s] = id;
    while (a < b) { const k = fila[a++], i = k % N, j = k / N | 0; if (i === 0 || j === 0 || i === N - 1 || j === N - 1) { borda = true; continue; } for (const q of [k - 1, k + 1, k - N, k + N]) if (cel[q] < 0 && D[q] >= .0035) { cel[q] = id; fila[b++] = q; } }
    tom.push(borda || b < 12 ? .5 : rnd());
  }
  const px = new Uint8Array(N * N * 4);
  for (let k = 0; k < N * N; k++) { px[k * 4] = 255 * Math.max(0, 1 - D[k] / ALC); px[k * 4 + 1] = 255 * Math.min(1, T[k]); px[k * 4 + 2] = 255 * W[k]; px[k * 4 + 3] = 255 * (cel[k] < 0 ? .5 : tom[cel[k]]); }
  const t = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export function criarFenda(cena, solta) {
  const tex = desenha(), uV = { value: 0 };
  const m = espelha(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...U, m: { value: tex }, uV },
    vertexShader: 'varying vec2 v;varying vec3 w;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: /* glsl */`varying vec2 v;varying vec3 w;uniform sampler2D m,uRuido;uniform float uV,uTempo,uTemp;uniform vec3 uFlash;
    void main(){float r=length(v-.5);float beira=1.-smoothstep(.40,.5,r);if(beira<=0.)discard;vec4 q=texture2D(m,v);
      float n=texture2D(uRuido,v*2.3).r-.5,n2=texture2D(uRuido,v*7.).g-.5;float d=max((1.-q.r)*${ALC}+n*.0022+n2*.0012,0.);
      float g=clamp((uV*1.22-q.g)*4.5,0.,1.);float pul=.5+.5*sin(uTempo*1.3+q.g*7.);
      float lg=(.0011+q.b*.0165*(.45+.55*uV))*g*(1.+.10*pul);
      float dentro=g*(1.-smoothstep(lg-.0011,lg+.0007,d)),bo=abs(d-lg),fio=exp(-bo/.0013)*g,brilho=exp(-bo/.0048)*g,halo=exp(-max(d-lg,0.)/.017)*g*(1.-smoothstep(.7,1.,d/${ALC}));
      // o que se vê pelo rasgo: fundo violeta escuro, veios de energia e faíscas
      float e1=texture2D(uRuido,v*3.1+vec2(uTempo*.021,-uTempo*.013)).r,e2=texture2D(uRuido,v*6.3-vec2(uTempo*.03,uTempo*.017)+e1*.35).g;
      float veio=pow(clamp(1.-abs(e1+e2-1.)*3.4,0.,1.),3.);vec3 co=mix(vec3(.022,.0,.11),vec3(.30,.01,1.15),veio)+vec3(.02,.4,1.5)*pow(clamp(veio*e2*1.7,0.,1.),4.);
      // vidro: cada caco devolve o céu num tom um pouco diferente, com um risco de luz atravessado
      float gc=smoothstep(0.,.22,uV*1.05-r*2.)*beira,cel=(q.a-.5)*2.*gc;float risco=smoothstep(.93,1.,sin((v.x*.8+v.y)*46.+q.a*31.))*abs(cel);
      vec3 c=vec3(0.);float a=max(-cel,0.)*.34;c+=max(cel,0.)*vec3(.075,.05,.38)+risco*vec3(.08,.16,.5);
      c+=halo*vec3(.085,.003,.42)*(.75+.35*pul)*(.3+.8*q.b);c+=brilho*mix(vec3(.02,.13,.95),vec3(.13,.01,.85),.35+.3*n)*(.3+.8*q.b);
      a=mix(a,.97,dentro);c=mix(c,co,dentro);c+=fio*vec3(.42,1.15,2.5)*(.22+.95*q.b);
      c+=uFlash*.25*brilho;gl_FragColor=vec4(c*beira,a*beira);}`,
  })));
  m.renderOrder = -5; m.frustumCulled = false; m.visible = false; m.matrixAutoUpdate = false; cena.add(m);

  // ---------- estalo: coluna de luz, anéis que sobem do laboratório ao céu e anel que corre na água (uma chamada só) ----------
  const uT = { value: 99 }, alto = new THREE.Vector3(), qg = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(2, 2);
  qg.index = pl.index; qg.setAttribute('position', pl.attributes.position); qg.setAttribute('tipo', new THREE.InstancedBufferAttribute(new Float32Array([0, 1, 2, 3]), 1)); qg.instanceCount = 4;
  const onda = espelha(new THREE.Mesh(qg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT, uTempo: U.uTempo, uRuido: U.uRuido, uAlto: { value: alto }, uL: { value: new THREE.Vector3(LAB.x, 2, LAB.z) } },
    vertexShader: /* glsl */`attribute float tipo;varying vec2 q;varying float k,ti,af;uniform float uT;uniform vec3 uAlto,uL;
      void main(){q=position.xy;ti=tipo;vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),c;
        if(tipo<.5){k=clamp(uT/1.5,0.,1.);float s=smoothstep(0.,.35,uT);vec3 topo=mix(uL,uAlto,s);vec3 e=mix(uL,topo,position.y*.5+.5);vec3 la=normalize(vec3(-(uL.z-cameraPosition.z),0.,uL.x-cameraPosition.x)+1e-4);c=e+la*position.x*mix(4.,22.,position.y*.5+.5);}
        else if(tipo<2.5){float at=(tipo-1.)*.32;k=clamp((uT-.12-at)/2.3,0.,1.);float s=k*k*(3.-2.*k);vec3 o=mix(uL,uAlto,s*(1.-.3*(tipo-1.)));vec3 Yl=tipo<1.5?Y:vec3(0.,0.,1.),Xl=tipo<1.5?X:vec3(1.,0.,0.);c=o+(Xl*position.x+Yl*position.y)*(4.+(tipo<1.5?210.:330.)*s);}
        else{k=clamp((uT-.1)/2.6,0.,1.);float s=1.-(1.-k)*(1.-k);c=vec3(uL.x,.12,uL.z)+vec3(position.x,0.,position.y)*(3.+300.*s);}
        af=length(c-cameraPosition);gl_Position=projectionMatrix*viewMatrix*vec4(c,1.);}`,
    fragmentShader: /* glsl */`varying vec2 q;varying float k,ti,af;uniform sampler2D uRuido;uniform float uTempo;
      void main(){float f=(1.-k)*smoothstep(0.,.06,k);vec3 c=vec3(0.);
        if(ti<.5){float n=texture2D(uRuido,vec2(q.x*.12,q.y*.5-uTempo*.9)).r;float x=abs(q.x+(n-.5)*.35);c=(vec3(1.1,2.2,4.2)*exp(-x*x*240.)+vec3(.35,.03,1.5)*exp(-x*x*16.))*f*(1.-smoothstep(.75,1.,abs(q.y)))*.75;}
        else{float r=length(q),a=atan(q.y,q.x)*.15915;float n=texture2D(uRuido,vec2(a*3.,k*.6+ti*.3)).r-.5;float e=ti>2.5?.022:.030;float d=(r-.86-n*.05);float an=exp(-d*d/(e*e*.12)),ha=d<0.?exp(d*9.):exp(-d*34.);
          c=(vec3(.8,2.0,4.4)*an*.6+vec3(.20,.015,1.0)*ha*.5)*f;if(ti>2.5)c*=.55;}
        gl_FragColor=vec4(c*smoothstep(1.,9.,af),1.);}`,
  })));
  onda.frustumCulled = false; onda.renderOrder = 6.5; onda.visible = false; cena.add(onda);

  // ---------- feixe verde: sai do laboratório da CLARÃO, atravessa o céu e bate no ponto onde ele trinca ----------
  const uF = { a: { value: new THREE.Vector3(LAB.x, 3, LAB.z) }, b: { value: new THREE.Vector3() }, cresce: { value: 0 }, forca: { value: 0 }, bate: { value: 0 }, uTempo: U.uTempo, uRuido: U.uRuido }, FA = [], NF = 40;
  for (let i = 0; i < NF; i++) for (const [s, l] of [[0, -1], [0, 1], [1, 1], [0, -1], [1, 1], [1, -1]]) FA.push(l, (i + s) / NF, 0); for (const t of [1, 2]) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) FA.push(x, y, t);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(FA, 3));
  const feixe = espelha(new THREE.Mesh(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: uF,
    vertexShader: /* glsl */`varying vec2 q;varying float ti,z;uniform vec3 a,b;uniform float cresce,bate;
      void main(){q=position.xy;ti=position.z;vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),c;
        if(ti<.5){float u=position.y*cresce;c=mix(a,b,u);vec3 d=normalize(b-a),l=normalize(cross(d,cameraPosition-c)+1e-5);z=length(c-cameraPosition);c+=l*position.x*(3.+z*.045);}
        else if(ti<1.5){c=a+(X*position.x+Y*position.y)*46.;z=99.;}else{c=b+(X*position.x+Y*position.y)*(70.+190.*bate);z=99.;}
        gl_Position=projectionMatrix*viewMatrix*vec4(c,1.);}`,
    fragmentShader: /* glsl */`varying vec2 q;varying float ti,z;uniform sampler2D uRuido;uniform float uTempo,forca,cresce,bate;
      void main(){vec3 V=vec3(.03,1.,.16);vec3 c;if(ti<.5){float n=texture2D(uRuido,vec2(q.x*.11,q.y*3.-uTempo*1.6)).r-.5,x=abs(q.x+n*.10),p=.72+.28*sin(q.y*70.-uTempo*26.);c=(vec3(.75,2.6,1.25)*exp(-x*x*420.)+V*1.7*exp(-x*x*46.)*p+V*.42*exp(-x*3.6)*(1.-x));c*=1.+.9*smoothstep(.95,1.,q.y);}
        else{float r=length(q);float g=max(0.,1.-r);c=V*g*g*(ti<1.5?.9:1.6*bate)+vec3(.8,2.4,1.4)*exp(-r*r*(ti<1.5?60.:26.))*(ti<1.5?.8:bate*1.6);}
        gl_FragColor=vec4(c*forca,1.);}` })));
  feixe.frustumCulled = false; feixe.renderOrder = 6.3; feixe.visible = false; cena.add(feixe); const fx = { cresce: 0, vel: 1, forca: 0, bate: 0 };

  // ---------- cacos: caem do alto, cada um com o seu rastro; quem anda é a placa ----------
  const NC = 64, cg = new THREE.InstancedBufferGeometry(), P = [], K = [], ponta = [[0, 1.7, 0], [.34, .2, .12], [-.12, .1, .34], [-.3, -.1, -.2], [.05, -1.2, 0]], tri = (a, b, c) => { P.push(...a, ...b, ...c); K.push(0, 0, 0); };
  for (const [a, b] of [[1, 2], [2, 3], [3, 1]]) { tri(ponta[0], ponta[b], ponta[a]); tri(ponta[4], ponta[a], ponta[b]); }
  for (const q of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { P.push(q[0], q[1], 0); K.push(1); }
  const de = new THREE.InstancedBufferAttribute(new Float32Array(NC * 4), 4), ate = new THREE.InstancedBufferAttribute(new Float32Array(NC * 4), 4);
  cg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); cg.setAttribute('ras', new THREE.Float32BufferAttribute(K, 1)); cg.setAttribute('de', de); cg.setAttribute('ate', ate); cg.instanceCount = NC;
  const cacos = espelha(new THREE.Mesh(cg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT },
    vertexShader: /* glsl */`attribute float ras;attribute vec4 de,ate;uniform float uT;varying vec3 c;varying vec2 q;varying float r;
      void main(){float k=(uT-de.w)/max(ate.w,.01);r=ras;q=position.xy;float s=k*k*.75+k*.25;vec3 p=mix(de.xyz,ate.xyz,s),dv=normalize(ate.xyz-de.xyz-vec3(0.,.01,0.));float h=fract(de.w*7.31+ate.w*3.7),tam=(.55+h*1.1)*(1.+length(p-cameraPosition)*.010);
        if(ras<.5){float g=uT*(3.+h*6.)+h*20.;mat2 G=mat2(cos(g),-sin(g),sin(g),cos(g));vec3 l=position;l.xz=G*l.xz;l.xy=G*l.xy;p+=l*tam*.62;c=mix(vec3(.5,1.7,4.2),vec3(1.1,.12,3.4),step(.55,h))*(.55+.7*fract(dot(l,vec3(2.1,3.7,1.3))));}
        else{vec3 la=normalize(cross(dv,p-cameraPosition)+1e-5);float co=min((9.+h*16.)*(.35+k)*tam,length(p-de.xyz));p+=la*position.x*tam*.42*(1.-position.y*.8)-dv*position.y*co;c=mix(vec3(.10,.55,2.4),vec3(.55,.03,2.2),step(.55,h));}
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(k<=0.||k>=1.)gl_Position=vec4(2.,2.,2.,1.);c*=smoothstep(0.,.06,k);}`,
    fragmentShader: 'varying vec3 c;varying vec2 q;varying float r;void main(){float x=1.-abs(q.x),y=1.-q.y;float a=r>.5?x*x*y*y*1.2:1.;gl_FragColor=vec4(c*a,1.);}',
  })));
  cacos.frustumCulled = false; cacos.renderOrder = 6.6; cacos.visible = false; cena.add(cacos);

  const dir = U.uFendaDir.value, ant = new THREE.Vector3(), olho = new THREE.Vector3(), pos = new THREE.Vector3(), v3 = new THREE.Vector3(), CIMA = new THREE.Vector3(0, 1, 0), caiu = new Uint8Array(NC), passo = THREE.MathUtils.smoothstep;
  let tamanho = 1, primeira = true, fim = 0;
  return {
    tex, malhas: [m, onda, cacos, feixe], get verde() { return feixe.visible ? uF.forca.value : 0; },
    /** alvo 0..1: quanto do caminho até o céu ele já fez; seg: em quanto tempo; forca 0 apaga. */
    feixe(alvo, seg = 1, forca = 1) { if (forca && !feixe.visible) { uF.cresce.value = uF.forca.value = uF.bate.value = 0; } fx.cresce = alvo; fx.vel = seg > 0 ? 1 / seg : 99; fx.forca = forca; if (forca) feixe.visible = true; },
    /** O ponto do céu onde a rachadura nasce, a d metros na horizontal. */
    ponto(camera, d, v) { if (!m.visible && !feixe.visible && !onda.visible) this.mira(camera, 9); return v.copy(camera.position).addScaledVector(dir, d / Math.max(.2, Math.hypot(dir.x, dir.z))); },
    racha(v) { uV.value = U.uRacha.value = Math.max(0, Math.min(1, +v || 0)); m.visible = uV.value > 0; if (!m.visible) primeira = true; },
    estalo(camera) { // tudo sorteado aqui, nada criado
      uT.value = 0; onda.visible = cacos.visible = true; caiu.fill(0); fim = 0; this.mira(camera, 9);
      const C = camera.position; camera.getWorldDirection(ant); ant.y = 0; ant.normalize(); alto.set(LAB.x + dir.x * 30, 230, LAB.z + dir.z * 30);
      for (let i = 0; i < NC; i++) {
        const perto = i < 26, a = Math.random() - .5, d = perto ? 22 + Math.random() * 90 : 120 + Math.random() * 330, px = perto ? ant.x : dir.x, pz = perto ? ant.z : dir.z;
        const x = C.x + px * d - pz * a * d * .75, z = C.z + pz * d + px * a * d * .75, at = .7 + Math.random() * 2.6, T = 1.25 + Math.random() * 1.3, h = perto ? 90 + Math.random() * 60 : 150 + Math.random() * 120;
        v3.set(X0 - x, 0, Z0 - z).multiplyScalar(perto ? .14 : .1); de.setXYZW(i, x + v3.x, h, z + v3.z, at); ate.setXYZW(i, x, .1, z, T); fim = Math.max(fim, at + T);
      }
      de.needsUpdate = ate.needsUpdate = true;
    },
    // a fenda fica presa na direção do Encontro das Águas; de perto ela sobe, em vez de dar a volta em quem passa por baixo
    mira(camera, dt) {
      const C = camera.position; olho.set(X0 - C.x, 0, Z0 - C.z); const d = olho.length(); if (d > 1) olho.divideScalar(d); else olho.set(dir.x, 0, dir.z).normalize();
      const e = .255 + .5 * (1 - passo(d, 30, 210)), tam = .66 + .42 * (1 - passo(d, 120, 480)), k = primeira || dt > 1 ? 1 : 1 - Math.exp(-dt * 1.6); primeira = false;
      olho.multiplyScalar(Math.cos(e)).setY(Math.sin(e)); dir.lerp(olho, k).normalize(); tamanho += (tam - tamanho) * k; pos.copy(C).addScaledVector(dir, LONGE);
      m.matrix.lookAt(C, pos, CIMA); m.matrix.scale(v3.setScalar(LONGE * tamanho)).setPosition(pos); m.matrixWorldNeedsUpdate = true;
    },
    /** devolve a força do clarão do estalo neste instante */
    anima(dt, camera) {
      if (m.visible || onda.visible || feixe.visible) this.mira(camera, dt);
      if (feixe.visible) { uF.b.value.copy(pos).multiplyScalar(1); const c = uF.cresce, f = uF.forca; c.value += Math.sign(fx.cresce - c.value) * Math.min(Math.abs(fx.cresce - c.value), dt * fx.vel); f.value += (fx.forca - f.value) * Math.min(1, dt * (fx.forca ? 5 : 2.2)); uF.bate.value += ((c.value > .995 ? 1 : 0) - uF.bate.value) * Math.min(1, dt * 9); if (!fx.forca && f.value < .015) feixe.visible = false; } if (!onda.visible && !cacos.visible) return 0;
      const t = uT.value += dt; onda.visible = t < 3.2; cacos.visible = t < fim;
      for (let i = 0; i < 26; i++) if (!caiu[i] && t > de.getW(i) + ate.getW(i)) { caiu[i] = 1; v3.set(ate.getX(i), .2, ate.getZ(i)); if (v3.z < -150) { solta('respingo', v3, 7); solta('caco', v3, 5); } }
      return passo(t, .02, .3) * Math.exp(-Math.max(t - .3, 0) * 2.1);
    },
  };
}
