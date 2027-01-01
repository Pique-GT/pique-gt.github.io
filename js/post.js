// Posproceso HDR propio: SSAO + luz volumétrica (marcha por el mapa de sombras) + niebla + bloom + motion blur + corrección de color.
import { THREE, U } from './base.js?v=cf964fae';
import { CIELO_GLSL } from './cielo.js?v=cf964fae';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
// Resolución en marcha: se dibuja en una esquina de los lienzos (fracción `esc`) y todo lo demás lee solo esa parte. Cambiarla no reserva memoria ni da tirones.
const T2 = 'uniform vec4 uF;vec4 T2(sampler2D t,vec2 u){return texture2D(t,clamp(u,vec2(0.),uF.zw)*uF.xy);}\n';
const COM = 'precision highp float;varying vec2 v;'+T2+'uniform sampler2D tD;uniform mat4 iP,iV;uniform vec2 px;\nvec3 vp(vec2 u){float d=T2(tD,u).x;vec4 p=iP*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}\nfloat ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n';
const NMB = '#ifndef NMB\n#define NMB 12\n#define TMB .034\n#endif\n';
const FR = { value: new THREE.Vector4(1, 1, 1, 1) };
const pase = (fs, u, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: Object.assign(u, { uF: FR }), depthTest: false, depthWrite: false, ...extra });
export class Post {
  constructor(r, cielo, ag = 0) {
    this.r = r; this.cielo = cielo; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.es = new THREE.Scene(); this.es.add(this.q);
    const g = this.g = { tD: { value: null }, iP: { value: new THREE.Matrix4() }, iV: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() } }; const n = v => ({ value: v });
    this.mAO = pase(COM + `#include <packing>
uniform sampler2D tS;uniform mat4 mS,P;uniform vec3 sol,cam;uniform float vol,fr,tShadow;
// siempre al centro de un punto de la imagen: leer entre dos daba inclinaciones falsas y rayas en el asfalto
vec2 ce(vec2 x){return(floor(x/px)+.5)*px;}
void main(){vec2 v0=ce(v);float d=T2(tD,v0).x;vec3 p=vp(v0);float ao=1.;float jit=ign(gl_FragCoord.xy);
 if(d<1.&&-p.z<130.){vec3 a=vp(v0+vec2(px.x,0.))-p,b=p-vp(v0-vec2(px.x,0.)),c=vp(v0+vec2(0.,px.y))-p,e=p-vp(v0-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
  float R=.9+min(-p.z*.03,1.6),oc=0.;vec2 rs=vec2(P[0][0],P[1][1])*R/-p.z*.5;
  for(int i=0;i<10;i++){float f=(float(i)+.5+jit*.8)/10.,an=(float(i)*2.399963+jit*6.2831);vec2 u=ce(v0+vec2(cos(an),sin(an))*rs*f);vec3 s=vp(u)-p;float l=dot(s,s);oc+=max(dot(s,n)-.02-.002*-p.z,0.)/(l+.02)*smoothstep(R*R*2.,0.,l);}
  ao=clamp(1.-oc*.20*R,0.,1.);}
 float L=0.;if(vol>0.){vec3 w=(iV*vec4(p,1.)).xyz,dir=w-cam;float D=min(length(dir),150.);dir=normalize(dir);const int N=14;float st=D/float(N),t=st*jit;for(int i=0;i<N;i++){vec3 q=cam+dir*t;vec4 s=mS*vec4(q,1.);s.xyz/=s.w;float vis=1.;if(all(greaterThan(s.xyz,vec3(0.)))&&all(lessThan(s.xyz,vec3(1.))))vis=step(s.z-.0006,unpackRGBAToDepth(texture2D(tS,s.xy)));L+=vis*st*exp(-t*.006);t+=st;}
  float mu=dot(dir,sol),gg=.62;L*=(1.-gg*gg)/pow(1.+gg*gg-2.*gg*mu,1.5)*.0011*vol;}
 gl_FragColor=vec4(ao,L,-p.z/600.,1.);}`, { ...g, tS: n(null), mS: n(new THREE.Matrix4()), P: n(new THREE.Matrix4()), sol: U.uSolDir, cam: U.uCam, vol: n(1), fr: n(0) });
    this.mBl = pase('precision highp float;varying vec2 v;'+T2+'uniform sampler2D t;uniform vec2 d;void main(){vec4 c=T2(t,v);vec2 s=c.rg*.3;float w=.3;for(int i=1;i<4;i++){float f=float(i);for(int k=-1;k<2;k+=2){vec4 q=T2(t,v+d*f*float(k));float g=(.26-f*.06)*exp(-abs(q.b-c.b)*600./(1.+c.b*60.));s+=q.rg*g;w+=g;}}gl_FragColor=vec4(s/w,c.b,1.);}', { t: n(null), d: n(new THREE.Vector2()) });
    this.mDn = pase('precision highp float;varying vec2 v;'+T2+'uniform sampler2D t;uniform vec2 p;uniform float um;void main(){vec3 s=vec3(0.);for(int x=-1;x<2;x+=2)for(int y=-1;y<2;y+=2){vec3 c=min(T2(t,v+vec2(x,y)*p).rgb,vec3(24.));s+=c;}s*=.25;if(um>0.){float l=max(s.r,max(s.g,s.b));s*=max(l-um,0.)/max(l,.001);}gl_FragColor=vec4(s,1.);}', { t: n(null), p: n(new THREE.Vector2()), um: n(1) });
    this.mUp = pase('precision highp float;varying vec2 v;'+T2+'uniform sampler2D t;uniform vec2 p;void main(){vec3 s=T2(t,v).rgb*4.;s+=(T2(t,v+vec2(p.x,0.)).rgb+T2(t,v-vec2(p.x,0.)).rgb+T2(t,v+vec2(0.,p.y)).rgb+T2(t,v-vec2(0.,p.y)).rgb)*2.;s+=T2(t,v+p).rgb+T2(t,v-p).rgb+T2(t,v+vec2(p.x,-p.y)).rgb+T2(t,v+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(s/16.,1.);}', { t: n(null), p: n(new THREE.Vector2()) }, { blending: THREE.AdditiveBlending, transparent: true });
    this.mFin = pase(COM + NMB + CIELO_GLSL + `uniform sampler2D tC,tA,tB;uniform mat4 pV,iC;uniform vec3 cam,solP;uniform vec4 caja;uniform float aoOn,mb,niebla,expo,velo,tt,gris,aber;uniform vec3 volC;
vec3 aces(vec3 x){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(b*x,0.,1.);}
vec3 saca(vec2 u){vec3 c=T2(tC,u).rgb;if(aoOn>.5){vec2 a=T2(tA,u).rg;c=c*mix(1.,a.r,.85)+volC*a.g;}return c;}
void main(){float d=T2(tD,v).x;vec4 h=iP*vec4(vec3(v,d)*2.-1.,1.);vec3 p=h.xyz/h.w,w=(iV*vec4(p,1.)).xyz;vec2 vel=vec2(0.);
 if(mb>0.){vec4 o=pV*vec4(d<1.?w:cam+normalize(w-cam)*900.,1.);vel=(v-(o.xy/o.w*.5+.5))*mb;vec3 l=(iC*vec4(w,1.)).xyz;if(abs(l.x)<caja.x&&l.y>-.02&&l.y<caja.y&&abs(l.z)<caja.z)vel=vec2(0.);float m=length(vel);vel*=min(1.,TMB/max(m,1e-5));}
 vec3 c=saca(v);float j=ign(gl_FragCoord.xy);
 if(dot(vel,vel)>1e-7){float s=1.;for(int i=0;i<NMB;i++){vec2 u=v-vel*((float(i)+.5+(j-.5)*.45)/float(NMB)-.25);float dd=T2(tD,u).x;vec4 hh=iP*vec4(vec3(u,dd)*2.-1.,1.);vec3 l=(iC*iV*vec4(hh.xyz/hh.w,1.)).xyz;if(abs(l.x)<caja.x&&l.y>-.02&&l.y<caja.y&&abs(l.z)<caja.z)continue;c+=saca(u);s+=1.;}c/=s;}
 if(aber>0.){vec2 r=(v-.5)*dot(v-.5,v-.5)*aber;c.r=mix(c.r,saca(v+r).r,.6);c.b=mix(c.b,saca(v-r).b,.6);}
 vec3 dir=normalize(w-cam);if(d<1.){float D=length(w-cam);float f=1.-exp(-max(D-90.,0.)*niebla*exp(-max(w.y-cam.y-6.,0.)*.012));vec3 fd=normalize(vec3(dir.x,max(dir.y,.0)*.5+.02,dir.z));c=mix(c,cieloBase(fd),f);}
 c+=T2(tB,v).rgb*.11;
 c*=expo; // --- corrección de color: exposición, balance por zonas, ACES, saturación, viñeta y grano
 float lu=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(lu),c,1.15);c=mix(c*vec3(.93,1.0,1.10),c*vec3(1.05,1.0,.95),smoothstep(.02,.9,lu));c=aces(c*1.18);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.32);
 vec2 q=v-.5;c*=1.-dot(q,q)*(.46+velo*.32);c+=(j-.5)/255.;c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.02,1.,.96),gris);gl_FragColor=vec4(c,1.);}`, { ...g, ...cielo.u, tC: n(null), tA: n(null), tB: n(null), pV: n(new THREE.Matrix4()), iC: n(new THREE.Matrix4()), cam: U.uCam, caja: n(new THREE.Vector4(1.25, 1.6, 2.75, 0)), aoOn: n(1), mb: n(1), niebla: n(.002), expo: n(1), velo: n(0), tt: n(0), gris: n(0), aber: n(.25), volC: n(new THREE.Vector3()), solP: n(new THREE.Vector3()) });
    // Suavizado de bordes sobre la imagen ya revelada: el del dibujo se hace en luz lineal y los bordes muy contrastados (barandillas, balcones) seguían en escalera
    this.mFx = pase(`precision highp float;varying vec2 v;${T2}#ifdef AG
vec3 ag(vec3 c,vec3 m,vec3 x,vec3 y,vec3 z,vec3 w){vec3 lo=min(m,min(min(x,y),min(z,w))),hi=max(m,max(max(x,y),max(z,w)));return clamp(c+(c-(x+y+z+w)*.25)*AG,lo-.02,hi+.02);}
#else
#define ag(c,m,x,y,z,w) (c)
#endif
uniform sampler2D t;uniform vec2 p;float l(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){vec3 m=T2(t,v).rgb;vec3 sa=T2(t,v+vec2(-.5,-.5)*p).rgb,sb=T2(t,v+vec2(.5,-.5)*p).rgb,sc=T2(t,v+vec2(-.5,.5)*p).rgb,sd=T2(t,v+vec2(.5,.5)*p).rgb;float M=l(m),a=l(sa),b=l(sb),c=l(sc),d=l(sd),lo=min(M,min(min(a,b),min(c,d))),hi=max(M,max(max(a,b),max(c,d)));
 if(hi-lo<max(.035,hi*.09)){gl_FragColor=vec4(ag(m,m,sa,sb,sc,sd),1.);return;}vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=1./(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03,.008));g=clamp(g*r,-6.,6.)*p;
 vec3 A=.5*(T2(t,v+g*(-1./6.)).rgb+T2(t,v+g*(1./6.)).rgb),B=A*.5+.25*(T2(t,v-g*.5).rgb+T2(t,v+g*.5).rgb);float k=l(B);gl_FragColor=vec4(ag(k<lo||k>hi?A:B,m,sa,sb,sc,sd),1.);}`, { t: n(null), p: n(new THREE.Vector2()) });
    if (ag) { this.ag = ag; this.mFx.defines = { AG: ag.toFixed(2) }; } // ordenador: el lienzo va a los puntos de la pantalla y la escena a los que aguante la gráfica; al ampliarla se le devuelve el filo
    this.bl = []; this.prev = new THREE.Matrix4(); this.f = 0; this.fr = 1;
  }
  tam(w, h, cal) {
    this.cal = cal; if (cal.mb && this.nmb !== cal.mb) { this.nmb = cal.mb; this.mFin.defines = { NMB: cal.mb, TMB: cal.mb > 16 ? '.05' : '.034' }; this.mFin.needsUpdate = true; } [this.rt, this.a, this.b, this.ld, ...this.bl].forEach(t => t && t.dispose()); this.ld = cal.msaa || this.ag ? new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }) : null; const HF = THREE.HalfFloatType, op = { type: HF, depthBuffer: false };
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: HF, samples: cal.msaa }); this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    const k = cal.ao || 2, aw = Math.ceil(w / k), ah = Math.ceil(h / k); this.a = new THREE.WebGLRenderTarget(aw, ah, op); this.b = new THREE.WebGLRenderTarget(aw, ah, op); this.bl = []; let bw = w >> 1, bh = h >> 1; for (let i = 0; i < (cal.halo || 6) && bw > 6 && bh > 6; i++, bw >>= 1, bh >>= 1) this.bl.push(new THREE.WebGLRenderTarget(bw, bh, op)); this.nuevo = true; this.usa(this.fr);
  }
  // fracción de los lienzos que se usa (1 = todo)
  usa(f) { this.fr = f; const W = this.rt.width, H = this.rt.height, w = this.w = Math.max(8, Math.round(W * f)), h = this.h = Math.max(8, Math.round(H * f)), x = w / W, y = h / H; FR.value.set(x, y, 1 - 1 / w, 1 - 1 / h); for (const t of [this.rt, this.a, this.b, this.ld, ...this.bl]) if (t) t.viewport.set(0, 0, t === this.rt || t === this.ld ? w : t.width * x, t === this.rt || t === this.ld ? h : t.height * y); this.g.px.value.set(1 / w, 1 / h); }
  dibuja(m, t) { this.q.material = m; this.r.setRenderTarget(t); if (!m.transparent) this.r.clear(true, false, false); /* se va a tapar entero: borrarlo es gratis; sin esto un móvil vuelve a leer de memoria lo que había */ this.r.render(this.es, this.cam); }
  render(esc, cam, x) {
    const r = this.r, C = this.cal, F = this.mFin.uniforms, A = this.mAO.uniforms, g = this.g; r.autoClear = true; r.setRenderTarget(this.rt); r.render(esc, cam); r.autoClear = false; r.info.autoReset = false; if (this.suelta) { r.setRenderTarget(null); r.getContext().flush(); } /* la gráfica empieza ya con la escena mientras se prepara el resto */
    g.tD.value = this.rt.depthTexture; g.iP.value.copy(cam.projectionMatrixInverse); g.iV.value.copy(cam.matrixWorld); this.f = (this.f + 1) % 64; const am = this.cielo.a, sh = this.cielo.sol.shadow;
    if (C.ao) { A.tS.value = sh.map ? sh.map.texture : null; A.mS.value.multiplyMatrices(sh.camera.projectionMatrix, sh.camera.matrixWorldInverse).premultiply(MED); A.P.value.copy(cam.projectionMatrix); A.vol.value = C.vol && sh.map ? am.vol : 0; A.fr.value = this.f; this.dibuja(this.mAO, this.a); const B = this.mBl.uniforms; B.t.value = this.a.texture; B.d.value.set(1 / this.a.viewport.z, 0); this.dibuja(this.mBl, this.b); B.t.value = this.b.texture; B.d.value.set(0, 1 / this.a.viewport.w); this.dibuja(this.mBl, this.a); }
    const D = this.mDn.uniforms, P = this.mUp.uniforms; let s = this.rt; if (!this.medio || this.nuevo || x.corte || this.f & 1) { this.bl.forEach((t, i) => { D.t.value = s.texture; D.p.value.set(.5 / s.viewport.z * 1.5, .5 / s.viewport.w * 1.5); D.um.value = i ? 0 : (am.noche ? .85 : 1.35); this.dibuja(this.mDn, t); s = t; }); for (let i = this.bl.length - 1; i > 0; i--) { P.t.value = this.bl[i].texture; P.p.value.set(1 / this.bl[i].viewport.z, 1 / this.bl[i].viewport.w); this.dibuja(this.mUp, this.bl[i - 1]); } }
    const pv = this._pv ||= new THREE.Matrix4(); pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (this.nuevo || x.corte) this.prev.copy(pv); this.nuevo = false;
    F.tC.value = this.rt.texture; F.tA.value = this.a.texture; F.tB.value = this.bl[0].texture; F.pV.value.copy(this.prev); F.iC.value.copy(x.iC); F.aoOn.value = C.ao ? 1 : 0; F.mb.value = C.mb ? x.mb : 0; F.niebla.value = am.niebla; F.expo.value = am.expo; F.velo.value = x.velo; F.tt.value = this.f; F.gris.value = x.gris || 0; F.aber.value = C.aber * (1 + x.velo); F.volC.value.fromArray(am.sol).multiplyScalar(.9); this.dibuja(this.mFin, this.ld); if (this.ld) { const X = this.mFx.uniforms; X.t.value = this.ld.texture; X.p.value.set(1 / this.w, 1 / this.h); this.dibuja(this.mFx, null); } this.prev.copy(pv);
  }
}
const MED = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
