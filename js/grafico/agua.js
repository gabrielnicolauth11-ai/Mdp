// Rio Negro: água escura com normal maps animados, fresnel, caminho de sol, espuma na areia e reflexo planar em baixa resolução.
import * as THREE from 'three';
import { U, GLSL_CEU, ESPELHAVEL } from './util.js';
import { aguaNormal } from './texturas.js';

export const NIVEL = -0.25, PLANO = 0; // o espelho fica no nível da rua: serve para o rio e para o asfalto molhado
export function criarAgua(cena) {
  const g = new THREE.PlaneGeometry(2700, 760, 1, 1); g.rotateX(-Math.PI / 2); g.translate(0, NIVEL, -143 - 380);
  const u = { ...U, uNormal: { value: aguaNormal() }, uFundo: { value: new THREE.Color() }, uRaso: { value: new THREE.Color() }, uBarro: { value: new THREE.Color() } };
  const mat = new THREE.ShaderMaterial({
    transparent: true, uniforms: u,
    vertexShader: 'varying vec3 vM;varying vec4 vR;uniform mat4 uMatriz;void main(){vec4 m=modelMatrix*vec4(position,1.);vM=m.xyz;vR=uMatriz*m;gl_Position=projectionMatrix*viewMatrix*m;}',
    fragmentShader: /* glsl */`varying vec3 vM;varying vec4 vR;uniform sampler2D uNormal,uEspelho,uRuido;uniform float uTempo,uTem,uNevoaD,uNoite,uBaixa;uniform vec3 uSolDir,uSolCor,uFundo,uRaso,uBarro,uNevoa;${GLSL_CEU}
    void main(){
      vec3 V=cameraPosition-vM;float dist=length(V);V/=max(dist,.001);vec2 p=vM.xz;float t=uTempo;
      vec3 a=texture2D(uNormal,p*.052+vec2(.018,.026)*t).xyz*2.-1.,b=texture2D(uNormal,p*.021+vec2(-.011,.009)*t).xyz*2.-1.,c=texture2D(uNormal,p*.17+vec2(.05,-.03)*t).xyz*2.-1.;
      float longe=1./(1.+dist*.012);vec3 mi=texture2D(uNormal,p*.61+vec2(-.09,.07)*t).xyz*2.-1.;float perto=1./(1.+dist*dist*.006);vec2 s=(a.xy*.5+b.xy*.75+c.xy*.42*longe+mi.xy*.4*perto)*mix(.32,1.,longe);
      // Encontro das Águas: distância (com sinal) até a linha onde o Negro (d<0) encosta no Solimões (d>0), com dedos e redemoinhos
      float u0=p.y+262.,xb=190.+(u0>0.?.92*u0:.27*u0);float r1=texture2D(uRuido,p*.0046+vec2(t*.0012,0.)).r-.5,r2=texture2D(uRuido,p*.021+vec2(-t*.003,t*.002)).g-.5,r3=texture2D(uRuido,p*.085+vec2(t*.008,-t*.006)).r-.5;
      float d=(p.x-xb)*.82+r1*46.+r2*17.+r3*4.;float sol=smoothstep(-.55-dist*.004,.55+dist*.004,d);
      vec3 N=normalize(vec3(s.x*.34,1.,s.y*.34));
      float prof=(-145.2+(texture2D(uRuido,vec2(p.x*.006,.3)).r-.5)*5.+sin(t*.55+p.x*.045)*.55)-p.y;
      float F=.02+.98*pow(clamp(1.-dot(N,V),0.,1.),5.);F=min(F*mix(.82,1.25,uNoite),.72)*mix(1.,.36,sol);
      vec3 R=reflect(-V,N);R.y=abs(R.y)+.01;vec3 refl=lerCeu(normalize(R)).rgb;
      vec2 ruv=vR.xy/max(vR.w,.001)+s*vec2(.045,.075)*min(1.,20./dist+.35);float al3=.012+.03*uNoite;vec4 e=texture2D(uEspelho,clamp(ruv,.002,.998))*.4+texture2D(uEspelho,clamp(ruv+vec2(0.,al3),.002,.998))*.3+texture2D(uEspelho,clamp(ruv-vec2(0.,al3),.002,.998))*.3;
      refl=mix(refl,e.rgb,uTem*smoothstep(.0,.1,ruv.x)*(1.-smoothstep(.9,1.,ruv.x))*(1.-smoothstep(.96,1.,ruv.y)));
      vec3 cor=mix(uRaso,uFundo,smoothstep(0.,9.,prof))*(.35+.65*max(uSolDir.y,.25));
      // água barrenta: opaca, clara, com nuvens de sedimento
      float nuv=texture2D(uRuido,p*.013+vec2(t*.004,t*.002)).r*.6+texture2D(uRuido,p*.06+r2*.4).g*.4;vec3 bar=uBarro*(.62+.8*nuv)*(.86+.5*clamp(s.x*uSolDir.x+s.y*uSolDir.z,-.6,.6));cor=mix(cor,bar,sol);
      cor=mix(cor,refl,F);
      vec3 H=normalize(uSolDir+V);float nh=max(dot(N,H),0.);
      float cint=pow(clamp(nh,0.,1.),900.)*9.+pow(clamp(nh,0.,1.),160.)*.7;cor+=uSolCor*cint*(1.-uNoite*.35)*mix(1.,.45,sol);
      float n=texture2D(uRuido,p*.09+vec2(t*.012,-t*.02)).r,n2=texture2D(uRuido,p*.31-vec2(t*.03,0.)).b;
      float on=fract(prof*.23+t*.11+n*.5);float esp=smoothstep(.72,.97,on)*(1.-smoothstep(.4,6.5,prof))*smoothstep(.34,.6,n2+n*.3);esp=max(esp,(1.-smoothstep(.05,.75,prof))*smoothstep(.3,.55,n2+.12));
      vec3 luzE=(uSolCor*.13+uNevoa*.5+.02);
      // linha viva de espuma na divisa: cordão grosso, fiapos dos dois lados e bolhas
      float ad=abs(d+r3*2.),e1=texture2D(uRuido,p*.22+vec2(t*.02,t*.013)).b,e2=texture2D(uRuido,p*.72-vec2(t*.03,0.)).b;float lg=1.+dist*.022,cord=exp(-ad*ad*2.6/(lg*lg))*smoothstep(.40,.60,e1*.6+e2*.45);
      float fi=(1.-smoothstep(.0,.09,abs(fract(d*.17+r3*1.6+e1*.35)-.5)))*exp(-ad*.17)*smoothstep(.45,.62,e2*.6+e1*.42);float lin=clamp(cord*1.25+fi*.8,0.,1.);
      esp=max(esp,lin);cor=mix(cor,luzE,clamp(esp,0.,1.)*.85);
      float f=1.-exp(-uNevoaD*uNevoaD*dist*dist*.9-uBaixa*.0036*dist*(.55+.9*texture2D(uRuido,p*.008+vec2(t*.004,0.)).r));cor=mix(cor,uNevoa,f*.9);
      float al=smoothstep(-.12,.35,prof)*mix(.6,1.,smoothstep(0.,4.5,prof));gl_FragColor=vec4(cor,al);}`,
  });
  const malha = new THREE.Mesh(g, mat); malha.renderOrder = 2; malha.frustumCulled = false; cena.add(malha);

  const cam = new THREE.PerspectiveCamera(); cam.layers.set(ESPELHAVEL); let rt = null, rb = null, quadro = 0;
  // borrão vertical do reflexo, feito uma vez por espelho: o asfalto lê pronto, liso e sem chuvisco
  const borra = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D t;void main(){vec3 c=vec3(0.);float s=0.;for(int i=-7;i<=7;i++){float k=float(i)/7.,w=exp(-k*k*2.6);vec3 q=texture2D(t,vec2(v.x,clamp(v.y+k*.13,.002,.998))).rgb;c+=vec3(q.r>0.?min(q.r,8.):0.,q.g>0.?min(q.g,8.):0.,q.b>0.?min(q.b,8.):0.)*w;s+=w;}gl_FragColor=vec4(c/s,1.);}' })), cenaB = new THREE.Scene(), camB = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); borra.frustumCulled = false; cenaB.add(borra);
  const vis = new THREE.Frustum(), caixa = new THREE.Box3(new THREE.Vector3(-400, -1, -600), new THREE.Vector3(400, 0, -146)), PV = new THREE.Matrix4();
  const plano = new THREE.Plane(), cl = new THREE.Vector4(), Q = new THREE.Vector4(), alvo = new THREE.Vector3(), dir = new THREE.Vector3(), BIAS = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  return {
    malha, u, passo: 2, visivel: true, longe: [], // no meio da cidade, o que está do outro lado do rio não entra no espelho
    tamanho(w, h) { if (rt && rt.width === w && rt.height === h) return; rt?.dispose(); rb?.dispose(); rb = w ? new THREE.WebGLRenderTarget(w, Math.max(8, h / 3 | 0), { type: THREE.HalfFloatType, depthBuffer: false }) : null; u.uEspelhoB.value = rb ? rb.texture : null; rt = w ? new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }) : null; u.uEspelho.value = rt ? rt.texture : null; if (!rt) u.uTem.value = 0; quadro = 0; },
    cor(p) { u.uFundo.value.copy(p.agua); u.uRaso.value.copy(p.aguaRaso); u.uBarro.value.set('#ad7238').multiply(new THREE.Color().copy(p.luzCor).lerp(new THREE.Color('#ffffff'), .6).multiplyScalar(p.luzF * .2 * Math.max(p.luz.y, .4)).add(new THREE.Color().copy(p.nevoa).lerp(new THREE.Color('#ffffff'), p.noite >= 1 ? 0 : .5).multiplyScalar(p.nevoaF * (p.noite >= 1 ? .55 : .42))).addScalar(p.noite >= 1 ? .1 : .12)); quadro = 0; },
    // Espelha a câmera no plano da água e desenha só a camada refletível
    reflete(renderer, camera, dt) {
      PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); vis.setFromProjectionMatrix(PV); this.visivel = malha.visible = vis.intersectsBox(caixa);
      const quer = rt && camera.position.y > PLANO + .05 && (U.uMolhado.value > .6 || this.visivel && camera.position.z < 10); if (rt) u.uTem.value = THREE.MathUtils.clamp(u.uTem.value + (quer ? dt : -dt) * 2.5, 0, 1); if (!quer || quadro++ % this.passo) return;
      const P = camera.position; camera.getWorldDirection(dir); cam.position.set(P.x, 2 * PLANO - P.y, P.z); alvo.set(P.x + dir.x, 2 * PLANO - (P.y + dir.y), P.z + dir.z); cam.up.set(0, 1, 0); cam.lookAt(alvo); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      cam.projectionMatrix.copy(camera.projectionMatrix); u.uMatriz.value.copy(BIAS).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      plano.setComponents(0, 1, 0, -PLANO + .02).applyMatrix4(cam.matrixWorldInverse); cl.set(plano.normal.x, plano.normal.y, plano.normal.z, plano.constant); const m = cam.projectionMatrix.elements;
      Q.set((Math.sign(cl.x) + m[8]) / m[0], (Math.sign(cl.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]); cl.multiplyScalar(2 / cl.dot(Q)); m[2] = cl.x; m[6] = cl.y; m[10] = cl.z + 1; m[14] = cl.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const some = (camera.position.z > -62 ? this.longe : []).concat(this.soBonito || []).filter(o => o.visible); some.forEach(o => { o.visible = false; }); malha.visible = false; renderer.setRenderTarget(rt); renderer.render(cena, cam); borra.material.uniforms.t.value = rt.texture; renderer.setRenderTarget(rb); renderer.render(cenaB, camB); malha.visible = true; some.forEach(o => { o.visible = true; });
    },
  };
}
