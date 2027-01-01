// El menú es un escaparate: el coche aparcado delante de un monumento, con más definición que en carrera, y el suelo recién regado que lo refleja.
import { THREE, U } from './base.js?v=cf964fae';
const R = 11;
export class Escaparate {
  constructor(esc) {
    this.n = new THREE.Vector3(0, 1, 0); this.p = new THREE.Vector3();
    this.m = new THREE.Mesh(new THREE.CircleGeometry(R, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uRefl: U.uRefl, uReflM: U.uReflM, uCam: U.uCam, uNoche: U.uNoche },
      vertexShader: 'uniform mat4 uReflM;varying vec3 w;varying vec4 q;varying vec2 l;void main(){l=position.xz;vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;q=uReflM*a;gl_Position=projectionMatrix*viewMatrix*a;}',
      fragmentShader: `uniform sampler2D uRefl;uniform vec3 uCam;uniform float uNoche;varying vec3 w;varying vec4 q;varying vec2 l;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 s=q.xy/q.w*.5+.5;float ch=smoothstep(.30,.72,n(l*.42+3.)*.65+n(l*1.3)*.35);vec2 o=(vec2(n(l*9.),n(l*9.+7.))-.5)*mix(.010,.003,ch);vec3 c=vec3(0.);float a=0.;for(int i=-2;i<3;i++){float g=1.-abs(float(i))*.3;c+=textureLod(uRefl,clamp(s+o+vec2(0.,float(i)*mix(.006,.0015,ch)),.002,.998),mix(2.2,.6,ch)).rgb*g;a+=g;}c/=a;
 float F=.04+.96*pow(1.-max(normalize(uCam-w).y,0.),5.);float k=clamp(F*1.0+.09,0.,.46)*mix(.40,1.,ch)*smoothstep(${R.toFixed(1)},${(R * .42).toFixed(1)},length(l));gl_FragColor=vec4(min(c,vec3(12.)),k);}` }));
    this.m.visible = false; this.m.renderOrder = 1; this.m.frustumCulled = false; this.m.userData.noRefl = true; esc.add(this.m);
  }
  // en el suelo bajo el coche, con la misma cuesta que la calle
  coloca(c) { const p = c.p, g = p.pend || 0; this.n.set(-p.tx * g, 1, -p.tz * g).normalize(); this.p.set(c.x, c.y + .012, c.z); this.m.position.copy(this.p); this.m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), this.n); }
}
