// Faróis: duas lâmpadas que iluminam de verdade (uma SpotLight com facho desenhado no shader), feixe volumétrico marchado,
// clarões nas lâmpadas e fachos baratos instanciados para o resto do trânsito.
import * as THREE from 'three';
import { U, ESPELHAVEL } from './util.js';
import { CELULAR, MAXIMO } from '../aparelho.js';

// Facho baixo de farol, calculado em qualquer material: dois lóbulos, corte na altura do peito e um resto de luz acima.
// O cone estreito (coneCos > .5) é farol; o largo é poste. Raio de sombra negativo = sombra desligada sem recompilar.
// O chão recebe a luz rasante e precisa de muita; gente, carro e parede recebem de frente e por isso levam bem menos.
export function remendaLuzes() {
  const C = THREE.ShaderChunk; if (C.lights_pars_begin.includes('facho(')) return;
  C.lights_pars_begin = C.lights_pars_begin.replace('void getSpotLightInfo(', `float facho(vec3 L,vec3 F){
    vec3 Up=viewMatrix[1].xyz,Rt=normalize(cross(Up,F));float k=max(dot(L,F),.05),x=dot(L,Rt)/k,y=dot(L,Up)/k;
    float lob=exp(-(x-.17)*(x-.17)*22.676)+exp(-(x+.17)*(x+.17)*22.676);
    float corte=mix(.07,1.,(1.-smoothstep(-.015,.05,y-.03*smoothstep(-.02,.1,-x))));
    return (lob*.95+.34*exp(-x*x*1.5))*corte*mix(.035,1.,exp(min(y,0.)*4.6)); }
  void getSpotLightInfo(`).replace('if ( spotAttenuation > 0.0 ) {', 'if(spotLight.color.r<=0.)spotAttenuation=0.;if(spotLight.coneCos>.5&&spotAttenuation>0.){float alt=dot(geometryPosition-viewMatrix[3].xyz,viewMatrix[1].xyz);spotAttenuation*=facho(-light.direction,-spotLight.direction)*mix(1.,.085*clamp(length(lVector)/7.,.3,1.),smoothstep(.07,.3,alt));}\n\t\tif ( spotAttenuation > 0.0 ) {');
  // Luz apagada, fora do alcance ou batendo por trás não paga conta de brilho nem leitura de sombra (o resultado já era zero).
  // Só quem define SO_DE_FRENTE (a cidade) corta pelas costas: a pele do modo Máximo deixa a luz atravessar.
  C.lights_pars_begin = `#if defined( SO_DE_FRENTE ) && !defined( USE_CLEARCOAT )
    #define LUZ_VALE(L,N) (L.visible&&dot(N,L.direction)>0.)
  #else
    #define LUZ_VALE(L,N) (L.visible)
  #endif\n` + C.lights_pars_begin;
  C.lights_fragment_begin = C.lights_fragment_begin.replace(/(#if defined\( USE_SHADOWMAP \) && \( UNROLLED_LOOP_INDEX < NUM_\w+_LIGHT_SHADOWS \)[\s\S]*?)(RE_Direct\( directLight,[^;]*;)/g, 'if(LUZ_VALE(directLight,geometryNormal)){\n\t\t$1$2\n\t\t}');
  // trava: nenhum material pode gravar NaN/infinito no alvo HDR (na GPU da Apple um pixel assim vira um borrão branco no bloom)
  C.opaque_fragment = 'outgoingLight=vec3(outgoingLight.r>0.?min(outgoingLight.r,120.):0.,outgoingLight.g>0.?min(outgoingLight.g,120.):0.,outgoingLight.b>0.?min(outgoingLight.b,120.):0.);\n' + C.opaque_fragment;
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace('float shadow = 1.0;', 'float shadow = 1.0; if(shadowRadius<0.)return 1.;');
}

const MAXC = 24, COR = new THREE.Color('#ffe9c4');
export function criarFarois(cena, colisores) {
  const luz = new THREE.SpotLight(COR, 0, 62, .95, .35, 1.15); luz.castShadow = !CELULAR; luz.shadow.mapSize.set(1024, 1024); luz.shadow.camera.near = .5; luz.shadow.bias = -.0012; luz.shadow.normalBias = .03; luz.shadow.autoUpdate = false; luz.shadow.radius = -1; cena.add(luz, luz.target); luz.layers.enable(ESPELHAVEL);

  // ---------- feixe volumétrico do carro dela ----------
  const LX = 8, LY = 3.6, LZ = 30, un = { ...U, uCam: { value: new THREE.Vector3() }, uSep: { value: .6 }, uAl: { value: .65 }, uF: { value: new THREE.Vector2() }, uAlc: { value: new THREE.Vector3(30, 30, 30) }, uN: { value: 14 }, uFim: { value: 30 }, uDens: { value: 1 } };
  // A cunha onde a luz chega (o resto da caixa era marchado à toa); os passos ficam só ali dentro, e o número segue o comprimento do trecho.
  const PM = 14, frag = /* glsl */`#define PASSOS_M 1.
varying vec3 vP;uniform vec3 uCam,uAlc;uniform float uSep,uAl,uTempo,uDens,uFim;uniform vec2 uF;uniform int uN;uniform sampler2D uRuido;uniform mat4 modelMatrix;
    float lamp(vec3 p,float x){vec3 q=p-vec3(x,uAl,0.);float z=max(q.z,0.),r=.11+z*.135,ry=.09+z*.07;q.x-=sign(x)*z*.035;q.y+=z*.012;
      float a=exp(-(q.x*q.x/(r*r)+q.y*q.y/(ry*ry))*1.25);return a*(1./(.95+z*.17)+.03)*smoothstep(-.05,.3,q.z);}
    // recorta o raio por um plano: só marcha dentro da cunha em que existe luz
    void corta(float n,float d,inout float t0,inout float t1){if(abs(d)<1e-5){if(n<0.)t1=-1.;return;}float t=n/d;if(d>0.)t1=min(t1,t);else t0=max(t0,t);}
    void main(){vec3 rd=normalize(vP-uCam),inv=1./(rd+1e-5),lo=vec3(${-LX}.,0.02,0.),hi=vec3(${LX}.,${LY},uFim);
      vec3 a=(lo-uCam)*inv,b=(hi-uCam)*inv,mn=min(a,b),mx=max(a,b);float t0=max(max(mn.x,mn.y),max(mn.z,.25)),t1=min(mx.x,min(mx.y,mx.z));
      float ab=uSep+.26+.29*uCam.z,cb=rd.z*.29;corta(ab-uCam.x,rd.x-cb,t0,t1);corta(ab+uCam.x,-rd.x-cb,t0,t1);corta(uAl+.2+.128*uCam.z-uCam.y,rd.y-.128*rd.z,t0,t1);if(t1<=t0)discard;
      float n=clamp(ceil((t1-t0)*PASSOS_M),4.,float(uN)),dt=(t1-t0)/n,j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.;
      for(int i=0;i<${MAXIMO ? PM : 16};i++){if(float(i)>=n)break;float t=t0+(float(i)+j)*dt;vec3 p=uCam+rd*t;
        float k=clamp(p.x/max(p.z*.32,.6),-1.,1.),lim=k<0.?mix(uAlc.y,uAlc.x,-k):mix(uAlc.y,uAlc.z,k);
        float d=lamp(p,-uSep)*uF.x+lamp(p,uSep)*uF.y;if(d<.002)continue;
        vec3 w=(modelMatrix*vec4(p,1.)).xyz;float r1=texture2D(uRuido,vec2(w.x*.075+w.y*.06+uTempo*.018,w.z*.075-w.y*.11-uTempo*.011)).r,r2=texture2D(uRuido,vec2(w.x*.31-uTempo*.05,w.z*.31+w.y*.42)).g;
        d*=.22+2.1*smoothstep(.3,.75,r1*.62+r2*.42);
        d*=(1.-smoothstep(lim*.72,max(lim,.01),p.z))*smoothstep(0.,.3,p.y)*smoothstep(.2,2.4,t);s+=d;}
      // poeira espalha a luz para a frente: contra a câmera brilha muito mais
      float fase=.27+.5*pow(max(-rd.z,0.),4.);
      float v=1.-exp(-s*dt*uDens*fase*.55);gl_FragColor=vec4(vec3(1.,.80,.52)*v*mix(.62,.34,smoothstep(.2,.95,-rd.z)),1.);}`;
  const geo = new THREE.BoxGeometry(2, 1, 1, 1, 1, 10).translate(0, .5, .5), vert = `varying vec3 vP;uniform float uSep,uAl,uFim;void main(){float z=position.z*uFim;vP=vec3(position.x*min(${LX}.,uSep+.26+.29*z),position.y*min(${LY},uAl+.2+.128*z),z);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
  const mat = lado => new THREE.ShaderMaterial({ uniforms: un, vertexShader: vert, fragmentShader: frag.replace('uniform mat4 modelMatrix;', 'uniform mat4 uMundo;').replace('modelMatrix*', 'uMundo*'), transparent: true, depthWrite: false, depthTest: lado === THREE.FrontSide, side: lado, blending: THREE.AdditiveBlending });
  un.uMundo = { value: new THREE.Matrix4() };
  const fora = new THREE.Mesh(geo, mat(THREE.FrontSide)), dentro = new THREE.Mesh(geo, mat(THREE.BackSide)); [fora, dentro].forEach(m => { m.renderOrder = 6; m.frustumCulled = false; m.visible = false; cena.add(m); });

  // ---------- clarões: pontos orientados (farol, lanterna) ----------
  const NP = MAXC * 4 + 2, gp = new THREE.BufferGeometry(), at = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(NP * k), k).setUsage(THREE.DynamicDrawUsage); gp.setAttribute(n, a); return a; }, P = at('position', 3), D = at('dir', 2), C = at('cor', 4);
  const mp = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U },
    vertexShader: `attribute vec2 dir;attribute vec4 cor;varying vec3 vC;varying float vF;uniform float uAltura;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_Position.z-=.0012*gl_Position.w;
      vec3 v=normalize((viewMatrix*vec4(position,1.)).xyz);vec3 d=(viewMatrix*vec4(dir.x,0.,dir.y,0.)).xyz;float f=max(dot(d,-v),0.);vF=pow(f,3.);float dist=-p.z;
      vC=cor.rgb*(.02+vF)*step(.0,f)*exp(-dist*.0035);float s=cor.a*(.35+.9*vF)*uAltura*projectionMatrix[1][1]*.5/max(dist,1.5);gl_PointSize=clamp(s,2.,uAltura*.42);if(cor.a<=0.||f<=.01)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: 'varying vec3 vC;varying float vF;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);float h=pow(max(1.-r,0.),3.)*.55+(1.-smoothstep(.0,.10,r))*4.;float risco=exp(-abs(p.y)*46.)*pow(max(1.-abs(p.x),0.),2.)*1.1+exp(-abs(p.x)*60.)*pow(max(1.-abs(p.y)*1.8,0.),2.)*.35;gl_FragColor=vec4(vC*(h+risco*vF),1.);}' });
  const pontos = new THREE.Points(gp, mp); pontos.frustumCulled = false; pontos.renderOrder = 7; pontos.visible = false; pontos.layers.enable(ESPELHAVEL); cena.add(pontos);

  // ---------- trânsito: feixes ocos e luz no chão, uma chamada cada ----------
  const cone = (x) => { const g = new THREE.CylinderGeometry(.09, 1.5, 11, 12, 1, true); g.translate(0, -5.5, 0); g.rotateX(-Math.PI / 2 + .035); g.translate(x, .66, 2.15); return g; };
  const junta = (a, b) => { const g = new THREE.BufferGeometry(), n = a.attributes.position.count; for (const k of ['position', 'normal', 'uv']) { const A = a.attributes[k], B = b.attributes[k], v = new Float32Array(A.array.length * 2); v.set(A.array); v.set(B.array, A.array.length); g.setAttribute(k, new THREE.BufferAttribute(v, A.itemSize)); } g.setIndex([...a.index.array, ...[...b.index.array].map(i => i + n)]); return g; };
  const feixes = new THREE.InstancedMesh(junta(cone(-.62), cone(.62)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...U },
    vertexShader: 'varying float vY;varying vec3 vN,vV,vW;void main(){vY=uv.y;vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;vec4 m=viewMatrix*w;vN=mat3(viewMatrix)*mat3(instanceMatrix)*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'varying float vY;varying vec3 vN,vV,vW;uniform sampler2D uRuido;uniform float uTempo,uNoite;void main(){float f=abs(dot(normalize(vN),normalize(vV))),d=length(vV);float n=texture2D(uRuido,vW.xz*.12+vec2(vW.y*.2+uTempo*.03,uTempo*.02)).r;float a=pow(clamp(f,0.,1.),1.9)*pow(clamp(vY,0.,1.),2.4)*(.25+1.3*smoothstep(.3,.7,n))*smoothstep(1.,5.,d)*smoothstep(0.,.3,vW.y);gl_FragColor=vec4(vec3(1.,.85,.6)*a*.3*uNoite*exp(-d*.01),1.);}' }), MAXC);
  const chao = new THREE.InstancedMesh(new THREE.PlaneGeometry(7, 20).rotateX(-Math.PI / 2).translate(0, .1, 4), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: { ...U },
    vertexShader: 'varying vec2 q;varying float fr;void main(){q=position.xz;fr=step(.9,instanceMatrix[1][1]);gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 q;varying float fr;uniform float uNoite;void main(){float z=q.y-2.2;float w=.5+max(z,0.)*.13;float a=(exp(-(q.x-.6)*(q.x-.6)/(w*w))+exp(-(q.x+.6)*(q.x+.6)/(w*w)))*smoothstep(0.,2.4,z)*(1.-smoothstep(3.,11.8,z));a*=(1.-smoothstep(2.4,3.5,abs(q.x)));float t=exp(-(q.x*q.x*.5+(q.y+3.2)*(q.y+3.2)*.5625))*smoothstep(-6.,-4.8,q.y);gl_FragColor=vec4((vec3(1.,.84,.58)*a*5.*fr+vec3(1.,.06,.04)*t*mix(1.25,1.6,fr))*uNoite,1.);}' }), MAXC + 1);
  [feixes, chao].forEach((m, i) => { m.frustumCulled = false; m.count = 0; m.renderOrder = i ? 1.6 : 6; cena.add(m); });

  // Até onde o feixe vai antes de bater num prédio
  function alcance(x, z, dx, dz) { let m = LZ; for (const c of colisores) { const ix = 1 / (dx || 1e-6), iz = 1 / (dz || 1e-6), a = (c.x0 - x) * ix, b = (c.x1 - x) * ix, e = (c.z0 - z) * iz, f = (c.z1 - z) * iz, t0 = Math.max(Math.min(a, b), Math.min(e, f)), t1 = Math.min(Math.max(a, b), Math.max(e, f)); if (t1 > 0 && t0 < t1 && t0 > -.5 && t0 < m) m = Math.max(t0, .1); } return m; }
  const T = new THREE.Object3D(), c = new THREE.Color(), inv = new THREE.Matrix4(); let lampadas = [], nT = 0, forca = 0;
  const ponto = (i, x, y, z, dx, dz, r, g, b, tam) => { P.setXYZ(i, x, y, z); D.setXY(i, dx, dz); C.setXYZW(i, r, g, b, tam); };

  return {
    luz,
    qualidade(q) { un.uN.value = MAXIMO ? PM : CELULAR ? [5, 8, 8][q] : [7, 12, 16][q]; const s = q === 2; luz.shadow.radius = s ? 1 : -1; },
    clima(d) { un.uDens.value = d; },
    farois(lista) { lampadas = lista || []; },
    transito(lista) {
      nT = 0; if (!lista || U.uNoite.value < .3) { feixes.count = 0; for (let i = 2; i < NP; i++) C.setW(i, 0); return; }
      for (const o of lista) { if (nT >= MAXC) break; const s = Math.sin(o.h), k = Math.cos(o.h), i = 2 + nT * 4; T.position.set(o.x, 0, o.z); T.rotation.y = o.h; T.updateMatrix(); feixes.setMatrixAt(nT, T.matrix); chao.setMatrixAt(nT, T.matrix);
        for (const [q, l] of [[0, -.62], [1, .62]]) { ponto(i + q, o.x + s * 2.16 + k * l, .66, o.z + k * 2.16 - s * l, s, k, 1.7, 1.45, 1.05, 2); ponto(i + 2 + q, o.x - s * 2.14 + k * l, .74, o.z - k * 2.14 - s * l, -s, -k, 2.6, .12, .08, 1.5); } nT++; }
      feixes.count = nT; for (let i = 2 + nT * 4; i < NP; i++) C.setW(i, 0); feixes.instanceMatrix.needsUpdate = chao.instanceMatrix.needsUpdate = true;
    },
    anima(camera) {
      const [a, b] = lampadas, f = a ? Math.max(a.forca ?? 1, b?.forca ?? 0) : 0; forca = f; const aceso = f > .01; luz.intensity = aceso ? 1150 * f : 0;
      for (let i = 0; i < 2; i++) { const l = lampadas[i], q = l ? l.forca ?? 1 : 0; q > .01 ? ponto(i, l.x + l.dx * .06, l.y, l.z + l.dz * .06, l.dx, l.dz, 2.6 * q, 2.25 * q, 1.6 * q, 2.6) : C.setW(i, 0); }
      pontos.visible = aceso || nT > 0; P.needsUpdate = D.needsUpdate = C.needsUpdate = true; fora.visible = dentro.visible = false;
      chao.count = nT; if (!aceso) return;
      const B = b || a, mx = (a.x + B.x) / 2, mz = (a.z + B.z) / 2, y = (a.y + B.y) / 2, n = Math.hypot(a.dx, a.dz) || 1, dx = a.dx / n, dz = a.dz / n;
      // luz um pouco acima das lâmpadas para o chão não ficar rasante demais
      luz.position.set(mx + dx * .15, y + 1.05, mz + dz * .15); luz.target.position.set(mx + dx * 20, y + 1.05 - 1.1, mz + dz * 20); luz.target.updateMatrixWorld(); luz.updateMatrixWorld();
      const M = un.uMundo.value.makeRotationY(Math.atan2(dx, dz)).setPosition(mx, 0, mz); for (const m of [fora, dentro]) { m.matrixAutoUpdate = false; m.matrix.copy(M); m.matrixWorldNeedsUpdate = true; }
      T.position.set(mx - dx * 2.15, 0, mz - dz * 2.15); T.rotation.y = Math.atan2(dx, dz); T.scale.y = .5; T.updateMatrix(); T.scale.y = 1; chao.setMatrixAt(nT, T.matrix); chao.count = nT + 1; chao.instanceMatrix.needsUpdate = true;
      un.uCam.value.copy(camera.position).applyMatrix4(inv.copy(M).invert()); un.uSep.value = Math.hypot(a.x - B.x, a.z - B.z) / 2; un.uAl.value = y;
      const lado = (a.x - mx) * dz - (a.z - mz) * dx > 0; un.uF.value.set(lado ? B.forca ?? 1 : a.forca ?? 1, lado ? a.forca ?? 1 : B.forca ?? 1);
      const g = (s) => { const X = dx + s * .3 * dz, Z = dz - s * .3 * dx, k = Math.hypot(X, Z); return alcance(mx, mz, X / k, Z / k) / k; }; un.uAlc.value.set(g(-1), g(0), g(1)); un.uFim.value = Math.max(.3, Math.min(LZ, Math.max(un.uAlc.value.x, un.uAlc.value.y, un.uAlc.value.z)));
      const q = un.uCam.value, D0 = .3, in_ = Math.abs(q.x) < LX + D0 && q.y < LY + D0 && q.z > -D0 && q.z < LZ + D0; (in_ ? dentro : fora).visible = true;
    },
  };
}
