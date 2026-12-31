// Rio Negro: água escura com normal maps animados, fresnel, caminho de sol, espuma na areia e reflexo planar em baixa resolução.
import * as THREE from 'three';
import { U, GLSL_CEU, ESPELHAVEL, hdrLeve, soltaProf } from './util.js';
import { aguaNormal } from './texturas.js';

export const NIVEL = -0.25, PLANO = 0; // o espelho fica no nível da rua: serve para o rio e para o asfalto molhado
export function criarAgua(cena) {
  const g = new THREE.PlaneGeometry(2700, 760, 1, 1); g.rotateX(-Math.PI / 2); g.translate(0, NIVEL, -143 - 380);
  const u = { ...U, uNormal: { value: aguaNormal() }, uFundo: { value: new THREE.Color() }, uRaso: { value: new THREE.Color() }, uBarro: { value: new THREE.Color() } };
  const mat = new THREE.ShaderMaterial({
    transparent: true, uniforms: u,
    vertexShader: 'varying vec3 vM;varying vec4 vR;uniform mat4 uMatriz;void main(){vec4 m=modelMatrix*vec4(position,1.);vM=m.xyz;vR=uMatriz*m;gl_Position=projectionMatrix*viewMatrix*m;}',
    fragmentShader: /* glsl */`varying vec3 vM;varying vec4 vR;uniform sampler2D uNormal,uEspelho,uRuido;uniform float uTempo,uTem,uNevoaD,uNoite,uBaixa,uTemp,uRacha,uJetV;uniform vec4 uJet;uniform vec3 uSolDir,uSolCor,uFundo,uRaso,uBarro,uNevoa,uFlash,uFendaDir,uLab;float hA(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}${GLSL_CEU}
    void main(){
      vec3 V=cameraPosition-vM;float dist=length(V);V/=max(dist,.001);vec2 p=vM.xz;float t=uTempo;
      vec3 a=texture2D(uNormal,p*.052+vec2(.018,.026)*t).xyz*2.-1.,b=texture2D(uNormal,p*.021+vec2(-.011,.009)*t).xyz*2.-1.,c=vec3(0.);
      if(dist<170.)c=texture2D(uNormal,p*.17+vec2(.05,-.03)*t).xyz*2.-1.;
      float longe=1./(1.+dist*.012);vec3 mi=vec3(0.);float perto=max(1./(1.+dist*dist*.006)-.02,0.)*1.0204;if(perto>0.)mi=texture2D(uNormal,p*.61+vec2(-.09,.07)*t).xyz*2.-1.;vec2 s=(a.xy*.5+b.xy*.75+c.xy*.42*longe+mi.xy*.4*perto)*mix(.32,1.,longe);
      if(uTemp>0.){ // temporal: marola curta e cruzada, e os anéis da chuva perto da câmera
        vec3 o1=texture2D(uNormal,p*.036+vec2(-.05,.075)*t).xyz*2.-1.,o2=dist<150.?texture2D(uNormal,p*.11+vec2(.10,.06)*t).xyz*2.-1.:vec3(0.);s=mix(s,s*1.25+(o1.xy*.95+o2.xy*.75*longe)*mix(.45,1.,longe),uTemp);
        if(dist<34.)for(int i=0;i<2;i++){vec2 g=p*(1.15+float(i)*.7)+float(i)*7.3,ig=floor(g);float h=hA(ig),te=t*1.7+h*9.,f=fract(te);vec2 q=fract(g)-.5-(vec2(hA(ig+floor(te)),hA(ig-floor(te)+3.))-.5)*.5;float r=length(q),an=(r-f*.42)*26.;if(abs(an)<3.1416&&h<uTemp)s+=q/max(r,.02)*sin(an)*(1.-f)*1.5*(1.-smoothstep(16.,34.,dist));} }
      // Encontro das Águas: distância (com sinal) até a linha onde o Negro (d<0) encosta no Solimões (d>0), com dedos e redemoinhos
      float u0=p.y+262.,xb=190.+(u0>0.?.92*u0:.27*u0);float r1=0.,r2=0.,r3=0.,bruto=(p.x-xb)*.82;bool divisa=abs(bruto)<75.;
      // longe da divisa o ruído não muda nada: d já está todo de um lado
      if(divisa){r1=texture2D(uRuido,p*.0046+vec2(t*.0012,0.)).r-.5;r3=texture2D(uRuido,p*.085+vec2(t*.008,-t*.006)).r-.5;}if(divisa||bruto>0.)r2=texture2D(uRuido,p*.021+vec2(-t*.003,t*.002)).g-.5;
      float d=bruto+r1*46.+r2*17.+r3*4.;float sol=smoothstep(-.55-dist*.004,.55+dist*.004,d);
      vec3 N=normalize(vec3(s.x*.34,1.,s.y*.34));
      float prof=(-145.2+(texture2D(uRuido,vec2(p.x*.006,.3)).r-.5)*5.+sin(t*.55+p.x*.045)*.55)-p.y;
      float F=.02+.98*pow(clamp(1.-dot(N,V),0.,1.),5.);F=min(F*mix(.82,1.25,uNoite),.72)*mix(1.,.36,sol);
            vec2 ruv=vR.xy/max(vR.w,.001)+s*vec2(.045,.075)*min(1.,20./dist+.35);float al3=.012+.03*uNoite,me=uTem*smoothstep(.0,.1,ruv.x)*(1.-smoothstep(.9,1.,ruv.x))*(1.-smoothstep(.96,1.,ruv.y));
      // o céu só é lido onde o espelho não cobre, e vice-versa
      vec3 refl=vec3(0.);if(me<.999){vec3 R=reflect(-V,N);R.y=abs(R.y)+.01;refl=lerCeu(normalize(R)).rgb;if(uTemp>0.)refl=mix(refl,uNevoa*.55+uFlash*.12,uTemp);}
      if(me>0.){vec4 e=uTemp>.5?texture2D(uEspelho,clamp(ruv,.002,.998)):texture2D(uEspelho,clamp(ruv,.002,.998))*.4+texture2D(uEspelho,clamp(ruv+vec2(0.,al3),.002,.998))*.3+texture2D(uEspelho,clamp(ruv-vec2(0.,al3),.002,.998))*.3;
      refl=mix(refl,e.rgb,me);}
      if(uTemp>0.)refl=mix(refl,mix(refl,uNevoa*.35+uFlash*.35,.45),uTemp);
      vec3 cor=mix(uRaso,uFundo,smoothstep(0.,9.,prof))*(.35+.65*max(uSolDir.y,.25));
      // água barrenta: opaca, clara, com nuvens de sedimento
      if(sol>0.){float nuv=texture2D(uRuido,p*.013+vec2(t*.004,t*.002)).r*.6+texture2D(uRuido,p*.06+r2*.4).g*.4;vec3 bar=uBarro*(.62+.8*nuv)*(.86+.5*clamp(s.x*uSolDir.x+s.y*uSolDir.z,-.6,.6));cor=mix(cor,bar,sol);}
      cor=mix(cor,refl,F);
      // luz atravessando a onda: a face virada para quem olha acende, e muito mais quando a luz está atrás dela
      {vec2 vh=normalize(V.xz+1e-5);float crista=smoothstep(.04,.62,dot(s,vh)+(b.x+b.y)*.12)*longe;vec3 atr=mix(vec3(.030,.055,.50),vec3(.85,.30,.055),sol);
      float contra=pow(clamp(dot(-vh,normalize(uSolDir.xz+1e-5))*.5+.5,0.,1.),4.)*(1.-uTemp),fr=uRacha*pow(clamp(dot(-vh,normalize(uFendaDir.xz+1e-5))*.5+.5,0.,1.),6.);
      cor+=crista*(atr*(.30+dot(uSolCor,vec3(.3))*.62*contra)+mix(vec3(.16,.01,.75),vec3(.5,.1,.5),sol)*fr*.5+uFlash*.12+uLab*.10*exp(-dot(p-vec2(-250.,-309.),p-vec2(-250.,-309.))*.0016));}
      vec3 H=normalize(uSolDir+V);float nh=max(dot(N,H),0.);
      float cint=pow(clamp(nh,0.,1.),900.)*9.+pow(clamp(nh,0.,1.),160.)*.7;cor+=uSolCor*cint*(1.-uNoite*.35)*mix(1.,.45,sol)*(1.-uTemp*.9);
      // esteira violeta da fenda, clarão do raio e a luz do laboratório na água
      if(uRacha>0.){vec3 hf=normalize(normalize(uFendaDir+vec3(0.,.1,0.))+V);float nf=max(dot(N,hf),0.);cor+=uRacha*(vec3(.10,.004,.42)*pow(nf,38.)*.4+vec3(.05,.28,1.1)*pow(nf,420.)*.7)*smoothstep(4.,26.,dist)*mix(1.,.6,sol);}
      cor+=uFlash*(.02+F*.3);{vec3 ql=vM-vec3(-250.,0.,-309.);float dl=dot(ql,ql);if(dl<3600.){vec3 hl=normalize(normalize(vec3(-250.,5.,-311.)-vM)+V);cor+=uLab*(exp(-dl*.012)*.05+pow(max(dot(N,hl),0.),70.)*exp(-dl*.0022)*.9);}}
      float esp=0.;if(prof<6.5){float n=texture2D(uRuido,p*.09+vec2(t*.012,-t*.02)).r,n2=texture2D(uRuido,p*.31-vec2(t*.03,0.)).b;
      float on=fract(prof*.23+t*.11+n*.5);esp=smoothstep(.72,.97,on)*(1.-smoothstep(.4,6.5,prof))*smoothstep(.34,.6,n2+n*.3);esp=max(esp,(1.-smoothstep(.05,.75,prof))*smoothstep(.3,.55,n2+.12));}
      vec3 luzE=(uSolCor*.13+uNevoa*.5+.02);
      // linha viva de espuma na divisa: cordão grosso, fiapos dos dois lados e bolhas
      float ad=abs(d+r3*2.);if(ad<36.){float e1=texture2D(uRuido,p*.22+vec2(t*.02,t*.013)).b,e2=texture2D(uRuido,p*.72-vec2(t*.03,0.)).b;float lg=1.+dist*.022,cord=exp(-ad*ad*2.6/(lg*lg))*smoothstep(.40,.60,e1*.6+e2*.45);
      float fi=(1.-smoothstep(.0,.09,abs(fract(d*.17+r3*1.6+e1*.35)-.5)))*exp(-ad*.17)*smoothstep(.45,.62,e2*.6+e1*.42);float lin=clamp(cord*1.25+fi*.8,0.,1.);
      esp=max(esp,lin);}if(uTemp>0.)if(dist<260.){float cr=texture2D(uRuido,p*vec2(.045,.075)+vec2(t*.035,t*.05)).g*.62+texture2D(uRuido,p*vec2(.19,.31)+vec2(-t*.05,t*.08)).b*.45;esp=max(esp,uTemp*smoothstep(.62,.74,cr)*.62/(1.+dist*.012));}
      // esteira de quem corre: V de espuma que abre atrás, com o miolo batido
      if(uJetV>.02){vec2 q=p-uJet.xy;float at=-dot(q,uJet.zw),la=abs(q.x*uJet.w-q.y*uJet.z);if(at>-1.5&&at<46.){float e1=texture2D(uRuido,p*.33+vec2(t*.02,0.)).b,e2=texture2D(uRuido,p*.9-vec2(t*.05,t*.03)).g,ab=.5+max(at,0.)*.125;
        float som=exp(-max(at,0.)*.055)*smoothstep(-1.5,.5,at),V1=exp(-pow(abs(la-ab)/(.20+max(at,0.)*.035),2.)),me=(1.-smoothstep(ab*.55,ab,la))*exp(-max(at,0.)*.19);
        float ew=(V1*smoothstep(.30,.58,e1*.55+e2*.55)*1.2+me*smoothstep(.40,.62,e2*.6+e1*.5))*som*uJetV;cor=mix(cor,(vec3(.10,.24,.80)*(1.-sol)+vec3(.62,.34,.20)*sol+uNevoa*.25+uFlash*.2)*mix(1.,.55,uTemp),clamp(ew,0.,1.)*.8);cor+=mix(vec3(.02,.10,.42),vec3(.35,.14,.03),sol)*me*som*uJetV*.35;}}
      cor=mix(cor,luzE,clamp(esp,0.,1.)*.85);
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
    tamanho(w, h) { if (rt && rt.width === w && rt.height === h) return; rt?.dispose(); rb?.dispose(); const leve = hdrLeve(); rb = w ? new THREE.WebGLRenderTarget(w, Math.max(8, h / 6 | 0), { ...leve, depthBuffer: false }) : null; u.uEspelhoB.value = rb ? rb.texture : null; rt = w ? new THREE.WebGLRenderTarget(w, h, { ...leve }) : null; u.uEspelho.value = rt ? rt.texture : null; if (!rt) u.uTem.value = 0; quadro = 0; },
    cor(p) { u.uFundo.value.copy(p.agua); u.uRaso.value.copy(p.aguaRaso); u.uBarro.value.set('#ad7238').multiply(new THREE.Color().copy(p.luzCor).lerp(new THREE.Color('#ffffff'), .6).multiplyScalar(p.luzF * .2 * Math.max(p.luz.y, .4)).add(new THREE.Color().copy(p.nevoa).lerp(new THREE.Color('#ffffff'), p.noite >= 1 ? 0 : .5).multiplyScalar(p.nevoaF * (p.noite >= 1 ? .55 : .42))).addScalar(p.noite >= 1 ? .1 : .12)); },
    // Espelha a câmera no plano da água e desenha só a camada refletível
    reflete(renderer, camera, dt) {
      PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); vis.setFromProjectionMatrix(PV); this.visivel = malha.visible = vis.intersectsBox(caixa);
      const quer = rt && camera.position.y > PLANO + .05 && !(U.uNeve.value > .5 && camera.position.z > -104) && (U.uMolhado.value > .6 || this.visivel && camera.position.z < 10); if (rt) u.uTem.value = THREE.MathUtils.clamp(u.uTem.value + (quer ? dt : -dt) * 2.5, 0, 1); const P = camera.position, pulou = Math.hypot(P.x - cam.position.x, P.z - cam.position.z) > 6; if (!quer || quadro++ % (U.uNeve.value > .5 ? Math.max(3, this.passo) : this.passo) && !pulou) return false;
      camera.getWorldDirection(dir); cam.position.set(P.x, 2 * PLANO - P.y, P.z); alvo.set(P.x + dir.x, 2 * PLANO - (P.y + dir.y), P.z + dir.z); cam.up.set(0, 1, 0); cam.lookAt(alvo); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      cam.projectionMatrix.copy(camera.projectionMatrix); u.uMatriz.value.copy(BIAS).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      plano.setComponents(0, 1, 0, -PLANO + .02).applyMatrix4(cam.matrixWorldInverse); cl.set(plano.normal.x, plano.normal.y, plano.normal.z, plano.constant); const m = cam.projectionMatrix.elements;
      Q.set((Math.sign(cl.x) + m[8]) / m[0], (Math.sign(cl.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]); cl.multiplyScalar(2 / cl.dot(Q)); m[2] = cl.x; m[6] = cl.y; m[10] = cl.z + 1; m[14] = cl.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const some = (camera.position.z > -62 ? this.longe : []).concat(this.soBonito || []).filter(o => o.visible); some.forEach(o => { o.visible = false; }); malha.visible = false; renderer.setRenderTarget(rt); renderer.render(cena, cam); soltaProf(renderer, rt); borra.material.uniforms.t.value = rt.texture; renderer.setRenderTarget(rb); renderer.render(cenaB, camB); malha.visible = true; some.forEach(o => { o.visible = true; }); return true; // este quadro pagou o reflexo
    },
  };
}
