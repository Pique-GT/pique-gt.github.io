// Sombras en dos partes: la de la ciudad no se mueve y solo se rehace cada pocos metros; la del coche va en un mapa propio, pequeño y nítido, que viaja con él.
// Así casi todos los cuadros se ahorran una pasada entera de dibujo (unas 45 órdenes y 90.000 triángulos en el teléfono).
import { THREE, U } from './base.js?v=4c5ad772';
const R = 3.7, CAPA = 6, BI = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
export class SombraCoche {
  constructor(r) {
    this.r = r; this.t = new THREE.WebGLRenderTarget(512, 512, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); this.c = new THREE.OrthographicCamera(-R, R, R, -R, .1, 14); this.c.layers.set(CAPA);
    this.m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, blending: THREE.NoBlending }); this.h = 99; this.d = new THREE.Vector3(); this.col = new THREE.Color(); this.PV = new THREE.Matrix4(); this.I = new THREE.Matrix4(); U.uAutoS.value = this.t.texture;
  }
  // v: vehículo ya colocado; d: hacia el sol. Solo se redibuja si el coche ha girado, ha cambiado o ha cambiado la luz
  paso(esc, v, d, p, h, corte) {
    const c = this.c, r = this.r, b = v.cuerpo?.rotation; this.on = v.g.visible && v.sil?.length > 0; if (!this.on) return; c.position.set(p.x + d.x * 7, p.y + .5 + d.y * 7, p.z + d.z * 7); c.up.set(0, 1, 0); c.lookAt(p.x, p.y + .5, p.z); c.updateMatrixWorld(); this.PV.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).premultiply(BI);
    if (!corte && this.v === v && Math.abs(h - this.h) < .012 && this.d.distanceToSquared(d) < 1e-6) return; this.v = v; this.h = h; this.d.copy(d);
    const a0 = r.getClearAlpha(), ac = r.autoClear, au = r.shadowMap.autoUpdate, nu = r.shadowMap.needsUpdate, om = esc.overrideMaterial, fo = esc.background; r.getClearColor(this.col); r.shadowMap.autoUpdate = r.shadowMap.needsUpdate = false;
    for (const x of v.sil) x.layers.enable(CAPA); v.sombra(true); esc.overrideMaterial = this.m; esc.background = null; r.setClearColor(0xffffff, 1); r.autoClear = true; r.setRenderTarget(this.t); r.render(esc, c); esc.overrideMaterial = om; esc.background = fo; v.sombra(false); r.setClearColor(this.col, a0); r.autoClear = ac; r.shadowMap.autoUpdate = au; r.shadowMap.needsUpdate = nu; r.setRenderTarget(null);
  }
  // de las coordenadas de la sombra grande a las del coche; hay que rehacerla si se mueve cualquiera de las dos
  une(M) { if (this.on) U.uAutoM.value.copy(this.PV).multiply(this.I.copy(M).invert()); else U.uAutoM.value.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1); }
}
// La sombra de la ciudad se rehacía de golpe cada 8 m: un cuadro con un 50 % más de dibujo, varias veces por segundo. Ahora se prepara aparte en varios cuadros seguidos y se cambia al terminar.
const TANDAS = 6, CAPA0 = 10;
export class SombraCiudad {
  constructor(r, sol) { this.r = r; this.sol = sol; this.k = -1; this.toca = 0; this.cam = new THREE.PerspectiveCamera(); this.P = new THREE.Vector3(); this.T = new THREE.Vector3(); this.m = new THREE.Matrix4(); this.w = new THREE.Matrix4(); this.pv = new THREE.Vector3(); this.pt = new THREE.Vector3(); this.nada = () => { }; }
  suelta() { this.k = -1; this.otra?.dispose(); this.otra = null; }
  // reparte lo que da sombra en tandas de peso parecido
  reparte(esc) { const L = [], p = new Array(TANDAS).fill(0); esc.traverse(o => { if (o.isMesh && o.castShadow && o.layers.isEnabled(0) && !this.fuera?.(o)) { if (o.userData.h || o.userData.trozos) { for (let i = 0; i < TANDAS; i++) o.layers.enable(CAPA0 + i); return; } /* los lotes y las tandas salen en todos los pasos, un pedazo en cada uno (`lotes.sombra`, `Cinta.som`): enteros, un paso se llevaba 100.000 triángulos y los otros nada */ const g = o.geometry, n = (g.groups.length ? g.groups.reduce((a, q) => a + q.count, 0) : g.index ? g.index.count : g.attributes.position?.count || 0) * (o.isInstancedMesh ? Math.max(1, o.count) : 1); L.push([o, n]); } }); L.sort((a, b) => b[1] - a[1]); for (const [o, n] of L) { let j = 0; for (let i = 1; i < TANDAS; i++) if (p[i] < p[j]) j = i; p[j] += n + 600; for (let i = 0; i < TANDAS; i++) o.layers.disable(CAPA0 + i); o.layers.enable(CAPA0 + j); } this.peso = p; }
  empieza() { this.k = 0; this.P.copy(this.sol.position); this.T.copy(this.sol.target.position); }
  // se llama desde dentro del dibujo principal, justo cuando three prepara las sombras. Devuelve true al estrenar la nueva
  paso(esc, pinta, mundo) {
    if (this.k < 0) return false; const r = this.r, s = this.sol, h = s.shadow; if (!h.map) { this.k = -1; return false; } if (this.otra && this.otra.width !== h.map.width) this.suelta(), this.k = 0;
    this.otra ||= new THREE.WebGLRenderTarget(h.map.width, h.map.height, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const de = h.map, cl = r.clear, au = r.shadowMap.autoUpdate; this.pv.copy(s.position); this.pt.copy(s.target.position); this.m.copy(h.matrix); this.w.copy(h.camera.matrixWorldInverse); s.position.copy(this.P); s.target.position.copy(this.T); s.updateMatrixWorld(); s.target.updateMatrixWorld();
    this.cam.layers.set(CAPA0 + this.k); h.map = this.otra; if (this.k) r.clear = this.nada; r.shadowMap.needsUpdate = true; const oc = mundo.ocultos || []; for (const m of oc) m.visible = true; /* lo que no se ve desde aquí también da sombra */ mundo.ligero(true); mundo.sombraLigera(true, this.k, TANDAS); if (!this.k) this.reparte(esc); pinta([s], esc, this.cam); mundo.sombraLigera(false); mundo.ligero(false); for (const m of oc) m.visible = false; r.clear = cl; r.shadowMap.autoUpdate = au; r.shadowMap.needsUpdate = false;
    s.position.copy(this.pv); s.target.position.copy(this.pt); s.updateMatrixWorld(); s.target.updateMatrixWorld();
    if (++this.k < TANDAS) { h.map = de; h.matrix.copy(this.m); h.camera.matrixWorldInverse.copy(this.w); return false; } this.otra = de; this.k = -1; return true;
  }
}
