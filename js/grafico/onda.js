// A onda do céu quebrado (missão 1): uma parede d'água que nasce no horizonte, cresce e quebra em cima do jet ski.
import * as THREE from 'three';
import { U, espelha } from './util.js';
export function criarOnda(cena) {
  const g = new THREE.PlaneGeometry(1, 1, 90, 44), u = { alt: { value: 0 }, larg: { value: 190 }, t: U.uTempo, uRuido: U.uRuido, k: { value: 0 }, luz: { value: 0 } };
  const m = espelha(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: u, vertexShader: `uniform float alt,larg,t,k;varying vec2 v;varying vec3 P,N;varying float e;uniform sampler2D uRuido;
    vec3 pos(vec2 u){float x=u.x*2.-1.;e=1.-pow(min(abs(x),1.),2.6);float n=texture2D(uRuido,vec2(u.x*1.7,t*.05)).r-.5,H=alt*e*(1.+n*.38),q=u.y,f,y;float R=H*.17*(.55+k*.75)*(1.+n*.9);
      if(q<.70){float s=max(q,0.)/.70;y=H*pow(s,1.45);f=H*.62*(1.-s)*(1.-s)+H*.05*sin(s*3.1416);}else{float a=(q-.70)/.30*(1.1+1.55*k);y=H+R*sin(a);f=R*(1.-cos(a));}
      f+=sin(u.x*23.+t*1.3)*H*.030+(texture2D(uRuido,vec2(u.x*5.,q*1.6-t*.35)).r-.5)*H*.13*smoothstep(.02,.2,q);f-=x*x*larg*.10;return vec3(x*larg*.5,y-.25,f);}
    void main(){v=uv;vec3 a=pos(uv+vec2(.012,0.))-pos(uv-vec2(.012,0.)),b=pos(uv+vec2(0.,.024))-pos(uv-vec2(0.,.024));N=normalize(mat3(modelMatrix)*cross(a,b)+1e-5);vec4 w=modelMatrix*vec4(pos(uv),1.);P=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec2 v;varying vec3 P,N;varying float e;uniform sampler2D uRuido;uniform float t,k,luz,alt;
    void main(){vec3 n=normalize(N+(texture2D(uRuido,v*vec2(26.,5.)-vec2(0.,t*.6)).rgb-.5)*.55);vec3 o=normalize(cameraPosition-P);if(dot(n,o)<0.)n=-n;float q=v.y;vec2 s=vec2(v.x*15.,q*1.8-t*.75);
      float a=texture2D(uRuido,s*vec2(.55,.8)).r,b=texture2D(uRuido,s*vec2(1.9,.55)+a*.25).r,c=texture2D(uRuido,vec2(v.x*42.,q*3.2-t*1.5)).r;
      vec3 fundo=vec3(.012,.014,.12),meio=vec3(.045,.075,.50),topo=vec3(.10,.50,1.10);vec3 cor=mix(fundo,meio,smoothstep(.0,.55,q+a*.18));cor=mix(cor,topo,smoothstep(.48,.86,q+(a-.5)*.25)*.85);
      float fr=pow(1.-max(dot(n,o),0.),3.);cor+=vec3(.42,.20,.95)*fr*.55+vec3(.35,.62,1.)*pow(max(dot(reflect(-o,n),normalize(vec3(.2,.8,-.3))),0.),18.)*.55;
      float veia=smoothstep(.62,.70,b*.62+a*.40)*smoothstep(.08,.42,q);float crista=smoothstep(.70,.93,q+(c-.5)*.20+(b-.5)*.16);float base=smoothstep(.10,.0,q-(c-.5)*.07);
      float esp=clamp(crista*(.55+.6*c)+veia*.36+base*.85,0.,1.);cor=mix(cor,vec3(.72,.84,1.12)*(.65+.5*c),esp);cor*=1.+luz*1.3;
      float bor=smoothstep(0.,.10,e);float rala=smoothstep(1.,.93,q+(c-.5)*.16);gl_FragColor=vec4(cor,bor*mix(1.,rala,step(.9,q)));if(gl_FragColor.a<.02)discard;}` })));
  m.frustumCulled = false; m.renderOrder = 2; m.visible = false; m.userData.inteiro = true; m.name = 'onda'; cena.add(m);
  return {
    /** x, z: pé da onda; h: pra onde ela vem; alt: altura; quebra 0 a 1. null esconde. */
    poe(x, z, h, alt, quebra = 0) { m.visible = x !== null; if (x === null) return; m.position.set(x, 0, z); m.rotation.y = h; u.alt.value = alt; u.k.value = quebra; },
    clareia(v) { u.luz.value = v; }, malha: m,
  };
}
