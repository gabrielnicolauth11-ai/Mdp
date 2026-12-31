// Céu HDR próprio: assado uma vez por hora do dia num mapa 2048x512 (gradiente, halo, nuvens) e virado environment map com PMREM.
import * as THREE from 'three';
import { U, GLSL_CEU, espelha } from './util.js';

const L = h => new THREE.Color(h);
const D = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
// Paletas. Luz = direção do sol que ilumina; disco = onde ele aparece no céu.
export const HORAS = {
  dia: { faixa: new THREE.Vector2(.08, .62),
    zenite: L('#0c55b8'), meio: L('#3f9ae4'), horizonte: L('#98cdec'), brilho: 1.12, halo: L('#fff2cf'), haloF: .5, nuvemLuz: L('#ffffff'), nuvemSombra: L('#7f9abd'), nuvemF: 1.7, cobre: .53, torre: 1, via: 0,
    disco: D(.6, .56, .46), discoCor: L('#fff4dc'), discoF: 40, raio: .022, luz: D(.6, .56, .46), luzCor: L('#ffedcb'), luzF: 4.6, chao: L('#a89a80'), chaoF: .5, tom: [1.04, 1, .95], nevoa: L('#9ccbe6'), nevoaF: .9, nevoaD: .0012, baixa: 0,
    noite: 0, janelas: 0, estrelas: 0, exposicao: .86, bloom: .16, raios: .1, agua: L('#2b1b0e'), aguaRaso: L('#8a5a26'), molhado: 0, feixe: .5,
    lift: [.004, .006, .012], gamma: [1, 1, 1.02], gain: [1.05, 1.02, .98], satur: 1.07, contraste: 1.09, vinheta: .28,
  },
  // Fim de tarde violeta e azul elétrico (a cor do MDP 2): só o rente do horizonte ainda guarda o âmbar do sol
  tarde: { faixa: new THREE.Vector2(.10, .46),
    zenite: L('#0b32e6'), meio: L('#7a14f5'), horizonte: L('#ff5f6e'), brilho: .86, halo: L('#ff6a3a'), haloF: .8, nuvemLuz: L('#8a30ff'), nuvemSombra: L('#0b3cff'), nuvemF: 1.15, cobre: .48, torre: .8, via: 0,
    disco: D(-.34, .11, -.93), discoCor: L('#ffb878'), discoF: 15, raio: .042, luz: D(-.58, .37, -.71), luzCor: L('#ffa06e'), luzF: 6, chao: L('#2f55ff'), chaoF: 1.2, tom: [.98, .9, 1.2], nevoa: L('#7020ee'), nevoaF: .56, nevoaD: .0021, baixa: 0,
    noite: .55, janelas: .55, estrelas: .3, exposicao: 1.12, bloom: .34, raios: .42, agua: L('#08042e'), aguaRaso: L('#3a1a86'), molhado: .4, feixe: .16,
    lift: [.006, .002, .024], gamma: [1.08, 1.05, 1.12], gain: [1.03, .98, 1.05], satur: 1.12, contraste: 1.12, vinheta: .36, vibra: .35, tomS: [.92, .92, 1.22], tomL: [1.045, 1, .97],
  },
  noite: { faixa: new THREE.Vector2(.08, .6),
    zenite: L('#030a18'), meio: L('#0a2846'), horizonte: L('#164a60'), brilho: .6, halo: L('#7fd0e6'), haloF: .07, nuvemLuz: L('#3d7288'), nuvemSombra: L('#050f1b'), nuvemF: .32, cobre: .56, torre: .5, via: .5,
    disco: D(.36, .34, -.87), discoCor: L('#fff3d6'), discoF: 2.6, raio: .026, luz: D(.5, .56, -.66), luzCor: L('#86b4ff'), luzF: 2.3, chao: L('#3a5068'), chaoF: 1.45, tom: [.86, .98, 1.16], nevoa: L('#0b3045'), nevoaF: .3, nevoaD: .0023, baixa: 1,
    noite: 1, janelas: 1, estrelas: 1.1, exposicao: 1.38, bloom: .5, raios: 0, agua: L('#020508'), aguaRaso: L('#0a1c22'), molhado: 1, feixe: 1,
    lift: [.004, .008, .018], gamma: [1.06, 1.06, 1.09], gain: [1.06, 1, 1.02], satur: 1.12, contraste: 1.1, vinheta: .42,
  },
  madrugada: { faixa: new THREE.Vector2(.06, .5),
    zenite: L('#02050f'), meio: L('#050f22'), horizonte: L('#123040'), brilho: .4, halo: L('#9fc4d8'), haloF: .05, nuvemLuz: L('#2c4a62'), nuvemSombra: L('#03080f'), nuvemF: .24, cobre: .6, torre: .35, via: 1,
    disco: D(-.45, .22, -.86), discoCor: L('#ffdfae'), discoF: 1.9, raio: .03, luz: D(-.6, .5, -.62), luzCor: L('#7d9fe0'), luzF: 1.5, chao: L('#33455a'), chaoF: 1.25, tom: [.86, .97, 1.18], nevoa: L('#1b3a4a'), nevoaF: .3, nevoaD: .0034, baixa: 3,
    noite: 1, janelas: .42, estrelas: 1.7, exposicao: 1.38, bloom: .58, raios: 0, agua: L('#010305'), aguaRaso: L('#08161b'), molhado: 1, feixe: 1.7,
    lift: [.004, .008, .016], gamma: [1.06, 1.06, 1.09], gain: [1.05, 1, 1.02], satur: 1.02, contraste: 1.1, vinheta: .46,
  },
};
export const HORAS_LISTA = Object.keys(HORAS);

const GLSL_RUIDO = /* glsl */`
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}`;

const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';

export function criarCeu(renderer, cena) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const assa = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, vertexShader: VERT,
    uniforms: Object.fromEntries(['faixa', 'zenite', 'meio', 'horizonte', 'brilho', 'halo', 'haloF', 'nuvemLuz', 'nuvemSombra', 'nuvemF', 'cobre', 'torre', 'via', 'disco', 'nevoa', 'nevoaF'].map(k => [k, { value: null }])),
    fragmentShader: /* glsl */`varying vec2 vUv;uniform vec3 zenite,meio,horizonte,halo,nuvemLuz,nuvemSombra,disco,nevoa;uniform vec2 faixa;uniform float brilho,haloF,nuvemF,cobre,torre,nevoaF,via;${GLSL_RUIDO}
    float camada(vec2 p){return fbm(p+vec2(fbm(p*.6),fbm(p*.6+9.))*.8);}
    void main(){
      float a=(vUv.x-.5)*6.283185,e=vUv.y*vUv.y*1.570796;vec3 d=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a));float y=d.y;
      vec3 c=mix(horizonte,meio,smoothstep(0.,.17,y));c=mix(c,zenite,smoothstep(faixa.x,faixa.y,y));c*=brilho;
      float s=max(dot(d,disco),0.);vec2 ph=normalize(d.xz+1e-5),dh=normalize(disco.xz);float az=max(dot(ph,dh),0.);
      vec3 hal=halo*haloF*(pow(clamp(s,0.,1.),6.)*.42+pow(clamp(s,0.,1.),40.)*.8+pow(clamp(s,0.,1.),260.)*1.8+pow(clamp(az,0.,1.),5.)*.3*exp(-y*7.));c+=hal;
      // Via Láctea: faixa inclinada com nós de poeira
      if(via>.0){float bv=dot(d,normalize(vec3(.55,.42,.72)));float nv=fbm(d.xz*4.+d.y*3.);float vl=exp(-(bv+(nv-.5)*.16)*(bv+(nv-.5)*.16)*30.25);c+=via*vl*(.25+1.3*smoothstep(.35,.75,nv))*(1.-.75*smoothstep(.5,.62,fbm(d.zx*6.+4.))*exp(-bv*bv*196.))*vec3(.055,.075,.13)*smoothstep(.02,.35,y);}
      // nuvens altas, projetadas num plano
      vec2 p=d.xz/(y+.14)*1.15+vec2(3.7,1.2);vec2 ps=normalize(disco.xz-d.xz*.6+1e-4)*.16;
      float n=camada(p),n2=camada(p+ps);float cb=smoothstep(cobre,cobre+.17,n)*smoothstep(.03,.2,y);
      float luz=clamp(.55+(n-n2)*3.6,0.,1.);luz=mix(luz,1.,pow(clamp(s,0.,1.),5.)*.6);
      vec3 nc=mix(nuvemSombra,nuvemLuz,luz)*nuvemF*(1.+halo*pow(clamp(s,0.,1.),10.)*haloF*1.3);
      nc=mix(nc,c,.12+.5*exp(-y*9.));c=mix(c,nc,cb*.93);float cob=cb;
      // torres de cumulus no horizonte, bem amazônicas
      for(int i=0;i<2;i++){float fi=float(i);vec2 q=vec2(ph.x*3.1+ph.y*1.7,ph.y*3.1-ph.x*1.7)*(1.+fi*.55)+fi*13.;
        float alt=(.045+.42*torre*pow(max(vn(q*1.15),0.),1.7))*(1.-fi*.42);
        vec2 r=vec2(a*(8.+fi*5.),y*34.)+fi*31.;r.x=dot(q,vec2(2.2,1.7))*1.6;
        float b=fbm(r),bs=fbm(r+vec2(.0,.42)+vec2(dot(dh,vec2(-ph.y,ph.x))*.5,0.));
        float den=smoothstep(.0,.055,alt*(.55+b*.95)-y);
        float lz=clamp(.42+(b-bs)*2.3+y/(alt+.05)*.45,0.,1.);
        vec3 tc=mix(nuvemSombra,nuvemLuz,lz)*nuvemF*(1.+halo*pow(clamp(az,0.,1.),8.)*haloF*.5);
        tc=mix(tc,c,.2-.12*fi+.45*exp(-y*22.));c=mix(c,tc,den*.94);cob=max(cob,den);}
      c=mix(c,nevoa*nevoaF+hal*.5,exp(-y*24.)*.92);
      gl_FragColor=vec4(max(c,0.),cob);}`,
  });
  const quad = new THREE.Mesh(tri, assa); quad.frustumCulled = false; const cenaQ = new THREE.Scene(); cenaQ.add(quad);

  const UC = { ...U, uDiscoCor: { value: new THREE.Color() }, uRaio: { value: .02 }, uEstrelas: { value: 0 }, uAmb: { value: 0 }, uChao: { value: new THREE.Color() }, uLua: { value: 0 }, uTom: { value: new THREE.Color() } };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: UC,
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: /* glsl */`varying vec3 vD;${GLSL_CEU}uniform sampler2D uRuido;uniform float uTempo,uRaio,uEstrelas,uAmb,uLua,uTemp,uRacha;uniform vec3 uSolDir,uDiscoCor,uChao,uNevoa,uTom,uFendaDir,uFlash;
    // Temporal: teto de nuvem baixa que fecha a partir da fenda, com barriga azul elétrica e dobras violeta
    vec3 temporal(vec3 d,vec3 o,out float cob){float y=max(d.y,0.),t=uTempo*.010;vec2 p=d.xz/(y+.17);vec2 az=normalize(d.xz+1e-5);
      vec2 g=vec2(texture2D(uRuido,p*.043+vec2(t,t*.4)).r,texture2D(uRuido,p*.047+vec2(.4-t*.5,t)).g)-.5;
      float a=texture2D(uRuido,p*.071+g*.16+vec2(t*1.2,0.)).r,b=texture2D(uRuido,p*.19+g*.3+vec2(-t*1.4,t*1.9)).g,c=texture2D(uRuido,p*.47+g*.5+vec2(t*3.,-t)).b;
      float a2=texture2D(uRuido,p*.071+g*.16+vec2(t*1.2,0.)+normalize(uFendaDir.xz+1e-4)*.035).r;
      float n=a*.55+b*.3+c*.15,perto=.5-.5*dot(az,normalize(uFendaDir.xz+1e-4));
      cob=smoothstep(0.,.55,uTemp*2.35-.75*perto-(1.-n)*.95);
      float dobra=smoothstep(.36,.66,n),rel=clamp(.5+(a-a2)*3.2+(b-.5)*.9,0.,1.);
      vec3 k=mix(vec3(.010,.004,.050),vec3(.17,.022,.50),dobra*rel);k+=vec3(.0,.12,.55)*pow(rel*dobra,3.)*1.1;
      k*=.55+.75*smoothstep(0.,.5,y);k=mix(k,uNevoa*.95,exp(-y*11.)*.85);
      k+=uFlash*(.10+.95*dobra*rel*rel)*(.45+.55*smoothstep(-.3,.9,dot(d,uFendaDir)));return mix(o+uFlash*.12,k,cob);}

    float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    void main(){vec3 d=normalize(vD);vec2 w=(texture2D(uRuido,d.xz*1.3+uTempo*.0013).rg-.5)*.012*(1.-uAmb);
      vec4 c=lerCeu(normalize(d+vec3(w.x,w.y*.6,w.y)));vec3 o=c.rgb;
      float ang=acos(clamp(dot(d,uSolDir),-1.,1.));float disco=smoothstep(uRaio,uRaio*.9,ang);
      if(uAmb>.5){o+=uDiscoCor*disco*.12;o=mix(vec3(dot(o,vec3(.3,.5,.2)))*uTom,o,.5)*1.25;o=mix(o,uChao,(1.-smoothstep(-.12,.02,d.y)));}
      else{ float cob=0.;vec3 dc=uDiscoCor; if(uLua>.5){vec3 t=(d-uSolDir)/uRaio;float m=texture2D(uRuido,t.xy*.09+.3).r;dc*=.55+.75*smoothstep(.35,.62,m);dc*=(1.-smoothstep(.55,1.05,length(t)*.75));}
        o=mix(o,dc,disco*(1.-c.a*.75)*smoothstep(-.005,.01,d.y));
        if(uEstrelas>.01&&d.y>0.){vec3 g=d*150.,ig=floor(g);float s=h3(ig);if(s>.985-.012*max(uEstrelas-1.,0.)){vec3 f=fract(g)-.5;float b=1.-smoothstep(0.,.2+.2*fract(s*317.),length(f));o+=vec3(.85,.95,1.)*b*b*(1.-c.a)*uEstrelas*(.5+1.6*fract(s*91.))*(.75+.25*sin(uTempo*2.+s*900.))*smoothstep(.03,.3,d.y);}}
        if(uTemp>0.)o=temporal(d,o,cob);else o+=uFlash*.12;
        // claridade da fenda no céu em volta dela
        if(uRacha>0.){float fd=max(dot(d,uFendaDir),0.);float nf=.65+.7*texture2D(uRuido,d.xz/(max(d.y,0.)+.2)*.11+uTempo*.006).r;o+=uRacha*nf*(vec3(.13,.004,.50)*pow(fd,9.)*.42+vec3(.01,.07,.42)*pow(fd,60.)*.4)*smoothstep(-.03,.06,d.y);} }
      gl_FragColor=vec4(o,1.);}`,
  });
  const domo = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat); domo.frustumCulled = false; domo.renderOrder = 50; /* por último entre os opacos: só pinta onde sobrou céu */ espelha(domo); cena.add(domo);
  const pm = new THREE.PMREMGenerator(renderer), cenaE = new THREE.Scene(); const cache = {};

  return {
    domo,
    hora(nome) {
      const p = HORAS[nome];
      UC.uDiscoCor.value.copy(p.discoCor).multiplyScalar(p.discoF); UC.uRaio.value = p.raio; UC.uEstrelas.value = p.estrelas; UC.uLua.value = p.estrelas > 1 ? 1 : 0;
      UC.uTom.value.setRGB(...p.tom); UC.uChao.value.copy(p.chao).multiplyScalar(p.chaoF); U.uSolDir.value.copy(p.disco); U.uSolCor.value.copy(p.luzCor).multiplyScalar(p.luzF); U.uNevoa.value.copy(p.nevoa).multiplyScalar(p.nevoaF); U.uNevoaD.value = p.nevoaD; U.uBaixa.value = p.baixa; U.uMolhado.value = p.molhado;
      if (!cache[nome]) {
        const rt = new THREE.WebGLRenderTarget(2048, 512, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping });
        for (const k in assa.uniforms) assa.uniforms[k].value = p[k];
        const antes = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(cenaQ, cam); renderer.setRenderTarget(antes);
        U.uCeu.value = rt.texture; UC.uAmb.value = 1; const pai = domo.parent; cenaE.add(domo); const env = pm.fromScene(cenaE, 0, .1, 10); pai.add(domo); UC.uAmb.value = 0;
        cache[nome] = { rt, env };
      }
      U.uCeu.value = cache[nome].rt.texture; cena.environment = cache[nome].env.texture; return p;
    },
  };
}
