// O alvo da Marina, sem mira de videogame: arcos vermelhos agarram o que ela escolheu e um fio desce da nuvem até ele. Fio encostou, raio pronto.
import * as THREE from 'three';
import { U } from './util.js';
export function criarAlvo(cena) {
  // três panos numa malha: 0 = arcos em volta do alvo, 1 = o fio que desce do céu, 2 = a onda no chão quando bate
  const g = new THREE.BufferGeometry(), P = [], I = []; for (let k = 0; k < 3; k++) { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(x, y, k); const o = k * 4; I.push(o, o + 1, o + 2, o, o + 2, o + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const u = { uRuido: U.uRuido, t: { value: 0 }, c: { value: 0 }, f: { value: 0 }, raio: { value: 2 }, alto: { value: 1 }, bate: { value: 9 }, onde: { value: new THREE.Vector3() }, chao: { value: new THREE.Vector3() } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: u,
    vertexShader: `varying vec2 v;varying float q;uniform vec3 onde,chao;uniform float raio,alto,bate;void main(){v=position.xy;q=position.z;vec4 p;
      if(q<.5){p=viewMatrix*vec4(onde+vec3(0.,alto,0.),1.);p.xy+=position.xy*raio*1.35;p.z+=raio*.9;}
      else if(q<1.5){vec3 c=onde;vec2 d=normalize(cameraPosition.xz-c.xz+1e-4);float z=length(cameraPosition.xz-c.xz);c.xz+=vec2(d.y,-d.x)*position.x*(1.1+z*.012);c.y+=alto+(position.y*.5+.5)*46.;p=viewMatrix*vec4(c,1.);}
      else p=viewMatrix*vec4(chao+vec3(position.x*9.,.10,position.y*9.),1.);
      gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec2 v;varying float q;uniform sampler2D uRuido;uniform float t,c,f,bate;
      float n(vec2 p){return texture2D(uRuido,p).r-.5;}
      void main(){float L=0.,G=0.,pr=smoothstep(.97,1.,c);
        if(q<.5){float r=length(v);if(r>1.)discard;vec2 d=v/max(r,.001);float T=floor(t*15.);
          for(int i=0;i<4;i++){float k=float(i),R=mix(.64,.48,c)-k*.04;float j=n(d*(.16+k*.05)+vec2(k*.31+T*.137,T*.071))*.34+n(d*.7+vec2(T*.21,k*.17))*.13;float e=abs(r-R-j*(1.-.35*c));
            float an=atan(d.y,d.x)+k*1.7+t*(1.1+k*.35)*(mod(k,2.)<.5?1.:-1.);float seg=smoothstep(mix(.35,-.65,c),mix(.75,-.2,c),cos(an));L+=exp(-e*e*5200.)*seg;G+=exp(-e*13.)*seg*.32;}
          for(int i=0;i<3;i++){float k=float(i),an=k*2.094+floor(t*7.+k*.4)*2.4;vec2 a=vec2(cos(an),sin(an));float x=dot(v,a),y=dot(v,vec2(-a.y,a.x))-n(vec2(x*.30+T*.11,k*.3+T*.07))*.30*(1.-x);float w=smoothstep(.06,.14,x)*(1.-smoothstep(.52,.66,x))*c;L+=exp(-y*y*6500.)*w*.8;G+=exp(-abs(y)*16.)*w*.22;}
          G+=exp(-r*r*5.)*(.10+.30*c*c);L*=1.-smoothstep(.90,1.,r);G*=1.-smoothstep(.62,1.,r);}
        else if(q<1.5){float y=(v.y+1.)*.5,pt=1.-c;float T=floor(t*17.);float x=v.x-(n(vec2(y*.9+T*.13,T*.37))*.95+n(vec2(y*3.3,T*.23))*.28)*smoothstep(0.,.05,y);float w=smoothstep(pt-.02,pt+.03,y)*(1.-smoothstep(.80,1.,y));
          L=exp(-x*x*900.)*w*(.35+.65*c);G=exp(-x*x*22.)*w*(.16+.34*c)+exp(-pow((y-pt)*22.,2.))*exp(-x*x*60.)*.8*step(.01,c)*(1.-pr);}
        else{if(bate>1.1)discard;float r=length(v);if(r>1.)discard;vec2 d=v/max(r,.001);float R=.95*(1.-exp(-bate*4.2)),j=n(d*.35+bate*.15)*.16,e=r-R-j;float k=exp(-bate*3.6);L=exp(-e*e*1500.)*k*.8;G=exp(-abs(e)*(e>0.?26.:7.))*k*.75;gl_FragColor=vec4(vec3(1.9,.05,.10)*G+vec3(2.6,.9,.8)*L,min(.45,G*.4));return;}
        float puls=1.+pr*.35*sin(t*24.);vec3 cor=vec3(1.75,.03,.09)*G*1.25+mix(vec3(2.7,.28,.30),vec3(3.2,2.3,2.2),max(pr,.25*c))*L;gl_FragColor=vec4(cor*f*puls,clamp(G*.55+L*.3,0.,.7)*f);}` }));
  m.frustumCulled = false; m.renderOrder = 6.3; m.visible = false; m.userData.inteiro = true; cena.add(m); let quer = 0;
  return {
    malha: m, u,
    /** p: onde tá o alvo; raio e alto: tamanho e altura do meio dele; carga 0 a 1. */
    marca(p, raio, alto, carga) { quer = 1; u.onde.value.set(p.x, p.y || 0, p.z); u.raio.value = raio; u.alto.value = alto; u.c.value = carga; },
    some() { quer = 0; }, bate(x, z) { u.chao.value.set(x, 0, z); u.bate.value = 0; },
    passo(dt) { u.t.value = (u.t.value + dt) % 600; u.bate.value += dt; u.f.value += (quer - u.f.value) * Math.min(1, dt * 14); m.visible = u.f.value > .02 || u.bate.value < 1.1; },
    limpa() { quer = 0; u.f.value = 0; u.bate.value = 9; m.visible = false; },
  };
}
