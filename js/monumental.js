// Materiales de los monumentos: relieve esculpido (atlas de data/relieve_*.jpg), sillería labrada, cristal con habitación detrás y piedra de molduras.
import { THREE, sube, pbr as pbr0 } from './base.js?v=585d43e2';
// los monumentos llevan más contraste y color que el resto: las sombras de la talla se leen desde el coche
const pbr = (o, x) => pbr0(o, { ...x, frag: (x.frag || '') + 'diffuseColor.rgb=pow(max(diffuseColor.rgb,vec3(0.)),vec3(1.16))*1.10;' });
const MARCO = 'vec3 nM=inverseTransformDirection(normalize(vNormal),viewMatrix);vec2 tM=vec2(-nM.z,nM.x)/max(length(nM.xz),1e-3);float hM=dot(vW.xz,tM);'; // eje horizontal de cada pared, en metros
const LAVADO = 'diffuseColor.rgb*=.93+.12*fbm(vW.xz*.11+vW.y*.17);diffuseColor.rgb*=mix(vec3(.90,.875,.835),vec3(1.),smoothstep(.12,.55,fbm(vec2((vW.x+vW.z)*.9,vW.y*.16))));';
export async function relieve(bufs, cal, ani) { // color, normal y máscara; en calidades bajas entran a la mitad de tamaño
  const N = cal.tex < 1024 ? 512 : cal.id === 'media' && cal.relieve === 0 ? 1024 : 2048, q = async (b, srgb) => { const im = await createImageBitmap(new Blob([b], { type: 'image/jpeg' }), N < 2048 ? { resizeWidth: N, resizeHeight: N, resizeQuality: 'high', colorSpaceConversion: 'none' } : { colorSpaceConversion: 'none' }), t = new THREE.Texture(im); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ani; t.needsUpdate = true; return sube(t); };
  const [n, c, m] = await Promise.all([q(bufs[0], 0), q(bufs[1], 1), q(bufs[2], 0)]); return { n, c, m };
}
export function monumental(M, R, PI, cal) {
  // relieve: el modelo trae las coordenadas del atlas; el tinte del vértice da el color de la piedra
  M.relieve = pbr({ map: R.c, roughness: .8, emissive: 0xffffff, emissiveIntensity: 1 }, { key: 'relv', uniforms: { tRn: { value: R.n }, tRm: { value: R.m } }, pars: 'uniform sampler2D tRn,tRm;',
    frag: 'vec3 rN=texture2D(tRn,vMapUv).xyz,rM=texture2D(tRm,vMapUv).xyz;diffuseColor.rgb*=mix(1.,rN.z,.85);diffuseColor.rgb*=mix(1.,.94+.11*fbm(vW.xz*.13+vW.y*.2),1.-rM.g);',
    normal: `{vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(vMapUv),s1=dFdy(vMapUv);vec3 q1p=cross(q1,normal),q0p=cross(normal,q0);vec3 T=q1p*s0.x+q0p*s1.x,B=-(q1p*s0.y+q0p*s1.y);float dt=max(dot(T,T),dot(B,B)),es=dt==0.?0.:inversesqrt(dt);vec2 k=(rN.xy*2.-1.)*1.25;normal=normalize(T*es*k.x+B*es*k.y+normal*max(rN.z,.6));}
     roughnessFactor=mix(mix(.82,.17,rM.b),.07,rM.g);roughnessFactor=mix(roughnessFactor,.30,rM.r);metalnessFactor=rM.r*.85;`,
    emis: '{float la=dot(vW.xz,vec2(.31,.27));float on=step(.38,h21(floor(vec2(la,vW.y*.24))+3.));totalEmissiveRadiance=rM.g*uNoche*diffuseColor.rgb*mix(vec3(.5,.3,.14),vec3(3.2,2.1,1.05),on)*(.6+.6*vMapUv.y);}' });
  // sillería: hiladas a soga con junta rehundida, canto achaflanado, tono propio de cada sillar y churretes de lluvia
  M.sillar = pbr({ ...PI, roughness: .84, normalScale: new THREE.Vector2(.5, .5) }, { key: 'sill', frag: `${MARCO}
   vec2 sQ=vec2(hM/1.12,vW.y/.56),sW=fwidth(sQ);sQ.x+=.5*mod(floor(sQ.y),2.)+.13*h21(vec2(floor(sQ.y),7.));vec2 sI=floor(sQ),sF=fract(sQ)-.5;float sK=1.-smoothstep(.16,.60,max(sW.x,sW.y)),sR=h21(sI+.5),sZ=h21(sI+17.);
   vec2 sD=(.5-abs(sF))*vec2(1.12,.56);vec2 sP=max(sW*vec2(1.12,.56),vec2(.022)),sV=(1.-smoothstep(vec2(0.),sP,sD))*.022/sP;float sJ=max(sV.x,sV.y);
   diffuseColor.rgb*=mix(1.,.84+.26*sR,sK);diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.05,1.,.93),vec3(.95,.985,1.03),sZ),sK);
   diffuseColor.rgb*=1.-.10*smoothstep(.45,.75,fbm(vec2(hM*.75,vW.y*.09)));diffuseColor.rgb*=.93+.14*fbm(vec2(hM,vW.y)*.9);
   diffuseColor.rgb*=1.-.52*sJ*sK;`,
    normal: `{vec2 b=smoothstep(vec2(.055),vec2(.012),sD)*sign(sF)*sK;vec3 nw=vec3(tM.x*b.x,b.y,tM.y*b.x)*.62;nw+=vec3(tM.x,0.,tM.y)*(sR-.5)*.05*sK;normal=normalize(normal+(viewMatrix*vec4(nw,0.)).xyz);}` });
  M.moldura = pbr({ ...PI, roughness: .8, normalScale: new THREE.Vector2(.45, .45) }, { key: 'mold', frag: LAVADO });
  M.estatua = pbr({ roughness: .5 }, { key: 'esta', frag: 'diffuseColor.rgb*=.95+.09*fbm(vW.xy*1.7+vW.z);diffuseColor.rgb*=mix(vec3(.80,.79,.75),vec3(1.),smoothstep(.15,.5,fbm(vec2((vW.x+vW.z)*2.2,vW.y*.35))));', luz: '{vec3 Vw=normalize(uCam-vW);reflectedLight.directDiffuse+=uSolCol*diffuseColor.rgb*vec3(1.,.74,.52)*pow(max(dot(-Vw,uSolDir),0.),3.)*.08;}' });
  M.patina = pbr({ roughness: .46, metalness: .30 }, { key: 'pati', frag: '{float v=smoothstep(.42,.68,fbm(vec2(vW.x+vW.z,vW.y*.5)*1.6));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.72+vec3(.035,.085,.065),v*.45);}' });
  // cristal: al otro lado hay una habitación con paredes, suelo, techo y cortinas; por fuera refleja el cielo
  M.cristal = pbr({ roughness: .06, metalness: 0, envMapIntensity: 1.7, emissive: 0xffffff, emissiveIntensity: 1 }, { key: 'cris', frag: `${MARCO}
   vec3 cV=normalize(vW-uCam),cC=vec3(0.);{vec3 d=vec3(dot(cV.xz,tM)/3.4,cV.y/3.6,max(-dot(cV,nM),.05)/4.2);vec2 q=vec2(hM/3.4,vW.y/3.6+.37),ce=floor(q),p=q-ce;float r1=h21(ce+.7),r2=h21(ce+5.3);
   vec3 t=vec3((d.x>0.?1.-p.x:p.x)/max(abs(d.x),1e-3),(d.y>0.?1.-p.y:p.y)/max(abs(d.y),1e-3),1./d.z);float m=min(t.x,min(t.y,t.z));vec3 h=vec3(p,0.)+d*m;
   vec3 pa=mix(vec3(.62,.50,.36),mix(vec3(.42,.50,.52),vec3(.58,.34,.26),step(.6,r1)),step(.35,r1));cC=m==t.z?pa*(.72+.28*step(.04,abs(h.x-.5)-.18)*step(h.y,.62)):m==t.x?pa*.72:d.y>0.?vec3(.78,.74,.66):vec3(.30,.19,.11);cC*=mix(1.,.42,h.z);
   float cu=smoothstep(.20+.14*r2,.17+.14*r2,min(p.x,1.-p.x))*step(.3,r2);cC=mix(cC,vec3(.74,.70,.62)*(.72+.28*sin(p.x*95.)),cu*.85);}
   diffuseColor.rgb=mix(vec3(.020,.028,.034),cC*.24,.9);`,
    emis: '{vec2 ce=floor(vec2(hM/3.4,vW.y/3.6+.37));float on=step(.46,h21(ce+9.1));totalEmissiveRadiance=uNoche*cC*on*vec3(2.6,1.75,.92)*(.75+.5*h21(ce+2.));}' });
  // fábrica: ladrillo aplantillado, llaga fina y algún ladrillo más tostado; revoco: cal o almagra con la mano del albañil apenas visible
  M.fabrica = pbr({ ...PI, roughness: .86, normalScale: new THREE.Vector2(.6, .6) }, { key: 'fabr', frag: `${MARCO}
   vec2 bQ=vec2(hM/.44,vW.y/.115),bW=fwidth(bQ);float bF=floor(bQ.y);bQ.x+=.5*mod(bF,2.);vec2 bI=floor(bQ),bf=.5-abs(fract(bQ)-.5),bP=max(bW,vec2(.05,.16)),bV=(1.-smoothstep(vec2(0.),bP,bf))*vec2(.05,.16)/bP;float bK=1.-smoothstep(.2,.9,max(bW.x,bW.y)),bR=h21(bI);
   diffuseColor.rgb*=mix(1.,.80+.34*bR,bK);diffuseColor.rgb*=mix(vec3(1.),vec3(.78,.70,.68),step(.90,bR)*bK);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.5+vec3(.24,.19,.13),max(bV.x,bV.y)*.62*max(bK,.25));
   diffuseColor.rgb*=.95+.10*fbm(vec2(hM,vW.y)*.35);diffuseColor.rgb*=1.-.10*smoothstep(.5,.8,fbm(vec2(hM*.8,vW.y*.08)));` });
  M.revoco = pbr({ ...PI, roughness: .88, normalScale: new THREE.Vector2(.35, .35) }, { key: 'revo', frag: 'diffuseColor.rgb*=.955+.075*fbm(vW.xz*.5+vW.y*.6);diffuseColor.rgb*=1.-.07*smoothstep(.5,.8,fbm(vec2((vW.x+vW.z)*.9,vW.y*.12)));' });
  // teja árabe: canales y cobijas con su sombra, hiladas solapadas y piezas de distinto cocido
  M.arabe = pbr({ ...PI, roughness: .88 }, { key: 'arab', frag: `vec3 nT=inverseTransformDirection(normalize(vNormal),viewMatrix);vec2 aT=normalize(nT.xz+vec2(1e-4,0.)),lT=vec2(-aT.y,aT.x);float cT=dot(vW.xz,lT)/.27,dT=dot(vW.xz,aT)/.40,wT=fwidth(cT),kT=1.-smoothstep(.25,.95,wT);float oT=cos(6.2832*cT);
   diffuseColor.rgb*=mix(.90,.70+.36*(.5+.5*oT),kT);diffuseColor.rgb*=mix(1.,.80+.36*h21(floor(vec2(cT+.5,dT))),kT);diffuseColor.rgb*=1.-.30*smoothstep(.16,.0,fract(dT))*(1.-smoothstep(.2,.7,fwidth(dT)));diffuseColor.rgb*=.93+.14*fbm(vW.xz*.6);`,
    normal: '{float s=-sin(6.2832*cT)*kT*.75;normal=normalize(normal-(viewMatrix*vec4(lT.x*s,0.,lT.y*s,0.)).xyz);}' });
}
export const DE = { piedra: 'moldura', vidrio: 'cristal', marmol: 'estatua', bronce: 'patina', ladrillo: 'fabrica', liso: 'revoco', teja: 'arabe' }; // en los monumentos, cada material de siempre pasa a su versión cuidada
