// Pós: cena em HDR -> bloom + raios de sol + AO -> um único shader final com ACES, color grade, vinheta e dithering.
import * as THREE from 'three';
import { CELULAR, MAXIMO } from '../aparelho.js';

const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const alvo = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o });

export function criarPos(renderer) {
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const malha = new THREE.Mesh(tri), cena = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); malha.frustumCulled = false; cena.add(malha);
  const passe = (frag, un, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv;' + frag, uniforms: Object.fromEntries(Object.entries(un).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false, toneMapped: false, ...extra });
  const corre = (m, rt) => { malha.material = m; renderer.setRenderTarget(rt); renderer.render(cena, cam); };

  const desce = passe(/* glsl */`uniform sampler2D t;uniform vec2 px;uniform float corte;vec3 L(vec2 u){vec3 c=texture2D(t,u).rgb;return vec3(c.r>0.?min(c.r,60.):0.,c.g>0.?min(c.g,60.):0.,c.b>0.?min(c.b,60.):0.);}void main(){vec3 c=vec3(0.);
    c+=L(vUv)*4.;c+=L(vUv+px*vec2(1,1))+L(vUv+px*vec2(-1,1))+L(vUv+px*vec2(1,-1))+L(vUv-px);c/=8.;
    if(corte>0.){c=min(c,vec3(14.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(corte,corte*2.2,l);}gl_FragColor=vec4(c,1.);}`, { t: null, px: new THREE.Vector2(), corte: 0 });
  const sobe = passe(/* glsl */`uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);
    c+=(texture2D(t,vUv+px*vec2(2,0)).rgb+texture2D(t,vUv-px*vec2(2,0)).rgb+texture2D(t,vUv+px*vec2(0,2)).rgb+texture2D(t,vUv-px*vec2(0,2)).rgb);
    c+=(texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+px*vec2(1,-1)).rgb+texture2D(t,vUv+px*vec2(-1,1)).rgb)*2.;gl_FragColor=vec4(c/12.,1.);}`, { t: null, px: new THREE.Vector2() }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  // raios radiais a partir do sol na tela
  const raios = passe(/* glsl */`uniform sampler2D t;uniform vec2 sol;uniform float asp;void main(){vec2 d=(sol-vUv)/22.*.92;vec2 u=vUv+d*(.5+.5*fract(dot(mod(gl_FragCoord.xy,2.),vec2(.5,.25))));vec3 c=vec3(0.);float w=1.;
    for(int i=0;i<22;i++){vec2 q=(u-sol)*vec2(asp,1.);c+=max(min(texture2D(t,u).rgb,vec3(6.))-1.1,0.)*w*(1.-smoothstep(.0,.6,length(q)));w*=.955;u+=d;}gl_FragColor=vec4(c/22.,1.);}`, { t: null, sol: new THREE.Vector2(), asp: 1 });
  // AO de tela (só qualidade 2), normal reconstruída da profundidade
  const ao = passe(/* glsl */`uniform sampler2D prof;uniform mat4 inv;uniform vec2 px;uniform float esc;
    vec3 P(vec2 u){vec4 p=inv*vec4(vec3(u,texture2D(prof,u).r)*2.-1.,1.);return p.xyz/p.w;}
    void main(){vec3 p=P(vUv);if(-p.z>90.){gl_FragColor=vec4(1.);return;}
      vec3 r=P(vUv+vec2(px.x,0.))-p,l=p-P(vUv-vec2(px.x,0.)),t=P(vUv+vec2(0.,px.y))-p,b=p-P(vUv-vec2(0.,px.y));
      vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
      float g=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283,o=0.,R=1.1;
      for(int i=0;i<${MAXIMO ? 18 : 10};i++){float f=(float(i)+.5)/${MAXIMO ? 18 : 10}.,a=g+float(i)*2.4;vec3 v=P(vUv+vec2(cos(a)*px.x/px.y,sin(a))*f*min(R*esc/-p.z,.16))-p;float d=length(v);o+=max(dot(v,n)/(d+.001)-.12,0.)*(1.-smoothstep(R*.4,R*1.6,d));}
      gl_FragColor=vec4(vec3(mix(clamp(1.-o*${MAXIMO ? .145 : .21},0.,1.),1.,smoothstep(45.,90.,-p.z))),1.);}`, { prof: null, inv: new THREE.Matrix4(), px: new THREE.Vector2(), esc: 1 });
  const FINAL = /* glsl */`uniform sampler2D t,tb,tr,ta;uniform sampler2D prof;uniform mat4 iVP,pVP;uniform vec3 cam;uniform float mb;uniform vec2 vel,nit;uniform float tp;uniform vec2 pa,pr;uniform vec3 lift,gama,gain,corR;uniform float expo,bloom,raio,satur,contraste,vinheta,seed;
    vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
    vec3 le(vec2 u){vec3 c=texture2D(t,u).rgb;return vec3(c.r>0.?min(c.r,14.):0.,c.g>0.?min(c.g,14.):0.,c.b>0.?min(c.b,14.):0.);}
    void main(){vec3 c=texture2D(t,vUv).rgb;c=vec3(c.r>0.?min(c.r,120.):0.,c.g>0.?min(c.g,120.):0.,c.b>0.?min(c.b,120.):0.);
      // cena desenhada menor que a tela: devolve a nitidez das bordas
      if(nit.x>0.){vec3 a=le(vUv+vec2(nit.x,0.)),b=le(vUv-vec2(nit.x,0.)),d=le(vUv+vec2(0.,nit.y)),e=le(vUv-vec2(0.,nit.y));vec3 mi=min(c,min(min(a,b),min(d,e))),ma=max(c,max(max(a,b),max(d,e)));c=clamp(c+(c*4.-a-b-d-e)*.22,mi,ma);}
      #ifdef COM_VEL
      // Velocidade: borrão que sai do ponto de fuga; o miolo, onde está o carro, fica nítido
      vec2 dv=vUv-vec2(.5,.55);vec2 eq=vUv-vec2(.5,.43);float ev=length(eq*vec2(1.75,eq.y<0.?1.3:1.7));float mv=smoothstep(.36,.95,ev);float kv=mv*vel.x;
      if(kv>.003){float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+tp*.37));vec3 s=vec3(0.);
        for(int i=0;i<NV;i++){float f=(float(i)+j)/float(NV);s+=le(vUv-dv*f*kv*(.17+.07*vel.y))*vec3(1.+(f-.5)*vel.y*.7,1.,1.-(f-.5)*vel.y*.7);}c=mix(c,s/float(NV),min(1.,kv*14.));}
      float an=atan(dv.y+1e-4,dv.x+1e-4)*20.371833,cel=floor(an),hh=fract(sin(cel*12.9898+4.1)*43758.5453),h3=fract(hh*91.7);
      float ri=1.-smoothstep(.05,.32,abs(fract(an)-.5)),an2=fract(ev*(.5+h3*.5)-tp*(1.6+hh*1.8)+h3*9.);
      float lv=step(.66,hh)*ri*smoothstep(.0,.35,an2)*(1.-smoothstep(.5,.85,an2))*smoothstep(.62,1.15,ev)*vel.x;c+=mix(vec3(.75,.88,1.),vec3(1.4,.7,.28),vel.y*step(.5,h3))*lv*(.16+.3*vel.y)*(.35+min(dot(c,vec3(.33)),1.));
      #endif
      #ifdef COM_MB
      // Borrão de movimento: compara onde cada ponto do cenário estava no quadro anterior. Quem está perto (o carro, a gente) fica nítido.
      {float z0=texture2D(prof,vUv).r;vec4 wp=iVP*vec4(vec3(vUv,z0)*2.-1.,1.);wp/=wp.w;vec4 pp=pVP*vec4(wp.xyz,1.);vec2 v=(vUv-(pp.xy/pp.w*.5+.5))*mb;float lv=length(v);v*=min(1.,.045/max(lv,1e-5));float lg=smoothstep(8.5,15.,length(wp.xyz-cam));
      if(lv*lg>.0012){float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;vec3 s=c;float w=1.;for(int i=0;i<9;i++){vec2 u=vUv+v*lg*((float(i)+.5+j*.6)/9.-.5);vec4 q=iVP*vec4(vec3(u,texture2D(prof,u).r)*2.-1.,1.);float k=step(8.5,length(q.xyz/q.w-cam));s+=le(u)*k;w+=k;}c=s/w;}}
      #endif
      #ifdef COM_AO
      float o=(texture2D(ta,vUv+pa*vec2(.5,.5)).r+texture2D(ta,vUv+pa*vec2(-1.5,.5)).r+texture2D(ta,vUv+pa*vec2(.5,-1.5)).r+texture2D(ta,vUv-pa*1.5).r)*.25;c*=mix(vec3(o),vec3(1.),min(dot(c,vec3(.12)),.7));
      #endif
      #ifdef COM_BRILHO
      vec3 rr=texture2D(tr,vUv+pr).rgb+texture2D(tr,vUv-pr).rgb+texture2D(tr,vUv+vec2(pr.x,-pr.y)).rgb+texture2D(tr,vUv+vec2(-pr.x,pr.y)).rgb;c+=texture2D(tb,vUv).rgb*bloom+rr*.25*corR*raio;
      #endif
      vec2 q=vUv-.5;c*=expo*(1.-vinheta*smoothstep(.12,.62,dot(q,q)*1.35));c=aces(c*1.35);
      c=pow(max(c*gain+lift*(1.-c),0.),1./gama);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,satur);
      // tom dividido de cinema: sombra puxa para o azul-petróleo, luz alta para o âmbar
      c=mix(c,c*vec3(.86,1.02,1.12)+vec3(0.,.0015,.004),(1.-smoothstep(.0,.38,l))*.6);c*=mix(vec3(1.),vec3(1.035,1.,.94),smoothstep(.42,.95,l));
      c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));c=mix(vec3(.46),c,contraste);
      #ifdef COM_FILME
      {float gr=fract(52.9829*fract(dot(gl_FragCoord.xy+seed*7.,vec2(.06711056,.00583715))))-.5;c+=gr*.022*(1.-l*.7);} // grão de película
      #endif
      c+=(fract(sin(dot(gl_FragCoord.xy+seed,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
  const un = { t: null, tb: null, tr: null, ta: null, pa: new THREE.Vector2(), pr: new THREE.Vector2(), lift: new THREE.Vector3(), gama: new THREE.Vector3(1, 1, 1), gain: new THREE.Vector3(1, 1, 1), corR: new THREE.Color(1, 1, 1), expo: 1, bloom: 0, raio: 0, satur: 1, contraste: 1, vinheta: .3, seed: 0, vel: new THREE.Vector2(), tp: 0, nit: new THREE.Vector2(), prof: null, iVP: new THREE.Matrix4(), pVP: new THREE.Matrix4(), cam: new THREE.Vector3(), mb: 0 };
  const finais = [{}, { COM_BRILHO: 1 }, { COM_BRILHO: 1, COM_AO: 1 }, { COM_BRILHO: 1, COM_VEL: 1 }, { COM_BRILHO: 1, COM_AO: 1, COM_VEL: 1 }, ...(MAXIMO ? [{ COM_BRILHO: 1, COM_AO: 1, COM_VEL: 1, COM_MB: 1, COM_FILME: 1 }] : [])].map(d => { const m = passe(FINAL, un); m.defines = { ...d, NV: CELULAR ? 5 : 8 }; return m; }); finais.forEach(m => { m.uniforms = finais[0].uniforms; }); const F = finais[0].uniforms; let alvoV = 0, alvoT = 0;

  let R = {}, q = 1, W = 1, H = 1; const sol = new THREE.Vector3(), fr = new THREE.Vector3(), VP = new THREE.Matrix4(), ultP = new THREE.Vector3(); let tem = false;
  const api = {
    get alvo() { return R.cena; },
    compila() { const t = alvo(1, 1); renderer.setRenderTarget(t); for (const m of [desce, sobe, raios, ao]) { malha.material = m; renderer.compile(cena, cam); } renderer.setRenderTarget(null); for (const m of finais) { malha.material = m; renderer.compile(cena, cam); } t.dispose(); },
    tamanho(w, h, qual, esc = 1) {
      F.nit.value.set(esc < 1 ? 1 / (w * esc) : 0, esc < 1 ? 1 / (h * esc) : 0); w = Math.round(w * esc); h = Math.round(h * esc);
      Object.values(R).flat().forEach(t => { t.depthTexture?.dispose(); t.dispose(); }); q = qual; W = w; H = h; R = {};
      R.cena = alvo(w, h, { depthBuffer: true, samples: q ? (CELULAR || MAXIMO ? 2 : 4) : 0 }); if (q === 2) { R.cena.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); R.ao = alvo(w / 2, h / 2, { type: THREE.UnsignedByteType }); }
      if (q) { R.b = (MAXIMO ? [4, 8, 16, 32, 64] : [4, 8, 24]).map(d => alvo(w / d, h / d)); R.raio = alvo(w / 8, h / 8); }
    },
    hora(p) { F.lift.value.set(...p.lift); F.gama.value.set(...p.gamma); F.gain.value.set(...p.gain); F.satur.value = p.satur; F.contraste.value = p.contraste; F.vinheta.value = p.vinheta; F.expo.value = p.exposicao; F.corR.value.copy(p.halo); api.p = p; },
    velocidade(v, turbo) { alvoV = Math.min(1, Math.max(0, +v || 0)); alvoT = Math.min(1, Math.max(0, +turbo || 0)); },
    termina(camera, dt = .016) {
      const V = F.vel.value, sv = 1 - Math.exp(-dt * 7), rv = Math.max(0, (alvoV - .4) / .6); V.x += (Math.min(1.25, rv * rv * .85 + alvoT * .55) - V.x) * sv; V.y += (alvoT - V.y) * sv; F.tp.value = (F.tp.value + dt) % 100;
      const p = api.p;
      if (q) {
        const b = R.b; desce.uniforms.corte.value = 1.15; let ant = R.cena;
        for (const t of b) { desce.uniforms.t.value = ant.texture; desce.uniforms.px.value.set(1 / t.width, 1 / t.height).multiplyScalar(.5); corre(desce, t); desce.uniforms.corte.value = 0; ant = t; }
        // força dos raios: some quando o sol sai da tela
        sol.copy(p.disco).multiplyScalar(500).add(camera.position).project(camera); camera.getWorldDirection(fr); let f = fr.dot(p.disco) > 0 ? p.raios * THREE.MathUtils.clamp(1.6 - Math.max(Math.abs(sol.x), Math.abs(sol.y)), 0, 1) : 0; F.raio.value = f * 1.5;
        if (f > .001) { raios.uniforms.t.value = b[1].texture; raios.uniforms.sol.value.set(sol.x * .5 + .5, sol.y * .5 + .5); raios.uniforms.asp.value = W / H; corre(raios, R.raio); }
        const auto = renderer.autoClear; renderer.autoClear = false; for (let i = b.length - 1; i > 0; i--) { sobe.uniforms.t.value = b[i].texture; sobe.uniforms.px.value.set(.5 / b[i].width, .5 / b[i].height); corre(sobe, b[i - 1]); } renderer.autoClear = auto;
        F.tb.value = b[0].texture; F.tr.value = R.raio.texture; F.pr.value.set(.9 / R.raio.width, .9 / R.raio.height); F.bloom.value = p.bloom * (MAXIMO ? .8 : 1);
        if (R.ao) { ao.uniforms.prof.value = R.cena.depthTexture; ao.uniforms.inv.value.copy(camera.projectionMatrixInverse); ao.uniforms.px.value.set(1 / R.ao.width, 1 / R.ao.height); ao.uniforms.esc.value = camera.projectionMatrix.elements[5] * .5; corre(ao, R.ao); F.ta.value = R.ao.texture; F.pa.value.set(1 / R.ao.width, 1 / R.ao.height); }
      }
      F.t.value = R.cena.texture; F.seed.value = (F.seed.value + 1.7) % 60; if (MAXIMO) { VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (!tem || camera.position.distanceTo(ultP) > 4) F.pVP.value.copy(VP); F.iVP.value.copy(VP).invert(); F.cam.value.copy(camera.position); F.prof.value = R.cena.depthTexture; F.mb.value = Math.min(1.1, .011 / Math.max(dt, .004)); }
      corre(MAXIMO ? finais[5] : finais[q && V.x > .015 ? q + 2 : q], null);
      if (MAXIMO) { F.pVP.value.copy(VP); ultP.copy(camera.position); tem = true; }
    },
  };
  return api;
}
