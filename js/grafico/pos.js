// Pós: cena em HDR -> bloom + raios de sol + AO -> um único shader final com ACES, color grade, vinheta e dithering.
import * as THREE from 'three';
import { CELULAR, MAXIMO } from '../aparelho.js';
import { hdrLeve } from './util.js';
import { desenhaNitidos } from './nitido.js';

const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const alvo = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o });

const DEZ = { type: 'UNSIGNED_INT_2_10_10_10_REV', internalFormat: 'RGB10_A2' };
export function criarPos(renderer) {
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const malha = new THREE.Mesh(tri), cena = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); malha.frustumCulled = false; cena.add(malha);
  const passe = (frag, un, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv;' + frag, uniforms: Object.fromEntries(Object.entries(un).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false, toneMapped: false, ...extra });
  const corre = (m, rt) => { malha.material = m; renderer.setRenderTarget(rt); renderer.render(cena, cam); };

  const desce = passe(/* glsl */`uniform sampler2D t;uniform vec2 px;uniform float corte;vec3 L(vec2 u){vec3 c=texture2D(t,u).rgb;return vec3(c.r>0.?min(c.r,60.):0.,c.g>0.?min(c.g,60.):0.,c.b>0.?min(c.b,60.):0.);}void main(){vec3 c=vec3(0.);
    c+=L(vUv)*4.;c+=L(vUv+px*vec2(1,1))+L(vUv+px*vec2(-1,1))+L(vUv+px*vec2(1,-1))+L(vUv-px);c/=8.;
    if(corte>0.){c=min(c,vec3(14.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(corte,corte*2.2,l);}gl_FragColor=vec4(c,1.);}`, { t: null, px: new THREE.Vector2(), corte: 0 });
  // subida do bloom: 4 leituras bilineares com a mesma abertura das 8 de antes. A última etapa já soma os raios de sol, e o passe final lê tudo de uma vez.
  const sobe = passe(/* glsl */`uniform sampler2D t,tr;uniform vec2 px,pr;uniform vec3 kr;void main(){
    vec3 c=(texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb)*.25;
    if(kr.r+kr.g+kr.b>0.)c+=(texture2D(tr,vUv+pr).rgb+texture2D(tr,vUv-pr).rgb+texture2D(tr,vUv+vec2(pr.x,-pr.y)).rgb+texture2D(tr,vUv+vec2(-pr.x,pr.y)).rgb)*kr;gl_FragColor=vec4(c,1.);}`, { t: null, tr: null, px: new THREE.Vector2(), pr: new THREE.Vector2(), kr: new THREE.Vector3() }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  // raios radiais a partir do sol na tela
  const raios = passe(/* glsl */`uniform sampler2D t;uniform vec2 sol;uniform float asp;void main(){vec2 d=(sol-vUv)/22.*.92;vec2 u=vUv+d*(.5+.5*fract(dot(mod(gl_FragCoord.xy,2.),vec2(.5,.25))));vec3 c=vec3(0.);float w=1.;
    for(int i=0;i<22;i++){vec2 q=(u-sol)*vec2(asp,1.);c+=max(min(texture2D(t,u).rgb,vec3(6.))-1.1,0.)*w*(1.-smoothstep(.0,.6,length(q)));w*=.955;u+=d;}gl_FragColor=vec4(c/22.,1.);}`, { t: null, sol: new THREE.Vector2(), asp: 1 });
  // AO de tela (só qualidade 2) em meia resolução: 8 amostras com sorteio 4x4, que o filtro do passe final desfaz por inteiro.
  // Sai r = AO e g = 1/distância (linear na tela: o filtro acha as bordas e o borrão acha quem está perto sem reler a profundidade).
  const ao = passe(/* glsl */`uniform sampler2D prof;uniform vec2 px,pz,tn,gira;uniform float esc;
    float iz(vec2 u){return max(texture2D(prof,u).r*pz.x+pz.y,1e-4);}
    vec3 P(vec2 u){float z=1./iz(u);return vec3((u*2.-1.)*tn*z,-z);}
    float b2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
    void main(){float i0=iz(vUv);if(i0<.0111){gl_FragColor=vec4(1.,i0,0.,1.);return;}
      vec3 p=vec3((vUv*2.-1.)*tn/i0,-1./i0);
      vec3 r=P(vUv+vec2(px.x,0.))-p,l=p-P(vUv-vec2(px.x,0.)),t=P(vUv+vec2(0.,px.y))-p,b=p-P(vUv-vec2(0.,px.y));
      vec3 n=cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b);n/=max(length(n),1e-12);
      vec2 g=mod(gl_FragCoord.xy+gira,4.);float h=b2(g*.5)*.25+b2(g),h2=b2(g.yx*.5+vec2(1.,0.))*.25+b2(g.yx+vec2(1.,0.));float o=0.,R=1.1,al=min(R*esc*i0,.16);
      for(int i=0;i<NA;i++){float f=(float(i)+h2+.03)/float(NA),a=h*6.283+float(i)*2.4;vec3 v=P(vUv+vec2(cos(a)*px.x/px.y,sin(a))*f*al)-p;float d=length(v);o+=max(dot(v,n)/(d+.001)-.12,0.)*(1.-smoothstep(R*.4,R*1.6,d));}
      o=mix(clamp(1.-o*${MAXIMO ? 2.61 : 2.1}/float(NA),0.,1.),1.,smoothstep(45.,90.,-p.z));gl_FragColor=vec4(o>=0.?o:1.,i0,0.,1.);}`, { prof: null, px: new THREE.Vector2(), pz: new THREE.Vector2(), tn: new THREE.Vector2(), gira: new THREE.Vector2(), esc: 1 }); ao.defines = { NA: MAXIMO ? 6 : 8 };
  const FINAL = /* glsl */`uniform sampler2D t,tb,ta;uniform sampler2D prof;uniform mat4 mV;uniform float mb;uniform vec2 vel,px,pz,tn,tam;uniform float nit;uniform float tp;uniform vec2 pa;uniform vec3 lift,gama,gain;uniform vec3 tomS,tomL,solN,camY;uniform vec4 solP;uniform float altC;uniform float vibra;uniform sampler2D ruido;uniform vec3 nvCor,camX,camZ;uniform vec4 nvoa;uniform vec2 chao;uniform float expo,bloom,satur,contraste,vinheta,seed;
    vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
    vec3 le(vec2 u){vec3 c=texture2D(t,u).rgb;return vec3(c.r>0.?min(c.r,14.):0.,c.g>0.?min(c.g,14.):0.,c.b>0.?min(c.b,14.):0.);}
    // comprime a luz como a tela vai comprimir, e volta; sem raiz de número negativo
    vec3 doce(vec3 c,float k){return c/(1.+k*max(c.r,max(c.g,c.b)));}
    float olho(vec3 c){return sqrt(max(dot(c,vec3(.2126,.7152,.0722)),1e-6));}
    #ifdef COM_MB
    // altura no mundo do ponto que está a 1/iz da câmera: separa a água (que borra até perto) do jet e da gente (que ficam nítidos)
    float alturaDe(vec2 u,float iz){return altC+dot(vec3((u*2.-1.)*tn,-1.)/iz,vec3(camX.y,camY.y,camZ.y));}
    #endif
    void main(){vec3 c=texture2D(t,vUv).rgb;c=vec3(c.r>0.?min(c.r,120.):0.,c.g>0.?min(c.g,120.):0.,c.b>0.?min(c.b,120.):0.);
      #ifdef COM_AO
      float d0=texture2D(prof,vUv).r,i0=max(d0*pz.x+pz.y,1e-4);
      #endif
      float lp=0.; // comprimento do borrão de movimento neste ponto, em pontos da tela
      #ifdef COM_MB
      // Borrão de movimento: compara onde cada ponto do cenário estava no quadro anterior. Quem está perto (o carro, a gente) fica nítido.
      vec2 v=vec2(0.);bool agua=false;float raioV=length(vec3((vUv*2.-1.)*tn,1.));
      if(mb>0.){vec4 pp=mV*vec4(vec3(vUv,d0)*2.-1.,1.);v=(vUv-(pp.xy/pp.w*.5+.5))*mb;float lv=length(v);agua=alturaDe(vUv,i0)<.05;v*=min(1.,(.045+.022*vel.x)/max(lv,1e-5))*(agua?smoothstep(2.,5.,raioV/i0):smoothstep(8.5,15.,raioV/i0));if(length(v)>.0012)lp=length(v*tam);}
      #endif
      #ifdef COM_SUAVE
      // Borda lisa: olha o contraste já do jeito que a tela mostra (não em HDR). Borda forte é alisada ao longo dela; o resto ganha nitidez se a cena foi desenhada menor.
      // Debaixo de um borrão grande não aparece, então nem calcula.
      if(lp<8.){float kt=expo*1.35;vec3 cc=doce(c,kt),cN=doce(le(vUv+vec2(0.,px.y)),kt),cS=doce(le(vUv-vec2(0.,px.y)),kt),cE=doce(le(vUv+vec2(px.x,0.)),kt),cW=doce(le(vUv-vec2(px.x,0.)),kt);
        float lm=olho(cc),n=olho(cN),s_=olho(cS),e=olho(cE),w=olho(cW),mi=min(lm,min(min(n,s_),min(e,w))),ma=max(lm,max(max(n,s_),max(e,w))),ct=ma-mi,lim=max(.035,ma*.10);
        if(ct>lim){
          // anda pela borda pros dois lados até ela acabar: a linha quase deitada, que virava escada, sai como uma rampa só
          float nw=olho(doce(le(vUv+vec2(-px.x,px.y)),kt)),ne=olho(doce(le(vUv+px),kt)),sw=olho(doce(le(vUv-px),kt)),se=olho(doce(le(vUv+vec2(px.x,-px.y)),kt));
          float dh=abs(nw+sw-2.*w)+2.*abs(n+s_-2.*lm)+abs(ne+se-2.*e),dv=abs(nw+ne-2.*n)+2.*abs(w+e-2.*lm)+abs(sw+se-2.*s_);bool H=dh>=dv;
          float l1=H?s_:w,l2=H?n:e,g1=abs(l1-lm),g2=abs(l2-lm),gr=max(g1,g2)*.25,lado=g1>=g2?-1.:1.,lb=.5*((g1>=g2?l1:l2)+lm);
          vec2 pa_=H?vec2(0.,px.y):vec2(px.x,0.),ao_=H?vec2(px.x,0.):vec2(0.,px.y),b0=vUv+pa_*lado*.5;float dA=1.,dB=1.,eA=0.,eB=0.;bool fA=false,fB=false;
          for(int i=0;i<7;i++){if(!fA){eA=olho(doce(le(b0-ao_*dA),kt))-lb;fA=abs(eA)>=gr;}if(!fB){eB=olho(doce(le(b0+ao_*dB),kt))-lb;fB=abs(eB)>=gr;}if(fA&&fB)break;float p=i<3?1.:i<5?2.:4.;if(!fA)dA+=p;if(!fB)dB+=p;}
          float ds=min(dA,dB),of=.5-ds/(dA+dB);bool bom=((dA<dB?eA:eB)<0.)!=(lm<lb);if(!bom)of=0.;
          float md=(2.*(n+s_+e+w)+nw+ne+sw+se)/12.,sb=clamp(abs(md-lm)/ct,0.,1.);sb=sb*sb*(3.-2.*sb);of=max(of,sb*sb*.62);
          vec3 viz=H?(lado<0.?cS:cN):(lado<0.?cW:cE);cc=mix(cc,viz,of);c=cc/max(1.-kt*max(cc.r,max(cc.g,cc.b)),.02);}
        else if(nit>0.){vec3 s=cc+(cc-(cN+cS+cE+cW)*.25)*nit*.8*(1.-smoothstep(lim*.55,lim,ct));s=clamp(s,max(min(cc,min(min(cN,cS),min(cE,cW)))-ct*.25,0.),max(cc,max(max(cN,cS),max(cE,cW)))+ct*.25);c=s/max(1.-kt*max(s.r,max(s.g,s.b)),.02);}}
      #endif
      #ifdef COM_VEL
      // Velocidade: borrão que sai do ponto de fuga; o miolo, onde está o carro, fica nítido
      if(vel.x>.002){vec2 dv=vUv-vec2(.5,.55);vec2 eq=vUv-vec2(.5,.43);float ev=length(eq*vec2(1.75,eq.y<0.?1.3:1.7));float mv=smoothstep(.36,.95,ev);float kv=mv*vel.x;
      // onde o borrão de movimento vai passar por cima, este aqui sumia do mesmo jeito
      if(kv>.003&&lp<=0.){float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+tp*.37));vec3 s=vec3(0.);
        for(int i=0;i<NV;i++){float f=(float(i)+j)/float(NV);s+=le(vUv-dv*f*kv*(.17+.07*vel.y))*vec3(1.+(f-.5)*vel.y*.7,1.,1.-(f-.5)*vel.y*.7);}c=mix(c,s/float(NV),min(1.,kv*14.));}
      if(ev>.62){float an=atan(dv.y+1e-4,dv.x+1e-4)*20.371833,cel=floor(an),hh=fract(sin(cel*12.9898+4.1)*43758.5453),h3=fract(hh*91.7);
      float ri=1.-smoothstep(.05,.32,abs(fract(an)-.5)),an2=fract(ev*(.5+h3*.5)-tp*(1.6+hh*1.8)+h3*9.);
      float lv=step(.66,hh)*ri*smoothstep(.0,.35,an2)*(1.-smoothstep(.5,.85,an2))*smoothstep(.62,1.15,ev)*vel.x;c+=mix(vec3(.75,.88,1.),vec3(1.4,.7,.28),vel.y*step(.5,h3))*lv*(.16+.3*vel.y)*(.35+min(dot(c,vec3(.33)),1.));}}
      #endif
      #ifdef COM_MB
      // uma leitura a cada 5 pontos de borrão, no máximo 9: risco curto não precisa das nove
      if(lp>0.){float n=clamp(ceil(lp/3.5),3.,11.),j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5,w=n/11.;vec3 s=c*w;
        for(int i=0;i<11;i++){if(float(i)>=n)break;vec2 u=vUv+v*((float(i)+.5+j*.6)/n-.5);float iu=max(texture2D(ta,u).g,1e-4);if(iu*8.5<=raioV||(agua&&alturaDe(u,iu)<.05)){s+=le(u);w+=1.;}}c=s/w;}
      #endif
      #ifdef COM_AO
      // AO: quatro leituras cobrem o sorteio 4x4 inteiro; quem está em outra distância pesa quase nada (sem halo em volta de carro e gente)
      if(i0>.0111){vec2 A=texture2D(ta,vUv+pa).rg,B=texture2D(ta,vUv-pa).rg,C=texture2D(ta,vUv+vec2(pa.x,-pa.y)).rg,D=texture2D(ta,vUv+vec2(-pa.x,pa.y)).rg;vec4 w=1./(1.+abs(vec4(A.g,B.g,C.g,D.g)/i0-1.)*20.);
      float o=dot(vec4(A.r,B.r,C.r,D.r),w)/dot(w,vec4(1.));c*=mix(vec3(o),vec3(1.),min(dot(c,vec3(.12)),.7));}
      #endif
      #ifdef COM_AO
      // névoa baixa: conta fechada pela altura do ponto, um ruído só, e a luz do sol acendendo o ar na direção dele
      if(nvoa.x>0.){float zN=min(1./i0,160.);vec3 rN=(vUv.x*2.-1.)*tn.x*camX+(vUv.y*2.-1.)*tn.y*camY-camZ;float yN=max(altC+rN.y*zN,0.);vec2 wN=chao+rN.xz*min(zN,34.);
        float nN=texture2D(ruido,wN*.019+vec2(nvoa.y*.011,nvoa.y*.005)).r,aN=nvoa.x*(1.-exp(-zN*.045))*exp(-yN*nvoa.w)*smoothstep(.26,.74,nN+.10);
        float sN=0.;if(solP.w>0.){vec2 dN=(vUv-solP.xy)*vec2(solP.z,1.);sN=exp(-dot(dN,dN)*3.);}c=mix(c,nvCor+solN*sN*nvoa.z,clamp(aN,0.,.8));}
      // sol (ou fenda) estourando na neblina: o ar entre a câmera e o fundo acende em volta dele
      if(solP.w>0.){vec2 ds=(vUv-solP.xy)*vec2(solP.z,1.);float r2=dot(ds,ds),ar=1.-exp(-.0042/i0);c+=solN*(exp(-r2*26.)+.22*exp(-r2*4.))*ar*solP.w;}
      #endif
      #ifdef COM_BRILHO
      c+=texture2D(tb,vUv).rgb*bloom;
      #endif
      vec2 q=vUv-.5;c*=expo*(1.-vinheta*smoothstep(.12,.62,dot(q,q)*1.35));c=aces(c*1.35);
      c=pow(max(c*gain+lift*(1.-c),0.),1./gama);float l=dot(c,vec3(.2126,.7152,.0722));{float mxs=max(c.r,max(c.g,c.b)),mns=min(c.r,min(c.g,c.b));c=max(mix(vec3(l),c,satur+vibra*(1.-(mxs-mns)/max(mxs,1e-4))),0.);} // vibração: reforça mais o que está apagado, sem estourar o que já é vivo
      // tom dividido de cinema: cada hora tem a cor da sombra e a da luz alta
      c=mix(c,c*tomS+vec3(0.,.0015,.004),(1.-smoothstep(.0,.38,l))*.6);c*=mix(vec3(1.),tomL,smoothstep(.42,.95,l));
      c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));c=mix(vec3(.46),c,contraste);
      #ifdef COM_FILME
      {float gr=fract(52.9829*fract(dot(gl_FragCoord.xy+seed*7.,vec2(.06711056,.00583715))))-.5;c+=gr*.022*(1.-l*.7);} // grão de película
      #endif
      c+=(fract(sin(dot(gl_FragCoord.xy+seed,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
  // Acabamento em dois tempos: a conta pesada roda no tamanho da cena e esta aqui só estica para a tela, com filtro bicúbico (Catmull-Rom em 5 leituras), bem mais nítido que o esticar comum.
  const amplia = passe(/* glsl */`uniform sampler2D t;uniform vec2 tam;uniform float seed;void main(){
    vec2 p=vUv*tam,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,a=(c-1.)/tam,b=(c+w2/w12)/tam,d=(c+2.)/tam;
    vec4 s=vec4(texture2D(t,vec2(b.x,a.y)).rgb,1.)*(w12.x*w0.y)+vec4(texture2D(t,vec2(a.x,b.y)).rgb,1.)*(w0.x*w12.y)+vec4(texture2D(t,b).rgb,1.)*(w12.x*w12.y)+vec4(texture2D(t,vec2(d.x,b.y)).rgb,1.)*(w3.x*w12.y)+vec4(texture2D(t,vec2(b.x,d.y)).rgb,1.)*(w12.x*w3.y);
    vec3 r=s.rgb/s.a+(fract(sin(dot(gl_FragCoord.xy+seed,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;gl_FragColor=vec4(clamp(r,0.,1.),1.);}`, { t: null, tam: new THREE.Vector2(1, 1), seed: 0 });
  // Junção de quadros: a cada quadro a cena é desenhada meio ponto pro lado, e esta conta soma os últimos no tamanho da tela. Sai mais nítido do que a cena foi desenhada, e a borda sai lisa.
  // Cada ponto procura onde estava no quadro passado; se a cor de lá não combina com a vizinhança de agora, é passado velho e é cortado (não deixa fantasma).
  const junta = passe(/* glsl */`uniform sampler2D t,hist,prof;uniform mat4 mV,mP;uniform vec2 off,tI,tO,pz,tn;uniform vec4 camY;uniform float novo,rio;
    vec3 Y(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 RGB(vec3 y){float a=y.x-y.z;return vec3(a+y.y,y.x+y.z,a-y.y);}
    vec3 antes(vec2 v){vec2 p=v*tO,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,a=(c-1.)/tO,b=(c+w2/w12)/tO,d=(c+2.)/tO;
      vec4 s=vec4(texture2D(hist,vec2(b.x,a.y)).rgb,1.)*(w12.x*w0.y)+vec4(texture2D(hist,vec2(a.x,b.y)).rgb,1.)*(w0.x*w12.y)+vec4(texture2D(hist,b).rgb,1.)*(w12.x*w12.y)+vec4(texture2D(hist,vec2(d.x,b.y)).rgb,1.)*(w3.x*w12.y)+vec4(texture2D(hist,vec2(b.x,d.y)).rgb,1.)*(w12.x*w3.y);return max(s.rgb/s.a,0.);}
    void main(){vec2 p=(vUv+off)*tI,ic=floor(p)+.5,d=p-ic;vec3 m=vec3(0.),m2=vec3(0.),ac=vec3(0.),mi=vec3(9.),ma=vec3(-9.);float wa=0.,pr=1.;
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),u=(ic+o)/tI;vec3 c=Y(texture2D(t,u).rgb);vec2 q=o-d;float w=exp(-2.6*dot(q,q));ac+=c*w;wa+=w;m+=c;m2+=c*c;mi=min(mi,c);ma=max(ma,c);if(x==0||y==0)pr=min(pr,texture2D(prof,u).r);}
      ac/=wa;if(novo>.5){gl_FragColor=vec4(RGB(ac),1.);return;}m/=9.;vec3 dv=sqrt(max(m2/9.-m*m,0.));
      vec4 cl=vec4(vec3(vUv,pr)*2.-1.,1.),a4=mV*cl;vec2 v=a4.xy/a4.w*.5+.5;float iz=max(pr*pz.x+pz.y,1e-4);
      // quem anda junto com a câmera (o jogador, o jet, o carro) não obedece à conta do cenário: testa também o lugar que ele teria indo junto
      float colado=0.;if(iz>.07&&camY.w+dot(vec3((vUv*2.-1.)*tn,-1.)/iz,camY.xyz)>.05){vec4 b4=mP*cl;vec2 vb=b4.xy/b4.w*.5+.5;vec3 h1=Y(texture2D(hist,v).rgb),h2=Y(texture2D(hist,vb).rgb);if(dot(abs(h2-ac),vec3(1.))<dot(abs(h1-ac),vec3(1.)))v=vb;colado=1.;}
      if(v.x<0.||v.y<0.||v.x>1.||v.y>1.){gl_FragColor=vec4(RGB(ac),1.);return;}
      float mv=length((v-vUv)*tO),g=mix(1.35,.95,smoothstep(.5,14.,mv));vec3 h=Y(mv<.02?texture2D(hist,vUv).rgb:antes(v)),lo=max(mi,m-dv*g),hi=min(ma,m+dv*g),ce=(lo+hi)*.5,ex=(hi-lo)*.5+.004,r=(h-ce)/ex;float k=max(abs(r.x),max(abs(r.y),abs(r.z)));float fora=k>1.?1.:0.;if(k>1.)h=ce+(h-ce)/k;
      float al=mix(.045,.13,exp(-2.6*dot(d,d)))+.05*fora+.10*smoothstep(3.,40.,mv)+.09*colado;if(rio>.5&&pr<.99999&&camY.w+dot(vec3((vUv*2.-1.)*tn,-1.)/iz,camY.xyz)<.12)al=max(al,.34);gl_FragColor=vec4(RGB(mix(h,ac,al)),1.);}`, { t: null, hist: null, prof: null, mV: new THREE.Matrix4(), mP: new THREE.Matrix4(), off: new THREE.Vector2(), tI: new THREE.Vector2(1, 1), tO: new THREE.Vector2(1, 1), pz: new THREE.Vector2(), tn: new THREE.Vector2(), camY: new THREE.Vector4(), novo: 1, rio: 0 });
  const mostra = passe(/* glsl */`uniform sampler2D t;uniform vec2 px;uniform float seed,forca;void main(){vec3 c=texture2D(t,vUv).rgb,a=texture2D(t,vUv+vec2(px.x,0.)).rgb,b=texture2D(t,vUv-vec2(px.x,0.)).rgb,d=texture2D(t,vUv+vec2(0.,px.y)).rgb,e=texture2D(t,vUv-vec2(0.,px.y)).rgb,mi=min(c,min(min(a,b),min(d,e))),ma=max(c,max(max(a,b),max(d,e)));
    c=clamp(c+(c-(a+b+d+e)*.25)*forca,mi,ma);c+=(fract(sin(dot(gl_FragCoord.xy+seed,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`, { t: null, px: new THREE.Vector2(), seed: 0, forca: .9 });
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = i / b | 0; } return r; }, PASSOS = Array.from({ length: 24 }, (_, i) => [halton(i + 1, 2) - .5, halton(i + 1, 3) - .5]);
  let vezJ = 0, jx = 0, jy = 0, e8 = 0, e9 = 0, mexido = false, histNovo = true; const VPt = new THREE.Matrix4(), VPi = new THREE.Matrix4(), DF = new THREE.Matrix4(), focoA = new THREE.Vector3();
  const un = { t: null, tb: null, ta: null, pa: new THREE.Vector2(), pz: new THREE.Vector2(), tn: new THREE.Vector2(), tam: new THREE.Vector2(), lift: new THREE.Vector3(), gama: new THREE.Vector3(1, 1, 1), gain: new THREE.Vector3(1, 1, 1), expo: 1, bloom: 0, satur: 1, contraste: 1, vinheta: .3, seed: 0, vibra: 0, solN: new THREE.Vector3(), camY: new THREE.Vector3(), solP: new THREE.Vector4(), altC: 0, ruido: null, nvCor: new THREE.Vector3(), camX: new THREE.Vector3(), camZ: new THREE.Vector3(), nvoa: new THREE.Vector4(0, 0, .5, .4), chao: new THREE.Vector2(), tomS: new THREE.Vector3(.86, 1.02, 1.12), tomL: new THREE.Vector3(1.035, 1, .94), vel: new THREE.Vector2(), tp: 0, nit: 0, px: new THREE.Vector2(), prof: null, mV: new THREE.Matrix4(), mb: 0 };
  const finais = [{}, { COM_BRILHO: 1 }, { COM_BRILHO: 1, COM_AO: 1 }, { COM_BRILHO: 1, COM_VEL: 1 }, { COM_BRILHO: 1, COM_AO: 1, COM_VEL: 1 }, ...(MAXIMO ? [{ COM_BRILHO: 1, COM_AO: 1, COM_VEL: 1, COM_MB: 1, COM_FILME: 1 }] : [])].map(d => { const m = passe(FINAL, un); m.defines = { ...d, NV: CELULAR ? 5 : 8 }; if (CELULAR || MAXIMO) m.defines.COM_SUAVE = 1; return m; }), semSuave = MAXIMO ? (() => { const m = passe(FINAL, un); m.defines = { ...finais[5].defines }; delete m.defines.COM_SUAVE; m.uniforms = finais[0].uniforms; return m; })() : null; finais.forEach(m => { m.uniforms = finais[0].uniforms; }); const F = finais[0].uniforms; let alvoV = 0, alvoT = 0;

  let R = {}, q = 1, W = 1, H = 1; const sol = new THREE.Vector3(), fr = new THREE.Vector3(), VP = new THREE.Matrix4(), VPa = new THREE.Matrix4(), corR = new THREE.Color(1, 1, 1), leve = hdrLeve(renderer), ultP = new THREE.Vector3(), ultD = new THREE.Vector3(); let tem = false, ultZ = 0;
  // O cenário andou na tela o bastante para o borrão aparecer? Olha nove pontos, no fundo e a 8,5 m. Parado, o passe final pula a conta toda.
  const m4 = new THREE.Vector4();
  function mexeu(M, mb, pz) { for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const d of [1, (1 / 14 - pz.y) / pz.x]) { m4.set(x, y, d * 2 - 1, 1).applyMatrix4(M); if (!(m4.w > 0) || Math.hypot(x - m4.x / m4.w, y - m4.y / m4.w) * .5 * mb > .0009) return true; } return false; }
  let cortou = false;
  const api = {
    /** A câmera vai pular de lugar: o próximo quadro não tem passado, então não borra. */
    corta() { cortou = true; },
    nevoa: F.nvoa.value, nevoaCor: F.nvCor.value, set ruido(t) { F.ruido.value = t; }, ouro: 0,
    fenda: 0, fendaDir: new THREE.Vector3(0, 0, -1), // a fenda no céu também solta raios de luz
    get alvo() { return R.cena; },
    compila() { const t = alvo(1, 1); renderer.setRenderTarget(t); for (const m of [desce, sobe, raios, ao, amplia, ...(MAXIMO ? [junta, mostra, semSuave] : [])]) { malha.material = m; renderer.compile(cena, cam); } renderer.setRenderTarget(null); for (const m of finais) { malha.material = m; renderer.compile(cena, cam); } t.dispose(); },
    foco: new THREE.Vector3(), rio: false,
    /** Antes de desenhar a cena: empurra a câmera uma fração de ponto. termina() desfaz. */
    empurra(camera) { if (!R.hist || mexido) return; const [a, b] = PASSOS[vezJ++ % PASSOS.length], e = camera.projectionMatrix.elements; jx = a / R.cena.width; jy = b / R.cena.height; e8 = e[8]; e9 = e[9]; e[8] -= 2 * jx; e[9] -= 2 * jy; mexido = true; },
    tamanho(w, h, qual, esc = 1, semMs = false) {
      const WT = Math.max(1, w | 0), HT = Math.max(1, h | 0);
      F.nit.value = esc < 1 ? .45 : 0; // mais que isso realça o serrilhado das bordas
      w = Math.round(w * esc); h = Math.round(h * esc); F.px.value.set(1 / w, 1 / h);
      const velho = R.hist && R.hist[0].width === WT && R.hist[0].height === HT ? R.hist : null; if (velho) delete R.hist; Object.values(R).flat().forEach(t => { t.depthTexture?.dispose(); t.dispose(); }); q = qual; W = w; H = h; R = {};
      R.cena = alvo(w, h, { depthBuffer: true, samples: !q || semMs ? 0 : CELULAR || MAXIMO ? 2 : 4 }); if (esc < .99) { R.pronta = alvo(w, h, { type: THREE.UnsignedByteType }); amplia.uniforms.tam.value.set(w, h); } if (q === 2) { R.cena.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); R.ao = alvo(w / 2, h / 2, { format: THREE.RGFormat }); F.tam.value.set(w, h); }
      if (MAXIMO && q === 2 && R.pronta) { R.hist = velho || [0, 1].map(() => alvo(WT, HT, DEZ)); /* a imagem já está em 0..1: dez bits por cor bastam e pesam metade */ junta.uniforms.tI.value.set(R.cena.width, R.cena.height); junta.uniforms.tO.value.set(WT, HT); mostra.uniforms.px.value.set(1 / WT, 1 / HT); histNovo = !velho; } else velho?.forEach(t => t.dispose());
      if (q) { R.b = (MAXIMO ? [4, 8, 16, 32, 64] : [4, 8, 24]).map(d => alvo(w / d, h / d, leve)); R.raio = alvo(w / 8, h / 8, leve); }
    },
    hora(p) { F.vibra.value = p.vibra || 0; F.tomS.value.set(...(p.tomS || [.86, 1.02, 1.12])); F.tomL.value.set(...(p.tomL || [1.035, 1, .94])); F.lift.value.set(...p.lift); F.gama.value.set(...p.gamma); F.gain.value.set(...p.gain); F.satur.value = p.satur; F.contraste.value = p.contraste; F.vinheta.value = p.vinheta; F.expo.value = p.exposicao; corR.copy(p.halo); api.p = p; },
    velocidade(v, turbo) { alvoV = Math.min(1, Math.max(0, +v || 0)); alvoT = Math.min(1, Math.max(0, +turbo || 0)); },
    termina(camera, dt = .016) {
      if (mexido) { const e = camera.projectionMatrix.elements; e[8] = e8; e[9] = e9; mexido = false; } else jx = jy = 0;
      const V = F.vel.value, sv = 1 - Math.exp(-dt * 7), rv = Math.max(0, (alvoV - .4) / .6); V.x += (Math.min(1.25, rv * rv * .85 + alvoT * .55) - V.x) * sv; V.y += (alvoT - V.y) * sv; F.tp.value = (F.tp.value + dt) % 100;
      if (cortou) V.set(0, 0); // o borrão de corrida também não atravessa o corte
      const p = api.p;
      if (q) {
        const b = R.b; desce.uniforms.corte.value = 1.15; let ant = R.cena;
        for (const t of b) { desce.uniforms.t.value = ant.texture; desce.uniforms.px.value.set(1 / t.width, 1 / t.height).multiplyScalar(.5); corre(desce, t); desce.uniforms.corte.value = 0; ant = t; }
        // força dos raios: some quando o sol sai da tela
        const fenda = api.fenda > p.raios * .9, fonte = fenda ? api.fendaDir : p.disco, forca = fenda ? api.fenda * .2 : p.raios; if (fenda) corR.setRGB(.42, .10, 1.5); else corR.copy(p.halo);
        sol.copy(fonte).multiplyScalar(500).add(camera.position).project(camera); camera.getWorldDirection(fr); let f = fr.dot(fonte) > 0 ? forca * THREE.MathUtils.clamp(1.6 - Math.max(Math.abs(sol.x), Math.abs(sol.y)), 0, 1) : 0;
        F.solP.value.set(sol.x * .5 + .5, sol.y * .5 + .5, W / H, f); if (fenda) F.solN.value.set(.10, .01, .42); else F.solN.value.set(p.halo.r * .85, p.halo.g * .75, p.halo.b * .6).multiplyScalar(1 + (p.quente || 0) * .5);
        if (f > .001) { raios.uniforms.t.value = b[1].texture; raios.uniforms.sol.value.set(sol.x * .5 + .5, sol.y * .5 + .5); raios.uniforms.asp.value = W / H; corre(raios, R.raio); }
        F.bloom.value = p.bloom * (MAXIMO ? .8 : 1); sobe.uniforms.tr.value = R.raio.texture; sobe.uniforms.pr.value.set(.9 / R.raio.width, .9 / R.raio.height);
        const auto = renderer.autoClear; renderer.autoClear = false; for (let i = b.length - 1; i > 0; i--) { sobe.uniforms.t.value = b[i].texture; sobe.uniforms.px.value.set(.577 / b[i].width, .577 / b[i].height); if (i === 1 && f > .001) { const k = f * .375 / F.bloom.value; sobe.uniforms.kr.value.set(corR.r * k, corR.g * k, corR.b * k); } else sobe.uniforms.kr.value.set(0, 0, 0); corre(sobe, b[i - 1]); } renderer.autoClear = auto;
        F.tb.value = b[0].texture; 
        if (R.ao) { const e = camera.projectionMatrix.elements; F.prof.value = ao.uniforms.prof.value = R.cena.depthTexture; F.pz.value.set(2 / e[14], (e[10] - 1) / e[14]); F.tn.value.set(1 / e[0], 1 / e[5]); ao.uniforms.pz.value.copy(F.pz.value); ao.uniforms.tn.value.copy(F.tn.value); ao.uniforms.px.value.set(1 / R.ao.width, 1 / R.ao.height); if (R.hist) ao.uniforms.gira.value.set(vezJ % 4, (vezJ >> 2) % 4); ao.uniforms.esc.value = camera.projectionMatrix.elements[5] * .5; corre(ao, R.ao); F.ta.value = R.ao.texture; F.pa.value.set(1 / R.ao.width, 1 / R.ao.height); }
      }
      F.t.value = R.cena.texture; F.seed.value = (F.seed.value + 1.7) % 60; if (MAXIMO) { VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); { const d = camera.position.distanceTo(ultP), e = camera.projectionMatrix.elements[5]; if (cortou || !tem || d > 4 || d > .5 && d / Math.max(dt, .008) > 60 || camera.getWorldDirection(fr).dot(ultD) < .97 || Math.abs(e - ultZ) > .05) VPa.copy(VP); ultZ = e; ultD.copy(camera.getWorldDirection(fr)); }
        const M = F.mV.value.copy(VP).invert().premultiply(VPa), mb = Math.min(1.1, .011 / Math.max(dt, .004)) * (1 + .7 * Math.min(1, V.x)), cw = camera.matrixWorld.elements; F.altC.value = camera.position.y; F.camY.value.set(cw[4], cw[5], cw[6]); F.camX.value.set(cw[0], cw[1], cw[2]); F.camZ.value.set(cw[8], cw[9], cw[10]); F.chao.value.set(camera.position.x, camera.position.z); F.nvoa.value.y = F.tp.value; F.mb.value = mexeu(M, mb, F.pz.value) ? mb : 0; }
      if (!api.pula) corre(MAXIMO ? R.hist ? semSuave : finais[5] : finais[q && V.x > .015 ? q + 2 : q], R.pronta || null);
      if (R.hist) {
        const u = junta.uniforms, [de, para] = R.hist; if (cortou) histNovo = true; VPi.copy(VP).invert(); u.mV.value.multiplyMatrices(VPt, VPi); DF.makeTranslation(focoA.x - api.foco.x, focoA.y - api.foco.y, focoA.z - api.foco.z); u.mP.value.multiplyMatrices(VPt, DF).multiply(VPi);
        const cw = camera.matrixWorld.elements; u.camY.value.set(cw[1], cw[5], cw[9], camera.position.y); u.pz.value.copy(F.pz.value); u.tn.value.copy(F.tn.value); u.off.value.set(jx, jy); u.t.value = R.pronta.texture; u.hist.value = de.texture; u.prof.value = R.cena.depthTexture; u.novo.value = histNovo ? 1 : 0; u.rio.value = api.rio ? 1 : 0; corre(junta, para);
        mostra.uniforms.t.value = para.texture; mostra.uniforms.seed.value = F.seed.value; corre(mostra, null); desenhaNitidos(renderer, camera, R.cena.depthTexture, F.pz.value); R.hist = [para, de]; histNovo = false; VPt.copy(VP); focoA.copy(api.foco);
      } else if (R.pronta) { amplia.uniforms.t.value = R.pronta.texture; amplia.uniforms.seed.value = F.seed.value; corre(amplia, null); }
      if (MAXIMO) { VPa.copy(VP); ultP.copy(camera.position); tem = true; } cortou = false;
    },
  };
  return api;
}
