// Estanque del Retiro: ecuación de ondas 2D (estelas, chapoteo, empuje del aire del coche) + olas Gerstner + reflejo planar.
import { THREE, U, RUIDO } from './base.js?v=299de960';
import { CIELO_GLSL } from './cielo.js?v=299de960';
const OL = [[.9, .4, 7.5, .045], [-.5, .85, 4.8, .032], [.25, -.95, 3.1, .020], [-.95, -.3, 2.1, .012]].map(([x, z, l, a]) => { const n = Math.hypot(x, z), k = 2 * Math.PI / l; return { x: x / n, z: z / n, k, a, w: Math.sqrt(9.81 * k) * .55 }; });
const G = OL.map(o => `{float f=dot(p,vec2(${o.x.toFixed(4)},${o.z.toFixed(4)}))*${o.k.toFixed(4)}-uT*${o.w.toFixed(4)};float s=sin(f),c=cos(f);h+=${o.a.toFixed(4)}*s;n+=vec2(${o.x.toFixed(4)},${o.z.toFixed(4)})*${(o.a * o.k).toFixed(4)}*c;q+=vec2(${o.x.toFixed(4)},${o.z.toFixed(4)})*${(o.a * .7).toFixed(4)}*c;}`).join('\n');
const FS = /* glsl */`
uniform float uT,uReflOn,uPeq;uniform sampler2D uRefl,tH;uniform vec4 uR;uniform vec3 uCam,uSolDir,uSolCol;varying vec3 vW;varying vec4 vP;
void main(){vec2 p=vW.xz;float h=0.;vec2 n=vec2(0.),q=vec2(0.);${G} vec2 u=(p-uR.xy)*uR.zw,e=vec2(1.6)*uR.zw; float a=0.;
 if(uPeq<.5){a=texture2D(tH,u).r;n+=vec2(texture2D(tH,u+vec2(e.x,0.)).r-texture2D(tH,u-vec2(e.x,0.)).r,texture2D(tH,u+vec2(0.,e.y)).r-texture2D(tH,u-vec2(0.,e.y)).r)*.55;}else n*=.6;
 float dist=length(uCam-vW),det=1./(1.+dist*.03);vec2 w1=p*1.6+vec2(uT*.35,uT*.2),w2=p*3.7-vec2(uT*.3,-uT*.42);n+=det*(vec2(vn(w1)-vn(w1-vec2(.12,0.)),vn(w1)-vn(w1-vec2(0.,.12)))*1.1+vec2(vn(w2)-vn(w2-vec2(.12,0.)),vn(w2)-vn(w2-vec2(0.,.12)))*.7);
 vec3 N=normalize(vec3(-n.x,1.,-n.y)),V=normalize(uCam-vW),R=reflect(-V,N);R.y=abs(R.y);float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);
 vec3 rc=cielo(R);if(uReflOn>.5){vec2 s=vP.xy/vP.w*.5+.5+N.xz*.075;rc=texture2D(uRefl,clamp(s,.002,.998)).rgb;}
 vec3 fondo=mix(vec3(.045,.12,.085),vec3(.02,.065,.06),.5+.5*vn(p*.08))*(.25+max(uSolDir.y,0.)*1.1)*(cNoche>.5?.10:1.);
 vec3 sss=uSolCol*vec3(.10,.30,.20)*pow(max(dot(V,-uSolDir),0.)*.5+.5,3.)*max(h*4.+a*1.2+.12,0.)*.22;                     // dispersión en la cresta
 vec3 H=normalize(V+uSolDir);float sp=pow(max(dot(N,H),0.),420.)*14.+pow(max(dot(N,H),0.),60.)*.35;
 vec3 c=mix(fondo+sss,rc,F)+uSolCol*sp*(F*1.8+.05);float es=smoothstep(.16,.42,abs(a)+length(n)*.10-.05)*vn(p*5.+uT);c=mix(c,(uSolCol*.12+uHoriz*.55),es*.5);
 gl_FragColor=vec4(c,1.);}`;
export class Agua {
  constructor(esc, d, cielo, nivel, olas = true) {
    this.esc = esc; if (!olas) return this.quieta(d, cielo); const w = d.water[0]; /* el estanque del Parterre */ const P = this.P = []; for (let i = 0; i < w[0].length; i += 2) P.push([w[0][i], -w[0][i + 1]]);
    const xs = P.map(p => p[0]), zs = P.map(p => p[1]), x0 = this.x0 = Math.min(...xs) - 2, x1 = Math.max(...xs) + 2, z0 = this.z0 = Math.min(...zs) - 2, z1 = Math.max(...zs) + 2; const D = this.D = .55, nx = this.nx = Math.ceil((x1 - x0) / D), nz = this.nz = Math.ceil((z1 - z0) / D); this.y = nivel;
    const M = this.M = new Uint8Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) M[j * nx + i] = this.dentro(x0 + (i + .5) * D, z0 + (j + .5) * D) ? 1 : 0;
    this.h = new Float32Array(nx * nz); this.v = new Float32Array(nx * nz); this.hf = new Uint16Array(nx * nz); this.t = new THREE.DataTexture(this.hf, nx, nz, THREE.RedFormat, THREE.HalfFloatType); this.t.magFilter = this.t.minFilter = THREE.LinearFilter; this.t.needsUpdate = true;
    const V = [], I = [], id = new Int32Array((nx + 1) * (nz + 1)).fill(-1); const at = (i, j) => { const k = j * (nx + 1) + i; if (id[k] < 0) { id[k] = V.length / 3; V.push(x0 + i * D, 0, z0 + j * D); } return id[k]; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { let s = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) s |= M[(j + a) * nx + i + b] || 0; if (s) { const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), e = at(i + 1, j + 1); I.push(a, c, b, b, c, e); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I);
    const u = { ...cielo.u, uT: U.uT, uReflOn: U.uReflOn, uRefl: U.uRefl, uReflM: U.uReflM, uCam: U.uCam, uSolDir: U.uSolDir, uSolCol: U.uSolCol, tH: { value: this.t }, uR: { value: new THREE.Vector4(x0, z0, 1 / (nx * D), 1 / (nz * D)) }, uPeq: { value: 0 } };
    const mk = peq => new THREE.ShaderMaterial({ uniforms: { ...u, uPeq: { value: peq } }, vertexShader: `uniform float uT,uPeq;uniform sampler2D tH;uniform vec4 uR;uniform mat4 uReflM;varying vec3 vW;varying vec4 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vec2 p=w.xz;float h=0.;vec2 n=vec2(0.),q=vec2(0.);if(uPeq<.5){${G} w.y+=h+texture2D(tH,(p-uR.xy)*uR.zw).r;w.xz-=q*.6;}vW=w.xyz;vP=uReflM*vec4(w.x,w.y,w.z,1.);gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: CIELO_GLSL + (peq ? FS.replace('uReflOn>.5', 'false') : FS) });
    this.malla = new THREE.Mesh(g, mk(0)); this.malla.position.y = nivel; this.malla.frustumCulled = false; this.peq = mk(1); esc.add(this.malla); this.malla.userData.noRefl = true;
    for (const q of d.water) if (q !== w) { const s = new THREE.Shape(); for (let i = 0; i < q[0].length; i += 2) s[i ? 'lineTo' : 'moveTo'](q[0][i], q[0][i + 1]); this.pon(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), 0, q[1] + .12, 0); }
  }
  // ciudad sin estanque interactivo: ríos, rías y fuentes con el agua sencilla
  quieta(d, cielo) {
    this.y = 0; this.malla = new THREE.Object3D(); const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; const u = { ...cielo.u, uT: U.uT, uReflOn: { value: 0 }, uRefl: { value: t }, uReflM: U.uReflM, uCam: U.uCam, uSolDir: U.uSolDir, uSolCol: U.uSolCol, tH: { value: t }, uR: { value: new THREE.Vector4(0, 0, 0, 0) }, uPeq: { value: 1 } };
    this.peq = new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'uniform mat4 uReflM;varying vec3 vW;varying vec4 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vP=vec4(0.);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: CIELO_GLSL + FS.replace('uReflOn>.5', 'false').replace('cNoche>.5?.10:1.', 'cNoche>.5?.55:1.').replace('F=.02+.98*', 'F=.02+.62*').replace('vec3(.045,.12,.085),vec3(.02,.065,.06)', 'vec3(.040,.150,.165),vec3(.018,.085,.110)').replace('else n*=.6;', 'else{float dq=length(uCam-vW);n*=.5/(1.+dq*dq*.0016);vec2 g1=p*.13+vec2(uT*.07,0.),g2=p*.031-vec2(0.,uT*.02);n+=.09*vec2(vn(g1)-.5,vn(g1.yx+7.)-.5)+.05*vec2(vn(g2)-.5,vn(g2.yx+3.)-.5);}') }); /* río: el oleaje regular haría rayas de lejos */
    for (const q of d.water) { const s = new THREE.Shape(); for (let i = 0; i < q[0].length; i += 2) s[i ? 'lineTo' : 'moveTo'](q[0][i], q[0][i + 1]); this.pon(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), 0, q[1], 0); }
  }
  pon(g, x, y, z) { const m = new THREE.Mesh(g, this.peq); m.position.set(x, y, z); this.esc.add(m); return m; }
  dentro(x, z) { let r = false; const P = this.P; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; }
  altura(x, z) { let h = 0; for (const o of OL) h += o.a * Math.sin((x * o.x + z * o.z) * o.k - U.uT.value * o.w); const i = (x - this.x0) / this.D | 0, j = (z - this.z0) / this.D | 0; if (i > 0 && j > 0 && i < this.nx && j < this.nz) h += this.h[j * this.nx + i]; return h + this.y; }
  empuja(x, z, f, r = 2) { const nx = this.nx, i0 = (x - this.x0) / this.D, j0 = (z - this.z0) / this.D, R = Math.ceil(r); for (let j = Math.max(1, j0 - R | 0); j <= Math.min(this.nz - 2, j0 + R); j++) for (let i = Math.max(1, i0 - R | 0); i <= Math.min(nx - 2, i0 + R); i++) { const k = j * nx + i; if (this.M[k]) { const d2 = (i - i0) ** 2 + (j - j0) ** 2; this.v[k] += f * Math.exp(-d2 / (r * r) * 2); } } }
  paso(dt) {
    const { nx, nz, h, v, M } = this, c = 3.2 / (this.D * this.D) * Math.min(dt, 1 / 40), am = Math.exp(-dt * .42), d = Math.min(dt, 1 / 40);
    for (let j = 1; j < nz - 1; j++) for (let i = 1, k = j * nx + 1; i < nx - 1; i++, k++) if (M[k]) { const a = h[k]; v[k] = (v[k] + c * ((M[k - 1] ? h[k - 1] : a) + (M[k + 1] ? h[k + 1] : a) + (M[k - nx] ? h[k - nx] : a) + (M[k + nx] ? h[k + nx] : a) - 4 * a)) * am; }
    const F = THREE.DataUtils.toHalfFloat, o = this.hf; for (let k = 0; k < h.length; k++) if (M[k]) { let q = h[k] + v[k] * d; q = q > .9 ? .9 : q < -.9 ? -.9 : q; h[k] = q; o[k] = F(q); }
    for (let j = 1; j < nz - 1; j++) for (let k = j * nx + 1, e = k + nx - 2; k < e; k++) if (!M[k]) o[k] = M[k - 1] ? o[k - 1] : M[k + 1] ? o[k + 1] : M[k - nx] ? o[k - nx] : o[k + nx];
    this.t.needsUpdate = true;
  }
}
// Reflejo planar compartido: agua (plano horizontal) o calle mojada (plano tangente a la rasante bajo el coche)
export class Espejo {
  constructor(r) { this.r = r; this.cam = new THREE.PerspectiveCamera(); this.pl = new THREE.Plane(); }
  tam(w, h, msaa) { this.msaa = msaa; this.rt && this.rt.dispose(); this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.msaa || 0, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); U.uRefl.value = this.rt.texture; }
  render(esc, cam, p, n, oculta, antes) {
    const c = this.cam, V = THREE.Vector3, vw = new V().setFromMatrixPosition(cam.matrixWorld), v = vw.clone().sub(p); v.sub(n.clone().multiplyScalar(2 * v.dot(n))); const pos = v.add(p), f = new V(0, 0, -1).applyQuaternion(cam.quaternion), up = new V(0, 1, 0).applyQuaternion(cam.quaternion); f.reflect(n); up.reflect(n); c.position.copy(pos); c.up.copy(up); c.lookAt(pos.clone().add(f)); c.near = cam.near; c.far = 420; c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix); U.uReflM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    this.pl.setFromNormalAndCoplanarPoint(n, p).applyMatrix4(c.matrixWorldInverse); const P = c.projectionMatrix.elements, k = this.pl, cp = new THREE.Vector4(k.normal.x, k.normal.y, k.normal.z, k.constant), q = new THREE.Vector4((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); cp.multiplyScalar(2 / cp.dot(q)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1 - .004; P[14] = cp.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    antes?.(c); const nada = this.nada ||= Object.assign(new THREE.DataTexture(new Uint8Array(4), 1, 1), { needsUpdate: true }); U.uRefl.value = nada; const on = U.uReflOn.value, su = this.r.shadowMap.autoUpdate; U.uReflOn.value = 0; this.r.shadowMap.autoUpdate = false; oculta.forEach(o => o.visible = false); this.r.autoClear = true; this.r.setRenderTarget(this.rt); this.r.render(esc, c); this.r.autoClear = false; oculta.forEach(o => o.visible = true); this.r.shadowMap.autoUpdate = su; U.uReflOn.value = 1; U.uRefl.value = this.rt.texture;
  }
}
