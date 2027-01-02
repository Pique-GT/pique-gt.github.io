// Cielo HDR procedural (dispersión + nubes fbm + sol). Se captura con PMREM y sirve de HDRI para iluminar y reflejar.
import { THREE, U, RUIDO, LIGERO } from './base.js?v=65833866';
export const AMBIENTES = {
  tarde: { nombre: 'Atardecer', az: 283, el: 24, sol: [8.2, 5.0, 2.7], cenit: [.12, .27, .62], horiz: [1.12, .74, .50], suelo: [.42, .33, .27], nube: [1.7, 1.05, .72], cob: .52, env: 1.12, noche: 0, mojado: 0, niebla: .0007, vol: .20, expo: 1.0 },
  dia: { nombre: 'Mediodía', az: 152, el: 46, sol: [7.4, 6.7, 5.7], cenit: [.10, .30, .82], horiz: [.74, .92, 1.12], suelo: [.40, .37, .33], nube: [1.55, 1.55, 1.6], cob: .46, env: 1.05, noche: 0, mojado: 0, niebla: .0005, vol: .12, expo: .92 },
  noche: { nombre: 'Noche', az: 120, el: 38, sol: [.34, .44, .70], cenit: [.006, .011, .032], horiz: [.085, .055, .072], suelo: [.02, .018, .02], nube: [.075, .055, .06], cob: .5, env: 1.0, noche: 1, mojado: 0, niebla: .0016, vol: .4, expo: 1.35 },
};
export const CIELO_GLSL = RUIDO + /* glsl */`
uniform vec3 uCenit,uHoriz,uSuelo,uNubeC,cSolDir,cSolCol; uniform float uCob,cT,cNoche;
vec3 cieloBase(vec3 d){float y=max(d.y,0.);float mu=max(dot(d,cSolDir),0.);vec3 c=mix(uHoriz,uCenit,1.-exp(-y*4.2));c=mix(c,uHoriz*vec3(1.25,1.02,.82),exp(-y*9.)*pow(mu,3.)*.8);c+=cSolCol*(.035*pow(mu,8.)+.10*pow(mu,64.));return mix(c,uSuelo,smoothstep(0.,-.08,d.y));}
vec3 cielo(vec3 d){vec3 c=cieloBase(d);float mu=max(dot(d,cSolDir),0.);
 if(cNoche>.5&&d.y>0.){vec2 q=floor(d.xz/(d.y+.35)*190.);float s=step(.9965,h21(q));c+=s*vec3(.7,.8,1.)*h21(q+3.)*smoothstep(.05,.4,d.y);float l=smoothstep(.99972,.99985,dot(d,cSolDir));c+=l*vec3(5.,5.2,5.6)*(.7+.3*vn(d.xy*60.));}
 else c+=cSolCol*(smoothstep(.99955,.99985,mu)*22.);
 if(d.y>.015){vec2 p=d.xz/(d.y+.12)*1.35+vec2(cT*.006,cT*.002);float n=fbm(p+fbm(p*1.7)*.5),m=smoothstep(uCob,uCob+.28,n);float dn=fbm(p+cSolDir.xz*.22+fbm(p*1.7)*.5);float li=clamp(.72+(n-dn)*2.4,.22,1.5);vec3 nc=mix(mix(uCenit,uHoriz,.65)*.85,uNubeC,li)+cSolCol*pow(mu,14.)*.14;c=mix(c,nc,m*smoothstep(.015,.16,d.y)*.92);}
 return c;}`;
export class Cielo {
  constructor(renderer, escena) {
    this.r = renderer; this.u = { ...(LIGERO ? { uRu: U.uRu } : {}), uCenit: { value: new THREE.Vector3() }, uHoriz: { value: new THREE.Vector3() }, uSuelo: { value: new THREE.Vector3() }, uNubeC: { value: new THREE.Vector3() }, cSolDir: { value: new THREE.Vector3() }, cSolCol: { value: new THREE.Vector3() }, uCob: { value: .5 }, cT: { value: 0 }, cNoche: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 d;void main(){d=normalize(position);vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: CIELO_GLSL + 'varying vec3 d;void main(){gl_FragColor=vec4(cielo(normalize(d)),1.);}' });
    this.malla = new THREE.Mesh(new THREE.IcosahedronGeometry(10, 4), mat); this.malla.frustumCulled = false; this.malla.renderOrder = 5; escena.add(this.malla);
    this.pm = new THREE.PMREMGenerator(renderer); this.escena = escena;
    this.sol = new THREE.DirectionalLight(0xffffff, 1); this.sol.castShadow = true; const s = this.sol.shadow; s.camera.near = 1; s.camera.far = 620; s.bias = -.00025; s.normalBias = .06; escena.add(this.sol, this.sol.target);
  }
  sombras(tam, radio) { const s = this.sol.shadow; s.mapSize.set(tam, tam); this.radio = radio; if (LIGERO) { s.normalBias = 2 * radio / tam * 1.7; s.bias = -.0005; } /* con 4 lecturas hay que separar algo más la sombra o salen rayas en los árboles */ Object.assign(s.camera, { left: -radio, right: radio, top: radio, bottom: -radio }); s.camera.updateProjectionMatrix(); if (s.map) { s.map.dispose(); s.map = null; } }
  pon(id) {
    const a = this.a = AMBIENTES[id], u = this.u, z = a.az * Math.PI / 180, e = a.el * Math.PI / 180;
    u.cSolDir.value.set(Math.sin(z) * Math.cos(e), Math.sin(e), -Math.cos(z) * Math.cos(e)); u.cSolCol.value.fromArray(a.sol); u.uCenit.value.fromArray(a.cenit); u.uHoriz.value.fromArray(a.horiz); u.uSuelo.value.fromArray(a.suelo); u.uNubeC.value.fromArray(a.nube); u.uCob.value = a.cob; u.cNoche.value = a.noche;
    U.uSolDir.value.copy(u.cSolDir.value); U.uSolCol.value.fromArray(a.sol); U.uNoche.value = a.noche; U.uMojado.value = a.mojado; U.uFarol.value.set(1, .60, .27).multiplyScalar(a.noche ? 3.4 : 0);
    this.sol.color.setRGB(...a.sol.map(v => v / Math.max(...a.sol))); this.sol.intensity = Math.max(...a.sol);
    const es = new THREE.Scene(), m = new THREE.Mesh(this.malla.geometry, this.malla.material.clone()); m.material.uniforms = { ...this.u, cSolCol: { value: this.u.cSolCol.value.clone().multiplyScalar(.12) }, uCenit: { value: this.u.uCenit.value.clone().lerp(new THREE.Vector3().setScalar((a.cenit[0] + a.cenit[1] + a.cenit[2]) / 2.2), a.noche ? 0 : .5) } }; es.add(m);
    if (this.env) this.env.dispose(); this.env = this.pm.fromScene(es, .01, .1, 50); this.escena.environment = this.env.texture; this.escena.environmentIntensity = a.env; if (LIGERO) this.seis(es); return a;
  }
  // Luz media que llega del cielo a una cara orientada a cada uno de los seis ejes
  seis(es) {
    const n = 16, rt = new THREE.WebGLRenderTarget(n, n, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), c = new THREE.PerspectiveCamera(90, 1, .1, 50), D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(v => new THREE.Vector3(...v)), S = D.map(() => new Float64Array(4)), px = new Float32Array(n * n * 4), d = new THREE.Vector3(), r = this.r, an = r.getRenderTarget(), ac = r.autoClear; r.autoClear = true;
    for (const f of D) { c.up.set(0, f.y ? 0 : 1, f.y ? 1 : 0); c.position.set(0, 0, 0); c.lookAt(f); c.updateMatrixWorld(); r.setRenderTarget(rt); r.render(es, c); r.readRenderTargetPixels(rt, 0, 0, n, n, px); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1, w = 1 / Math.pow(1 + u * u + v * v, 1.5), k = (y * n + x) * 4; d.set(u, v, -1).normalize().applyQuaternion(c.quaternion); D.forEach((e, i) => { const q = Math.max(0, d.dot(e)) * w; if (q > 0) { for (let j = 0; j < 3; j++) S[i][j] += px[k + j] * q; S[i][3] += q; } }); } }
    S.forEach((s, i) => U.uAmb.value[i].set(s[0] / s[3], s[1] / s[3], s[2] / s[3])); r.setRenderTarget(an); r.autoClear = ac; rt.dispose();
  }
  sigue(p, dx, dz) { // la sombra sigue al coche, ajustada a téxel para que no tiemble
    const s = this.sol, r = this.radio, t = 2 * r / s.shadow.mapSize.x, d = this.u.cSolDir.value, x = p.x + dx * r * .62, z = p.z + dz * r * .62;
    const der = this._d ||= new THREE.Vector3(), arr = this._a ||= new THREE.Vector3(), c = this._c ||= new THREE.Vector3(); der.set(0, 1, 0).cross(d).normalize(); arr.copy(d).cross(der); c.set(x, p.y, z);
    const a = Math.round(c.dot(der) / t) * t, b = Math.round(c.dot(arr) / t) * t, e = c.dot(d); c.copy(der).multiplyScalar(a).addScaledVector(arr, b).addScaledVector(d, e); s.target.position.copy(c); s.position.copy(c).addScaledVector(d, 380); s.target.updateMatrixWorld();
  }
}
