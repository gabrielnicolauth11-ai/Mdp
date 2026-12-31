// Minimapa desenhado pela própria placa de vídeo, junto com o jogo. O desenho fixo (ruas, prédios, margens) vira uma imagem só, feita ao abrir;
// por quadro só mudam alguns números. Antes era uma segunda tela por cima da primeira, redesenhada 12 vezes por segundo, e o iPhone engasgava nela.
import * as THREE from 'three';
const LADO = 800, X0 = -400, Z0 = -520, NP = 14, NB = 10; // metros cobertos pela imagem, pontos do caminho e bolinhas
export function criarMapaGL(pinta) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.scale(1024 / LADO, 1024 / LADO); g.translate(-X0, -Z0); pinta(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.flipY = false;
  const u = { t: { value: t }, lugar: { value: new THREE.Vector4() }, p: { value: new THREE.Vector2() }, gira: { value: new THREE.Vector2(1, 0) }, seta: { value: new THREE.Vector2(1, 0) }, esc: { value: 1 }, pts: { value: Array.from({ length: NP }, () => new THREE.Vector2()) }, n: { value: 0 }, bol: { value: Array.from({ length: NB }, () => new THREE.Vector3()) }, corB: { value: Array.from({ length: NB }, () => new THREE.Vector3()) }, nb: { value: 0 }, linha: { value: 5 }, mm: { value: 1 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 v;uniform vec4 lugar;void main(){v=position.xy*vec2(1.,-1.);gl_Position=vec4(lugar.xy+position.xy*lugar.zw,0.,1.);}',
    fragmentShader: /* glsl */`varying vec2 v;uniform sampler2D t;uniform vec2 p,gira,seta;uniform float esc,linha,mm;uniform vec2 pts[${NP}];uniform int n,nb;uniform vec3 bol[${NB}],corB[${NB}];
      float reta(vec2 q,vec2 a,vec2 b){vec2 d=b-a,e=q-a;return length(e-d*clamp(dot(e,d)/max(dot(d,d),1e-4),0.,1.));}
      void main(){float r=length(v)*110.;if(r>110.)discard;vec2 q=v*110.-vec2(0.,10.);float px=mm;
        vec2 w=p+vec2(gira.x*q.x+gira.y*q.y,-gira.y*q.x+gira.x*q.y)/esc;vec2 uv=(w-vec2(${X0}.,${Z0}.))/${LADO}.;vec3 c=texture2D(t,uv).rgb;if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)c=vec3(.165,.11,.55);
        float d=1e4;for(int i=0;i<${NP - 1};i++){if(i>=n-1)break;d=min(d,reta(w,pts[i],pts[i+1]));}d*=esc;c=mix(c,vec3(.31,.82,1.),1.-smoothstep(linha-px,linha+px,d));
        for(int i=0;i<${NB};i++){if(i>=nb)break;float e=length(w-bol[i].xy)*esc;c=mix(c,vec3(1.),1.-smoothstep(bol[i].z+2.,bol[i].z+2.+px,e));c=mix(c,corB[i],1.-smoothstep(bol[i].z-px,bol[i].z,e));}
        vec2 s=vec2(seta.x*q.x+seta.y*q.y,-seta.y*q.x+seta.x*q.y);s.x=abs(s.x);float k=max(dot(s-vec2(0.,-15.),normalize(vec2(25.,-10.5))),dot(s-vec2(0.,5.),normalize(vec2(-5.,10.5))));c=mix(c,vec3(1.),1.-smoothstep(2.5,2.5+px,k));c=mix(c,vec3(.12,.0,.3),1.-smoothstep(-px,0.,k));
        c=mix(c,vec3(1.),smoothstep(103.-px,103.,r));gl_FragColor=vec4(c,1.-smoothstep(110.-px*1.5,110.,r));}` }));
  m.frustumCulled = false; const cena = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); cena.add(m); let nb = 0, np = 0; const cor = {}, C = new THREE.Color();
  return {
    /** lugar do mapinha na tela, em pontos da página */
    poe(x, y, l, W, H, mm) { u.lugar.value.set((x + l / 2) / W * 2 - 1, 1 - (y + l / 2) / H * 2, l / W, l / H); u.mm.value = 220 / Math.max(1, l * mm); },
    comeca(p, camH, h, esc) { const a = camH + Math.PI; u.p.value.set(p.x, p.z); u.gira.value.set(Math.cos(a), Math.sin(a)); const b = h - camH; u.seta.value.set(Math.cos(b), -Math.sin(b)); u.esc.value = esc; nb = np = 0; },
    ponto(x, z) { if (np < NP) u.pts.value[np++].set(x, z); },
    bola(o, c, r) { if (nb >= NB) return; const k = cor[c] ||= (C.set(c).convertLinearToSRGB(), new THREE.Vector3(C.r, C.g, C.b)); u.corB.value[nb].copy(k); u.bol.value[nb++].set(o.x, o.z, r); },
    desenha(r) { u.n.value = np; u.nb.value = nb; const a = r.autoClear; r.autoClear = false; r.setRenderTarget(null); r.render(cena, cam); r.autoClear = a; },
    compila(r) { r.compile(cena, cam); },
  };
}
