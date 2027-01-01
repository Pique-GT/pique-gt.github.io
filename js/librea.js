// Pintado de los coches: color + (rugosidad, piloto trasero, faro) en un atlas que casa con tools/blender/coches.py.
// Las formas se dan en metros sobre el coche. zt = (z, t) recorre la sección: 1 cintura, 2 aleta, 3 base del cristal, 4 techo, 5 eje.
import { THREE, TAC, sube } from './base.js?v=7aadc33f';
const E = 360, W = 1900, H = 2160, ES = "italic 900 100px 'Saira Condensed','Arial Narrow',sans-serif", RE = "900 100px 'Saira Condensed','Arial Narrow',sans-serif";
const lienzo = (k) => { const c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const x = c.getContext('2d'); x.scale(k, k); return [c, x]; };
export const DET = new URLSearchParams(location.search).has('det'); // chapa con más profundidad: todo va pintado en las mismas texturas, no cuesta nada al correr
const VISTA = { // metros → píxeles en cada proyección
  I: (z, y) => [(2.6 - z) * E, (1.3 - y) * E], D: (z, y) => [(z + 2.6) * E, 468 + (1.3 - y) * E], T: (x, z) => [(z + 2.6) * E, 936 + (1.05 - x) * E],
  F: (x, y) => [(x + 1.05) * E, 1692 + (1.3 - y) * E], C: (x, y) => [800 + (1.05 - x) * E, 1692 + (1.3 - y) * E],
};
const CAJA = { I: [0, 0, W, 468], D: [0, 468, W, 468], T: [0, 936, W, 756], F: [0, 1692, 790, 468], C: [800, 1692, 790, 468] };
class Pintor {
  constructor(sec, base, rug = .34) {
    this.t = sec; [this.c, this.x] = lienzo(1); [this.dc, this.d] = lienzo(.5); this.x.fillStyle = base; this.x.fillRect(0, 0, W, H); this.d.fillStyle = `rgb(0,${rug * 255 | 0},0)`; this.d.fillRect(0, 0, W, H);
  }
  sec(z, t) { const T = this.t; let i = 0; while (i < T.length - 2 && T[i + 1][0] > z) i++; const a = T[i], b = T[i + 1], u = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))), v = k => a[k] + (b[k] - a[k]) * u, P = [[v(2), v(1)], [v(4), v(3)], [v(6), v(5)], [v(8), v(7)], [v(10), v(9)], [0, v(11)]], j = Math.min(4, Math.max(0, t | 0)), f = t - j; return [P[j][0] + (P[j + 1][0] - P[j][0]) * f, P[j][1] + (P[j + 1][1] - P[j][1]) * f]; }
  en(v, f) { const [x, y, w, h] = CAJA[v]; for (const c of [this.x, this.d]) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); f(c, c === this.d); c.restore(); } }
  // e: {c color, r rugosidad, p piloto 0-1, f faro 0-1, l grosor de línea en m}
  forma(v, pts, e) {
    if (!e.l && e.s !== 0 && (e.s || /^#(0c0d0f|0d0f12|0a0b0c|070809|060708|120506|1c0806|160405|08090a|2b2e33|8a8d91|050607)$/.test(e.c)) && pts.length > 3) for (let k = 0; k < 2; k++) pts = pts.flatMap((p, i) => { if (p[0] === 0) return [p]; const o = pts[(i + pts.length - 1) % pts.length], q = pts[(i + 1) % pts.length]; return [[p[0] * .78 + o[0] * .22, p[1] * .78 + o[1] * .22], [p[0] * .78 + q[0] * .22, p[1] * .78 + q[1] * .22]]; }); // redondea, salvo en el eje de simetría
    this.en(v, (c, dat) => {
      c.beginPath(); pts.forEach((p, i) => { const q = VISTA[v](...p); i ? c.lineTo(...q) : c.moveTo(...q); }); const col = dat ? (e.r === undefined && !e.p && !e.f ? null : `rgb(${(e.p || 0) * 255 | 0},${(e.r ?? .3) * 255 | 0},${(e.f || 0) * 255 | 0})`) : e.c; if (!col) return;
      if (e.l) { c.lineWidth = e.l * E; c.strokeStyle = col; c.lineJoin = 'round'; if (e.cierra) c.closePath(); c.stroke(); } else { c.closePath(); c.fillStyle = col; c.fill(); }
    });
  }
  lado(p, e) { this.forma('I', p, e); this.forma('D', p, e); }
  techo(p, e) { this.forma('T', p, e); this.forma('T', p.map(([x, z]) => [-x, z]), e); }
  techo1(p, e) { this.forma('T', p, e); }
  frente(p, e) { this.forma('F', p, e); this.forma('F', p.map(([x, y]) => [-x, y]), e); }
  cola(p, e) { this.forma('C', p, e); this.forma('C', p.map(([x, y]) => [-x, y]), e); }
  zt(p, e, vs = 'lt') { const q = []; p.forEach((a, i) => { if (e.l && !e.cierra && i === p.length - 1) { q.push(a); return; } const b = p[(i + 1) % p.length]; for (let k = 0; k < 10; k++) q.push([a[0] + (b[0] - a[0]) * k / 10, a[1] + (b[1] - a[1]) * k / 10]); }); const s = q.map(([z, t]) => [z, ...this.sec(z, t)]); if (vs.includes('l')) this.lado(s.map(a => [a[0], a[2]]), e); if (vs.includes('t')) this.techo(s.map(a => [a[1], a[0]]), e); if (vs.includes('f')) this.frente(s.map(a => [a[1], a[2]]), e); if (vs.includes('c')) this.cola(s.map(a => [a[1], a[2]]), e); }
  letra(v, s, a, b, h, col, { rot = 0, fuente = ES, r, borde, sep = 0, an } = {}) {
    if (!/^(\d\d|\d\d\.\d|PRO|GT PRO|GT3)$/.test(s)) return; // solo dorsales y categoría: sin marcas ni nombres
    const q = VISTA[v](a, b); this.en(v, (c, dat) => { if (dat && r === undefined) return; c.translate(...q); c.rotate(rot); c.scale(h * E / 72, h * E / 72); c.font = fuente; c.textAlign = 'center'; c.textBaseline = 'middle'; if ('letterSpacing' in c) c.letterSpacing = sep + 'px'; const w = c.measureText(s).width; if (an && w * h * E / 72 > an * E) c.scale(an * E / (w * h * E / 72), 1); if (borde && !dat) { c.lineWidth = 14; c.lineJoin = 'round'; c.strokeStyle = borde; c.strokeText(s, 0, 4); } c.fillStyle = dat ? `rgb(0,${r * 255 | 0},0)` : col; c.fillText(s, 0, 4); }); }
  // patrocinador sin nombre: pastilla inclinada de color, con filo opcional. En costados (z, y) o techo (x, z)
  marca(z, y, w, h, c, c2) { const k = h * .35, q = (a, b, e) => this.lado([[a + w / 2 + k * e, y + h / 2 * e], [a - w / 2 + k * e, y + h / 2 * e], [a - w / 2 - k * e, y - h / 2 * e], [a + w / 2 - k * e, y - h / 2 * e]], { c: b, r: .3 }); q(z, c, 1); if (c2) this.lado([[z - w / 2 + k * .9, y + h * .45], [z - w / 2 - w * .16 + k * .9, y + h * .45], [z - w / 2 - w * .16 - k * .9, y - h * .45], [z - w / 2 - k * .9, y - h * .45]], { c: c2, r: .3 }); }
  marcaT(x, z, w, h, c) { this.techo([[x - w / 2, z - h / 2], [x + w / 2, z - h / 2], [x + w / 2, z + h / 2], [x - w / 2, z + h / 2]], { c, r: .3 }); }
  // cifra apoyada en la chapa: P0 centro, U hacia la derecha del texto y V hacia arriba, en metros de coche; se dibuja igual en cada proyección para que no se corte en los cambios de vista
  pega(P0, U, V, s, h, col, vistas, fuente = RE, an) {
    if (!/^(\d|\d\d)$/.test(s)) return; const pr = (v, q) => v === 'T' ? VISTA.T(q[0], q[2]) : v === 'I' || v === 'D' ? VISTA[v](q[2], q[1]) : VISTA[v](q[0], q[1]);
    for (const v of vistas) this.en(v, (c, dat) => { if (dat) return; const o = pr(v, P0), a = pr(v, P0.map((x, i) => x + U[i])), b = pr(v, P0.map((x, i) => x - V[i])); c.transform((a[0] - o[0]), (a[1] - o[1]), (b[0] - o[0]), (b[1] - o[1]), o[0], o[1]); c.scale(h / 72, h / 72); c.font = fuente; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(s).width * h / 72; if (an && w > an) c.scale(an / w, 1); c.fillStyle = col; c.fillText(s, 0, 4); });
  }
  // la skin va rotulada en la chapa (y solo ahí): misma idea que pega(), con el ancho fijado en metros
  rotulo(P0, U, V, s, h, col, vistas, an, { fuente = ES, borde } = {}) {
    const pr = (v, q) => v === 'T' ? VISTA.T(q[0], q[2]) : v === 'I' || v === 'D' ? VISTA[v](q[2], q[1]) : VISTA[v](q[0], q[1]);
    for (const v of vistas) this.en(v, (c, dat) => { if (dat) return; const o = pr(v, P0), a = pr(v, P0.map((x, i) => x + U[i])), b = pr(v, P0.map((x, i) => x - V[i])); c.transform(a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1], o[0], o[1]); c.scale(h / 72, h / 72); c.font = fuente; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(s).width * h / 72; c.scale(an / w, 1); if (borde) { c.lineWidth = 12; c.lineJoin = 'round'; c.strokeStyle = borde; c.strokeText(s, 0, 4); } c.fillStyle = col; c.fillText(s, 0, 4); });
  }
  rotuloL(z, y, s, h, an, col, o, sube = 0) { for (const l of [1, -1]) this.rotulo([l * .9, y, z], [0, sube * l * (l > 0 ? 1 : -1), -l], [0, 1, 0], s, h, col, [l > 0 ? 'I' : 'D'], an, o); }
  relieve() { if (!this.h) { this.h = lienzo(1); const [, x] = this.h; x.fillStyle = '#808080'; x.fillRect(0, 0, W, H); } return this.h[1]; }
  // junta entre paneles: línea oscura y surco (T y C se reflejan, L pinta los dos costados)
  junta(v, pts, l) {
    const h = this.relieve(), vs = v === 'L' ? [['I', 1], ['D', 1]] : [[v, 1], [v, -1]]; for (const [w, k] of vs) for (const [c, col, g] of [[this.x, 'rgba(14,15,17,.78)', l], [h, 'rgba(0,0,0,.55)', l * 2.2], [h, 'rgba(0,0,0,.8)', l], ...(DET ? [[this.x, 'rgba(8,8,10,.10)', l * 9], [this.x, 'rgba(8,8,10,.16)', l * 4.5], [h, 'rgba(0,0,0,.20)', l * 6], [h, 'rgba(0,0,0,.35)', l * 3.6]] : [])]) {
      const [x, y, a, b] = CAJA[w]; c.save(); if (c === this.x && col.endsWith(',.78)') && DET) { /* filo de la chapa que coge luz junto al hueco */ c.save(); c.beginPath(); c.rect(x, y, a, b); c.clip(); c.translate(0, l * E * .75); c.beginPath(); pts.forEach((p, i) => { const q = VISTA[w](p[0] * k, p[1]); i ? c.lineTo(...q) : c.moveTo(...q); }); c.lineWidth = l * E * .5; c.strokeStyle = 'rgba(255,255,255,.34)'; c.stroke(); c.restore(); } c.beginPath(); c.rect(x, y, a, b); c.clip(); c.beginPath(); const Q = pts.map(p => VISTA[w](p[0] * k, p[1])); c.moveTo(...Q[0]); for (let i = 1; i < Q.length - 1; i++) c.quadraticCurveTo(...Q[i], (Q[i][0] + Q[i + 1][0]) / 2, (Q[i][1] + Q[i + 1][1]) / 2); c.lineTo(...Q[Q.length - 1]); c.lineWidth = g * E; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col; c.stroke(); c.restore(); }
  }
  tornillo(v, a, b, r) { const h = this.relieve(); for (const q of v === 'L' ? [VISTA.I(a, b), VISTA.D(a, b)] : [VISTA[v](a, b), VISTA[v](-a, b)]) { for (const [c, col, k] of [[this.x, 'rgba(30,32,36,.75)', 1], [this.x, '#8d939a', .62], [h, '#3a3a3a', 1.15], [h, '#b8b8b8', .7]]) { c.fillStyle = col; c.beginPath(); c.arc(...q, r * E * k, 0, 7); c.fill(); } } }
  normal() { // surcos y tornillos → mapa de normales
    if (!this.h) return null; const [c, x] = this.h, A = x.getImageData(0, 0, W, H), a = A.data, o = new Uint8ClampedArray(a.length); o.fill(255); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4, e = a[k + (i < W - 1 ? 4 : 0)] - a[k - (i ? 4 : 0)], f = a[k + (j < H - 1 ? W * 4 : 0)] - a[k - (j ? W * 4 : 0)]; o[k] = 128 - e * .5; o[k + 1] = 128 - f * .5; } x.putImageData(new ImageData(o, W, H), 0, 0); let f = c; if (TAC) { f = document.createElement('canvas'); f.width = W / 2; f.height = H / 2; const q = f.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, W / 2, H / 2); c.width = c.height = 0; } /* en el móvil, los surcos a la mitad */ const t = new THREE.CanvasTexture(f); t.flipY = false; t.generateMipmaps = true; return t;
  }
  lados(s, z, y, h, col, o = {}) { this.letra('I', s, z, y, h, col, o); this.letra('D', s, z, y, h, col, { ...o, rot: -(o.rot || 0) }); }
  // dorsal de carreras: placa blanca, cifras y franja de categoría
  dorsal(z, y, n, fondo, cifra, pie) { this.lado([[z - .21, y - .16], [z + .21, y - .16], [z + .21, y + .17], [z - .21, y + .17]], { c: '#f4f3ee', r: .35 }); this.lado([[z - .195, y - .075], [z + .195, y - .075], [z + .195, y + .155], [z - .195, y + .155]], { c: fondo, r: .35 }); this.lados(n, z, y + .04, .20, cifra, { fuente: RE }); this.lados(pie, z, y - .118, .055, '#16181a', { fuente: RE, sep: 6 }); }
  cristales(z, col = '#0a0e12') { // z: {par:[z0,z1], puerta:[…], custodia:[…], luneta:[…]}
    const g = { c: col, r: .04 }, j = { c: '#050607', r: .55 };
    const [p0, p1] = z.par; this.zt([[p0 + .03, 5], [p0 + .01, 4], [p0 - .10, 3.05], [p1 + .02, 3.92], [p1 - .02, 5]], j, 't'); const [a0, , i0 = 0] = z.puerta; this.zt([[p0 - .10, 3.05], [a0 + .02, 3.02], [a0 - i0 - .02, 3.98], [p1 + .005, 4.08], [p1 + .005, 4.5], [p0 - .02, 4.5]], j); // montante negro this.zt([[p0, 5], [p0 - .03, 4.05], [p0 - .13, 3.25], [p1 + .06, 4.02], [p1 + .03, 5]], g, 't');
    for (const [a, b, i = 0] of [z.puerta, z.custodia].filter(Boolean)) { this.zt([[a + .02, 3.02], [a - i - .02, 3.98], [b + .02, 3.98], [b - .02, 3.02]], j); this.zt([[a - .02, 3.12], [a - i - .04, 3.88], [b + .04, 3.88], [b + .02, 3.12]], g); }
    if (z.luneta) { const [a, b, t = 4.02] = z.luneta; this.zt([[a, 5], [a, t], [b, t - .12], [b, 5]], j, 't'); this.zt([[a - .03, 5], [a - .03, t + .08], [b + .03, t], [b + .03, 5]], { ...g, c: '#0c1116' }, 't'); }
  }
  juntas(d) { const l = { c: 'rgba(8,8,10,.72)', r: .6, l: .009 }; for (const p of d.lado || []) this.lado(p, l); for (const p of d.techo || []) this.techo(p, l); for (const p of d.frente || []) this.frente(p, l); for (const p of d.cola || []) this.cola(p, l); }
  rejilla(v, x0, x1, y0, y1, paso = .035, col = '#1d2023') { for (let x = x0; x <= x1; x += paso) this.forma(v, [[x, y0], [x + .012, y0], [x + .012, y1], [x, y1]], { c: col, r: .5 }); for (let y = y0; y <= y1; y += paso * .8) this.forma(v, [[x0, y], [x1, y], [x1, y + .008], [x0, y + .008]], { c: col, r: .5 }); }
  led(v, x, y, a, b, f = 1) { const q = (k, o) => this.forma(v, [[x - a * k, y - b * k], [x + a * k, y - b * k], [x + a * k, y + b * k], [x - a * k, y + b * k]], o); q(1.25, { c: '#8b9197', r: .2 }); q(1, { c: '#f7fbff', r: .1, f }); }
  suciedad(seed = 3) { // salpicaduras y goma en los bajos: que se note que corren
    let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (const v of ['I', 'D']) this.en(v, (c, d) => { if (d) return; for (let i = 0; i < 900; i++) { const z = -2.3 + r() * 4.6, y = .12 + r() * r() * .5, q = VISTA[v](z, y); c.fillStyle = `rgba(28,24,20,${.05 + r() * .22})`; c.beginPath(); c.ellipse(q[0], q[1], 1 + r() * 3.4, .7 + r() * 1.4, 0, 0, 7); c.fill(); } const g = c.createLinearGradient(0, VISTA[v](0, .5)[1], 0, VISTA[v](0, .1)[1]); g.addColorStop(0, 'rgba(20,18,16,0)'); g.addColorStop(1, 'rgba(20,18,16,.38)'); c.fillStyle = g; c.fillRect(0, CAJA[v][1], W, 468); });
  }
  texturas(an) { const t = new THREE.CanvasTexture(this.c), d = new THREE.CanvasTexture(this.dc); t.colorSpace = THREE.SRGBColorSpace; for (const q of [t, d]) { q.flipY = false; q.anisotropy = an; q.generateMipmaps = true; } const n = this.normal(); if (n) n.anisotropy = an; for (const q of [t, d, n]) if (q) sube(q); return { map: t, dat: d, nor: n }; }
}
const NEG = { c: '#0c0d0f', r: .55 }, CAR = { c: '#17191c', r: .42 }, GRI = { c: '#2b2e33', r: .36 };
const LIB = {
  corbeta() { // C8.R n.º 63: amarillo, franjas grafito en capó, techo y motor, dorsal verde. Medidas calcadas de las fotos.
    const G = { c: '#5d636b', r: .3, s: 0 }, Y = '#ffc400', p = new Pintor(null, Y, .22), N = '#0d0e10', K = { c: N, r: .4, s: 0 }, V = '#0f8a45', B = '#f4f4f0', L = .0065;
    // franja del capó en punta, con filete amarillo al centro; techo y tapa del motor
    p.techo([[0, 1.40], [.205, 1.38], [.190, 1.55], [.165, 1.76], [.142, 1.94], [.095, 2.07], [.022, 2.20], [0, 2.215]], G); p.techo([[0, 2.215], [0, 1.40], [.007, 1.40], [.007, 2.215]], { c: Y, r: .22, s: 0 }); p.techo([[.212, 1.38], [.218, 1.38], [.150, 1.95], [.100, 2.085], [.094, 2.080], [.143, 1.95]], K);
    p.techo([[0, .46], [.30, .46], [.36, .10], [.375, -.30], [.40, -.60], [0, -.60]], G); p.techo([[0, .46], [.007, .46], [.007, -.60], [0, -.60]], { c: Y, r: .22, s: 0 });
    p.techo([[0, -.60], [.475, -.60], [.520, -.69], [.478, -1.12], [.442, -1.36], [.352, -1.58], [.215, -1.655], [0, -1.665]], G); p.techo([[0, -1.67], [.20, -1.665], [.24, -1.74], [.17, -1.94], [0, -1.97]], { c: '#767c84', r: .3, s: 0 });
    p.techo([[0, .64], [.40, .60], [.606, .482], [.555, .358], [.42, .405], [0, .455]], K); p.techo([[.37, .60], [.40, .56], [.606, .482], [.555, .358], [.42, .405], [.385, .415]], { c: '#d3141d', r: .3, s: 0 });
    // bajos grafito con filo negro y luz gris
    p.lado([[-1.02, .348], [-.70, .336], [-.39, .294], [-.24, .252], [.10, .208], [.46, .186], [.74, .150], [.80, .03], [-1.02, .03]], K); p.lado([[-1.02, .336], [-.70, .324], [-.42, .286], [-.26, .238], [-.05, .160], [.12, .128], [-.30, .100], [-1.02, .10]], G); p.lado([[-.24, .222], [.10, .168], [.46, .148], [.70, .122], [.46, .128], [.05, .134], [-.10, .168]], { c: '#a9afb6', r: .28, s: 0 });
    // morro: cuñas grises junto a los faros auxiliares
    p.frente([[.574, .302], [.538, .282], [.452, .150], [.62, .150], [.590, .212]], { c: '#8c9299', r: .28, s: 0 }); p.techo([[.02, 2.262], [.075, 2.235], [.045, 2.275], [.012, 2.31]], { c: '#c71a1a', r: .3, s: 0 });
    // zaga: cuñas grises, panel negro con PRO y 63, bajos y derivas
    p.cola([[.700, .642], [.655, .630], [.555, .587], [.438, .474], [.892, .464], [.866, .474], [.645, .510], [.627, .538], [.658, .623]], { c: '#8c9299', r: .28, s: 0 }); p.cola([[0, .7405], [.301, .7365], [.336, .673], [.266, .5555], [0, .5515]], { c: '#17191c', r: .3, s: 0 });
    p.forma('C', [[.272, .728], [.090, .728], [.090, .598], [.272, .598]], { c: B, r: .3, s: 0 }); p.letra('C', 'PRO', .181, .662, .118, V, { fuente: RE, an: .155 }); p.letra('C', '63', -.212, .655, .150, '#12a152', { fuente: RE, an: .125 }); p.cola([[0, .492], [.45, .480], [.45, .30], [0, .30]], K);
    p.lado([[-1.79, .400], [-2.15, .400], [-2.15, .05], [-1.75, .05]], G); p.cola([[.74, .40], [.94, .40], [.94, .05], [.74, .05]], G); p.frente([[.74, .06], [.94, .06], [.94, .02], [.74, .02]], K);
    // costados: dorsal, pantalla, bandera y pastillas de color sin nombres
    p.lado([[.462, .302], [.098, .322], [.098, .620], [.462, .604]], { c: B, r: .3, s: 0 }); p.lado([[.455, .334], [.105, .352], [.105, .586], [.455, .570]], { c: V, r: .3, s: 0 }); for (const l of [1, -1]) p.pega([l * .90, .462, .280], [0, 0, -l], [0, 1, 0], '63', .225, '#fff', [l > 0 ? 'I' : 'D'], RE, .25);
    p.lado([[.486, .366], [.700, .356], [.692, .506], [.478, .522]], { c: '#0a0c0d', r: .12, s: 0 }); for (const l of [1, -1]) p.pega([l * .90, .440, .588], [0, 0, -l], [0, 1, 0], '1', .115, '#ff5436', [l > 0 ? 'I' : 'D'], RE, .1);
    for (let i = 0; i < 9; i++) p.lado([[.070, .492 + i * .0165], [-.165, .508 + i * .0150], [-.165, .508 + (i + 1) * .0150], [.070, .492 + (i + 1) * .0165]], { c: i % 2 ? '#fff' : '#b5202c', r: .3, s: 0 }); p.lado([[.070, .558], [-.035, .562], [-.035, .642], [.070, .641]], { c: '#1f3f8f', r: .3, s: 0 });
    p.marca(-.80, .510, .16, .034, '#1b3f8b'); p.marca(-.80, .448, .16, .034, '#1f66b8');
    // número del capó y bandera al otro lado
    p.forma('T', [[.215, 1.655], [.520, 1.700], [.462, 1.885], [.190, 1.850]], { c: B, r: .3, s: 0 }); p.forma('T', [[.228, 1.688], [.505, 1.728], [.462, 1.872], [.204, 1.838]], { c: V, r: .3, s: 0 }); p.pega([.350, 0, 1.782], [.99, 0, .14], [.20, 0, -.98], '63', .135, '#fff', ['T'], RE, .2);
    for (let i = 0; i < 8; i++) p.forma('T', [[-.26 - i * .024, 1.66], [-.284 - i * .024, 1.66], [-.262 - i * .022, 1.80], [-.24 - i * .022, 1.80]], { c: i % 2 ? '#fff' : '#b5202c', r: .3, s: 0 }); p.forma('T', [[-.26, 1.66], [-.356, 1.66], [-.345, 1.735], [-.25, 1.735]], { c: '#1f3f8f', r: .3, s: 0 });
    // juntas, cierres y tornillos
    p.junta('L', [[.795, .762], [.845, .735], [.862, .60], [.850, .42], [.785, .30], [.745, .20]], L); p.junta('L', [[-.350, .872], [-.372, .796], [-.445, .682]], L); p.junta('T', [[.812, .80], [.835, 1.05], [.80, 1.30], [.765, 1.50]], L * .8); p.junta('L', [[1.55, .690], [1.69, .665], [1.76, .60]], L); p.junta('T', [[0, .02], [.36, .02], [.555, .02]], L * .7); p.junta('T', [[.40, .33], [.40, -.05], [.565, -.10]], L * .7); p.junta('T', [[.52, -.62], [.565, -1.10], [.545, -1.50], [.40, -1.72], [.24, -1.75]], L); p.junta('L', [[-1.68, .80], [-1.78, .72], [-1.80, .60]], L);
    for (const [z, y] of [[-.40, .985], [-.10, 1.080], [.10, 1.078], [.30, 1.045], [.46, .985], [.62, .912], [.50, .775], [.25, .782], [0, .795]]) p.tornillo('L', z, y, .007); for (const [z, y] of [[.76, .50], [.755, .42], [.75, .34], [-1.62, .74], [-1.63, .86]]) p.tornillo('L', z, y, .012); for (const [x, z] of [[.60, 1.60], [.78, 1.42], [.22, 2.02], [.60, -1.75], [.48, -.95], [.20, -1.70], [.68, -1.60]]) p.tornillo('T', x, z, .009);
    return p;
  },
  porron() { // 911 GT3 R n.º 92: blanco, «75» negro en techo y caderas, dorsal verde. Medidas calcadas de las fotos.
    const N = '#101113', V = '#25b01c', p = new Pintor(null, '#f3f4f2', .22), K = { c: N, r: .5, s: 1 }, PL = "900 100px 'Rockwell','Roboto Slab','Georgia',serif", D = Math.SQRT1_2;
    // hueco del capó y base del parabrisas, en negro
    p.techo([[0, 1.15], [.47, 1.15], [.515, 1.07], [.60, .90], [.60, .80], [0, .95]], { c: N, r: .45 });
    p.forma('T', [[-.165, 1.045], [.165, 1.045], [.18, 1.49], [-.18, 1.49]], { c: '#f3f4f2', r: .3 }); p.forma('T', [[-.165, 1.135], [.165, 1.135], [.177, 1.37], [-.177, 1.37]], { c: V, r: .3 }); p.forma('T', [[-.185, 1.49], [.185, 1.49], [.185, 1.64], [-.185, 1.64]], { c: N, r: .4 }); p.pega([0, 0, 1.252], [1, 0, 0], [0, 0, -1], '92', .235, '#fff', ['T'], PL); p.forma('T', [[-.12, 1.41], [.12, 1.41], [.12, 1.435], [-.12, 1.435]], { c: '#39bfe0', r: .3 });
    // «75» del techo, girado como en el coche real para leerse desde delante, y en las caderas
    p.pega([-.03, 0, -.335], [D, 0, -D], [-D, 0, -D], '75', .43, N, ['T'], RE, .56);
    for (const l of [1, -1]) p.pega([l * .868, .838, -1.175], [0, 0, -l], [-l * .895, .445, 0], '75', .175, N, ['T', l > 0 ? 'I' : 'D'], RE, .26);
    // puertas: dorsal, pantalla de posición y dibujo del trazado
    p.lado([[.665, .285], [.262, .272], [.258, .722], [.655, .735]], { c: '#fbfbf8', r: .25, s: 0 }); p.lado([[.662, .400], [.262, .393], [.260, .640], [.658, .648]], { c: V, r: .28 }); for (const l of [1, -1]) p.pega([l * .87, .522, .460], [0, 0, -l], [0, 1, 0], '92', .235, '#fff', [l > 0 ? 'I' : 'D'], PL, .34); p.lado([[.60, .345], [.33, .340], [.33, .368], [.60, .372]], { c: '#39bfe0', r: .3 }); p.lado([[.62, .675], [.47, .672], [.47, .706], [.62, .709]], { c: '#1f3f9a', r: .3 }); p.lado([[.44, .670], [.31, .668], [.31, .704], [.44, .706]], { c: '#c71a1a', r: .3 });
    p.lado([[.225, .335], [-.118, .345], [-.112, .552], [.220, .545]], { c: '#0a0d0a', r: .12 }); for (const l of [1, -1]) p.pega([l * .86, .447, .055], [0, 0, -l], [0, 1, 0], '1', .17, '#52ff3c', [l > 0 ? 'I' : 'D'], ES, .2);
    { const Q = [[-.20, .700], [-.36, .735], [-.445, .715], [-.435, .655], [-.36, .640], [-.375, .600], [-.45, .585], [-.38, .545], [-.44, .465], [-.29, .435], [-.27, .470], [-.41, .505]]; p.lado(Q, { c: N, r: .35, l: .021 }); p.lado([[-.395, .612], [-.43, .604], [-.43, .590], [-.395, .598]], { c: '#c71a1a', r: .3 }); }
    // patrocinadores: solo color, sin nombres
    p.marca(.45, .142, .34, .030, N); p.marca(-.52, .147, .20, .024, N); for (let i = 0; i < 5; i++) p.lado([[-.655 - i * .016, .135], [-.655 - i * .016 - .009, .135], [-.655 - i * .016 - .009, .160], [-.655 - i * .016, .160]], { c: N, r: .3 }); p.marca(-.98, .600, .12, .018, '#6b7076'); p.marca(-.98, .560, .12, .018, '#6b7076'); p.marca(-1.76, .315, .15, .030, '#6b7076');
    p.frente([[.62, .435], [.80, .435], [.80, .462], [.62, .462]], { c: N, r: .3 }); for (let i = 0; i < 6; i++) p.forma('F', [[.02 + i * .022, .425], [.032 + i * .022, .425], [.032 + i * .022, .465], [.02 + i * .022, .465]], { c: N, r: .3 }); p.forma('F', [[-.30, .430], [-.02, .430], [-.02, .458], [-.30, .458]], { c: N, r: .3 }); p.pega([-.235, .445, 2.14].map((v, i) => i ? v : .225), [1, 0, 0], [0, 1, 0], '75', .06, N, ['F'], RE);
    p.forma('C', [[.52, .545], [.28, .557], [.28, .583], [.52, .571]], { c: N, r: .3 }); p.forma('C', [[-.52, .545], [-.28, .557], [-.28, .583], [-.52, .571]], { c: N, r: .3 }); p.techo([[.02, -1.98], [.20, -1.90], [.20, -1.93], [.05, -2.04]], { c: '#7d838a', r: .3 }); p.techo([[.05, -2.06], [.20, -1.965], [.20, -1.995], [.09, -2.08]], { c: '#7d838a', r: .3 });
    for (const [x, z] of [[.31, 1.985]]) p.techo(Array.from({ length: 16 }, (_, i) => [x + .042 * Math.cos(i * Math.PI / 8), z + .034 * Math.sin(i * Math.PI / 8)]), { c: '#43474c', r: .4 }); // cierres del capó
    p.lado([[-1.02, .245], [-1.045, .245], [-1.045, .330], [-1.02, .330]].map(([z, y]) => [z + .19, y]), { c: N, r: .4 }); // gancho
    // juntas entre paneles y tornillos: línea oscura fina + relieve en el mapa de normales
    const L = .0065; p.junta('T', [[0, 2.119], [.20, 2.113], [.36, 2.090], [.392, 2.02], [.448, 1.75], [.512, 1.48], [.545, 1.15]], L); p.junta('F', [[0, .497], [.30, .498], [.50, .499], [.70, .497], [.86, .480]], L); p.junta('L', [[.70, .775], [.672, .705], [.688, .60], [.692, .41], [.655, .265], [.60, .225], [-.12, .215], [-.33, .245], [-.46, .335], [-.545, .465], [-.60, .672], [-.52, .775], [-.485, .825]], L);
    p.junta('T', [[.53, -.92], [.60, -1.30], [.62, -1.62], [.50, -1.98]], L); p.junta('T', [[0, .16], [.50, .10]], L * .8); p.junta('T', [[.30, -.80], [.30, -.10], [0, -.06]], L * .7); p.junta('L', [[-1.66, .43], [-1.86, .50], [-1.98, .545]], L); p.junta('L', [[1.62, .455], [1.80, .485]], L); p.junta('C', [[0, .632], [.40, .618], [.70, .60], [.86, .57]], L * .8);
    for (const [z, y] of [[.50, .815], [.30, .825], [.10, .818], [-.12, .828], [-.32, .838], [-.62, .860], [-.86, .882], [.34, .935], [.16, 1.005], [0, 1.065], [-.22, 1.098], [-.50, 1.090], [-.78, 1.046], [-1.0, .985]]) p.tornillo('L', z, y, .008); for (const [z, y] of [[.40, .262], [0, .258], [-.30, .275]]) p.tornillo('L', z, y, .011); for (const [x, z] of [[.17, 1.86], [.52, 1.60], [.56, 1.25], [.45, -.78], [.52, -1.05], [.52, -1.45], [.38, .02], [.38, -.62]]) p.tornillo('T', x, z, .008);
    return p;
  },
  ferralla() { // 296 GT3 n.º 21: plata, rojo del retrovisor al motor, filetes rojos en el capó, banda amarilla y zaga negra. Medidas calcadas de las fotos.
    const G = '#a2a8af', p = new Pintor(null, G, .25), R = { c: '#cc141b', r: .24, s: 0 }, N = '#14161b', K = { c: N, r: .34, s: 0 }, V = '#129a5b', B = '#f4f4f0', BL = { c: '#e6e8ea', r: .26, s: 0 }, L = .0065;
    // blancos: aletas delanteras, franja bajo el rojo y lomo trasero
    p.lado([[2.20, .40], [1.70, .47], [1.62, .60], [1.80, .60], [2.10, .50], [2.25, .43]], BL); p.techo([[.50, 2.30], [.56, 2.19], [.70, 2.10], [.87, 1.86], [.92, 1.70], [1.05, 1.58], [1.05, 2.4]], BL);
    p.lado([[.90, .640], [.37, .650], [-.26, .662], [-.62, .80], [-.62, .56], [-.25, .610], [.06, .575], [.41, .545], [.90, .525]], BL);
    // capó: panel negro hasta la luna con doble filete rojo
    p.techo([[0, 2.095], [.30, 2.085], [.345, 2.045], [.352, 1.95], [.357, 1.80], [.415, 1.62], [.575, 1.385], [.71, 1.17], [.79, 1.00], [.66, 1.0], [0, 1.30]], K);
    p.techo([[0, 2.150], [.300, 2.138], [.365, 2.118], [.394, 2.060], [.402, 1.95], [.408, 1.81], [.465, 1.64], [.622, 1.41], [.762, 1.19], [.835, 1.03], [.862, .84], [.80, .84], [.782, 1.02], [.713, 1.165], [.578, 1.38], [.418, 1.618], [.360, 1.80], [.355, 1.95], [.347, 2.043], [.325, 2.083], [.295, 2.098], [0, 2.105]], R);
    p.techo([[0, 2.166], [.304, 2.154], [.378, 2.130], [.410, 2.064], [.418, 1.95], [.424, 1.815], [.480, 1.648], [.636, 1.420], [.776, 1.198], [.783, 1.204], [.643, 1.426], [.487, 1.652], [.431, 1.817], [.425, 1.952], [.417, 2.068], [.382, 2.138], [.306, 2.161], [0, 2.173]], R);
    // banda amarilla del parabrisas y montantes negros
    p.techo([[0, .705], [.14, .703], [.30, .681], [.42, .651], [.53, .603], [.642, .545], [.612, .455], [.578, .352], [.50, .418], [.40, .474], [.27, .530], [.14, .543], [0, .550]], { c: '#f4e23a', r: .28, s: 0 });
    p.techo([[.578, .352], [.612, .455], [.642, .545], [.680, .63], [.72, .76], [.755, .89], [.772, .985], [.82, .98], [.80, .80], [.72, .52], [.66, .37], [.62, .30]], K); p.lado([[.33, 1.085], [.42, 1.062], [.56, .985], [.78, .868], [.99, .785], [1.00, .752], [.76, .758], [.68, .840], [.547, .928], [.43, 1.014], [.36, 1.056]], K);
    // costado rojo: del retrovisor a la toma y por detrás de la ventanilla hasta la tapa del motor
    const rl = [[1.02, .730], [.80, .722], [.38, .727], [.02, .738], [-.19, .796], [-.32, .868], [-.42, .940], [-.50, .985], [-.70, 1.00], [-.83, .940], [-1.13, .880], [-1.17, .858], [-.78, .851], [-.60, .840], [-.50, .791], [-.405, .735], [-.33, .676], [.02, .662], [.38, .650], [.80, .636], [1.02, .650]];
    p.lado(rl, R); p.techo([[.443, -.697], [.612, -.477], [.717, -.317], [.768, -.192], [.813, .012], [.828, .30], [.838, .80], [.94, .80], [.93, .30], [.925, .018], [.935, -.385], [.862, -.403], [.808, -.501], [.771, -.604], [.800, -.782], [.720, -1.00], [.655, -1.172], [.60, -1.172], [.604, -.76], [.565, -.715]], R);
    p.lado([[.90, .627], [.38, .640], [.02, .651], [-.29, .658], [-.29, .651], [.02, .643], [.38, .632], [.90, .618]], R);
    // tapa del motor negra con filete rojo y cola oscura
    p.techo([[0, -.700], [.30, -.700], [.572, -.710], [.612, -.765], [.614, -1.14], [.572, -1.345], [.477, -1.517], [.365, -1.663], [.223, -1.759], [0, -1.803]], { c: '#1b1e27', r: .3, s: 0 }); p.techo([[.618, -1.12], [.662, -1.16], [.622, -1.36], [.516, -1.542], [.392, -1.695], [.238, -1.798], [0, -1.842], [0, -1.806], [.225, -1.762], [.368, -1.666], [.481, -1.52], [.576, -1.348]], R);
    p.techo([[0, -1.955], [.40, -1.925], [.70, -1.855], [.88, -1.79], [1.05, -1.78], [1.05, -2.5], [0, -2.5]], { c: '#1b1e27', r: .3, s: 0 });
    // morro: labio rojo, bajos negros y triángulo rojo delante de la rueda
    p.frente([[0, .338], [.44, .350], [.57, .360], [.70, .378], [.80, .395], [1.05, .42], [1.05, 0], [0, 0]], K); p.frente([[.70, .172], [.82, .185], [.82, .10], [.60, .10]], { c: '#b9bec4', r: .28, s: 0 }); p.lado([[2.5, .35], [2.13, .374], [1.93, .407], [1.83, .405], [1.70, .43], [1.70, 0], [2.5, 0]], K);
    p.frente([[0, .372], [.48, .389], [.70, .409], [.90, .438], [1.05, .480], [1.05, .425], [.875, .404], [.785, .390], [.685, .373], [.57, .358], [.44, .349], [0, .339]], R); p.lado([[2.20, .383], [1.90, .437], [1.70, .486], [1.70, .436], [1.83, .351], [1.90, .283], [2.02, .262], [2.10, .345]], R);
    // zaga: cara negra con costados grises
    p.cola([[0, .82], [.86, .82], [.99, .74], [1.05, .55], [1.05, 0], [0, 0]], K); p.cola([[.890, .725], [.925, .705], [.958, .62], [.950, .44], [.90, .405], [.815, .455], [.79, .525], [.845, .562], [.888, .605], [.899, .655]], { c: '#8b9199', r: .3, s: 0 }); p.lado([[-1.905, .75], [-2.3, .85], [-2.3, .2], [-1.905, .2]], K);
    // dorsales 21
    p.lado([[-.612, .790], [-.955, .790], [-.990, .430], [-.606, .426]], { c: B, r: .3, s: 0 }); p.lado([[-.612, .745], [-.950, .745], [-.968, .505], [-.608, .505]], { c: V, r: .3, s: 0 }); for (const l of [1, -1]) p.pega([l * .96, .624, -.785], [0, 0, -l], [0, 1, 0], '21', .205, '#fff', [l > 0 ? 'I' : 'D'], RE, .26);
    p.forma('T', [[-.425, 1.500], [-.725, 1.480], [-.735, 1.870], [-.425, 1.880]], { c: B, r: .3, s: 0 }); p.forma('T', [[-.430, 1.580], [-.728, 1.570], [-.733, 1.800], [-.428, 1.806]], { c: V, r: .3, s: 0 }); p.pega([-.580, 0, 1.690], [.995, 0, .06], [.10, 0, -.99], '21', .185, '#fff', ['T'], RE, .22);
    // pantalla lateral, escudo amarillo y pastillas de color sin nombres
    p.lado([[.700, .468], [.312, .464], [.300, .228], [.694, .220]], { c: '#090b0d', r: .12, s: 0 }); p.lado([[.640, .430], [.375, .427], [.365, .258], [.635, .254]], { c: '#12603a', r: .2, s: 0, l: .008, cierra: 1 }); for (const l of [1, -1]) p.pega([l * .97, .343, .505], [0, 0, -l], [0, 1, 0], '1', .145, '#3fe08a', [l > 0 ? 'I' : 'D'], RE, .06);
    p.lado([[.935, .615], [.868, .615], [.868, .560], [.900, .526], [.935, .560]], { c: '#f3d21b', r: .3, s: 0 }); const o = (z, y, a, b, c) => p.lado([...Array(18)].map((_, i) => [z + a * Math.cos(i * Math.PI / 9), y + b * Math.sin(i * Math.PI / 9)]), { c, r: .3, s: 0 }); o(.040, .305, .076, .082, N); o(.040, .305, .066, .072, '#f3e02a'); p.lado([[.052, .362], [.008, .298], [.036, .298], [.022, .248], [.072, .316], [.042, .316]], { c: N, r: .3, s: 0 }); /* rayo */
    p.marca(.02, .495, .34, .050, N); p.marca(-.40, .300, .22, .028, N); p.marca(-1.55, .86, .30, .030, N); p.marca(-.78, .448, .20, .018, '#3aa7d8'); p.marca(1.98, .452, .20, .026, N); p.marca(-1.80, .60, .09, .022, N); p.marca(-1.80, .54, .09, .018, '#4c5157');
    for (const [z, c] of [[.55, B], [.22, '#f3d21b'], [-.10, B]]) p.marca(z, .118, .22, .028, c);
    ['#1d9a55', '#f4f4f0', '#d3161c'].forEach((c, i) => p.forma('T', [[.505 + i * .043, 1.895 - i * .018], [.548 + i * .043, 1.877 - i * .018], [.556 + i * .040, 1.945 - i * .018], [.516 + i * .040, 1.963 - i * .018]], { c, r: .3, s: 0 }));
    for (const [x, z] of [[.33, 2.235], [.50, 2.10]]) p.techo([[x, z], [x + .055, z - .035], [x + .062, z - .018], [x + .007, z + .017]], { c: '#f3c11b', r: .3, s: 0 });
    // juntas, cierres y tornillos
    p.junta('L', [[.815, .60], [.800, .50], [.765, .40], [.700, .22], [.660, .175]], L); p.junta('L', [[.68, .178], [.385, .190], [-.074, .224], [-.24, .27], [-.33, .40], [-.385, .52], [-.408, .615]], L); p.junta('F', [[0, .505], [.30, .500], [.46, .505], [.60, .530]], L); p.junta('T', [[.60, 2.12], [.53, 2.26], [.36, 2.345], [0, 2.372]], L); p.junta('T', [[.862, 1.68], [.84, 1.30], [.82, 1.00]], L * .8);
    p.junta('T', [[0, .30], [.40, .30], [.545, .28]], L * .6); p.junta('T', [[.45, .25], [.45, -.41]], L * .6); p.junta('T', [[.69, -1.02], [.80, -1.40], [.74, -1.78]], L); p.junta('L', [[-1.42, .86], [-1.60, .80], [-1.90, .775]], L); p.junta('L', [[-1.68, .60], [-1.80, .66], [-1.90, .67]], L * .8);
    for (const [z, y] of [[-.38, 1.00], [-.15, 1.040], [.10, 1.058], [.30, 1.055], [.50, .945], [.70, .800], [.40, .750], [.10, .762], [-.14, .820], [-.29, .915]]) p.tornillo('L', z, y, .007); for (const [z, y] of [[.86, .46], [.85, .38], [.84, .30], [-1.66, .74], [-1.70, .50], [-.44, .56]]) p.tornillo('L', z, y, .011); for (const [x, z] of [[.22, 2.30], [.48, 2.22], [.80, 1.92], [.30, -.76], [.54, -1.20], [.40, -1.52], [.12, -1.72], [.78, -1.62]]) p.tornillo('T', x, z, .009);
    return p;
  },
};
// patrocinador de cada coche, rotulado en parabrisas (o techo), costados y morro
const ROT = {
  corbeta(p) { const s = 'MALA LECHE'; p.rotulo([0, 0, .505], [1, 0, 0], [0, 0, -1], s, .085, '#fff', ['T'], .60); p.rotuloL(.33, .712, s, .078, .50, '#0d0e10'); p.rotuloL(-.64, .228, s, .070, .48, '#ffc400'); p.rotuloL(-1.27, .806, s, .060, .36, '#0d0e10'); },
  porron(p) { const s = 'PURA SANGRE'; p.rotulo([0, 0, .125], [1, 0, 0], [0, 0, -1], s, .10, '#101113', ['T'], .74); p.rotuloL(.22, .238, s, .070, .52, '#101113'); const L = { c: '#d0100c', r: .14, p: 1, s: 0 }; /* luz de atrás: una línea fina de lado a lado que se afila en las puntas, y dos rayitas a cada lado */ p.cola([[0, .742], [.30, .740], [.55, .735], [.70, .731], [.80, .728], [.875, .723], [.875, .714], [.80, .717], [.70, .719], [.55, .722], [.30, .726], [0, .728]], L); p.lado([[-2.6, .731], [-2.10, .727], [-1.95, .721], [-1.90, .717], [-1.95, .715], [-2.10, .714], [-2.6, .719]], L); for (const [a, b, y] of [[.47, .585, .703], [.605, .70, .703], [.49, .68, .687]]) p.cola([[a, y + .0045], [b, y + .0035], [b - .008, y - .0045], [a + .008, y - .0045]], { ...L, c: '#ff2a20' }); },
  ferralla(p) { const s = 'ALTA TENSIÓN'; p.rotulo([0, 0, .625], [1, 0, 0], [0, 0, -1], s, .105, '#14161b', ['T'], .66); p.rotuloL(.25, .588, s, .072, .74, '#14161b'); p.rotulo([0, 0, 1.55], [1, 0, 0], [0, 0, -1], s, .10, '#f4f4f0', ['T'], .56); },
};
// detalle de chapa: pasos de rueda con labio y sombra, polvo de freno, remaches, y brillo desigual. Todo se pinta una vez al cargar
function detalle(p, ch) {
  const x = p.x, h = p.relieve(), arco = (c, v, z, r, a, b) => { const q = VISTA[v](z, ch.rr); c.beginPath(); c.arc(...q, r * E, a, b); };
  for (const v of ['I', 'D']) { const [cx, cy, cw, chh] = CAJA[v]; for (const c of [x, h]) { c.save(); c.beginPath(); c.rect(cx, cy, cw, chh); c.clip(); }
    for (const z of [ch.eje, -ch.eje]) { const R = ch.rr + .045, q = VISTA[v](z, ch.rr);
      const g = x.createRadialGradient(...q, R * E * .92, ...q, R * E * 1.42); g.addColorStop(0, 'rgba(6,6,8,.50)'); g.addColorStop(.18, 'rgba(6,6,8,.24)'); g.addColorStop(1, 'rgba(6,6,8,0)'); x.fillStyle = g; x.beginPath(); x.arc(...q, R * E * 1.42, 0, 7); x.fill(); // sombra hacia el hueco
      arco(x, v, z, R + .022, Math.PI, 2 * Math.PI); x.lineWidth = 1.3; x.strokeStyle = 'rgba(255,255,255,.28)'; x.stroke(); arco(x, v, z, R + .029, Math.PI, 2 * Math.PI); x.lineWidth = 2; x.strokeStyle = 'rgba(8,8,10,.34)'; x.stroke(); // labio
      for (const [w, a] of [[15, .10], [9, .22], [4, .35]]) { arco(h, v, z, R + .028, Math.PI * .98, 2.02 * Math.PI); h.lineWidth = w; h.strokeStyle = `rgba(0,0,0,${a})`; h.stroke(); }
      for (let i = 1; i < 10; i++) { const a = Math.PI * (1 + i / 10), X = q[0] + Math.cos(a) * (R + .055) * E, Y = q[1] + Math.sin(a) * (R + .055) * E; x.fillStyle = 'rgba(20,21,24,.6)'; x.beginPath(); x.arc(X, Y, 2.1, 0, 7); x.fill(); x.fillStyle = 'rgba(235,238,242,.55)'; x.beginPath(); x.arc(X - .5, Y - .6, .9, 0, 7); x.fill(); h.fillStyle = '#b4b4b4'; h.beginPath(); h.arc(X, Y, 1.8, 0, 7); h.fill(); }
      const at = v === 'I' ? 1 : -1, B = x.createLinearGradient(q[0] + at * R * E, 0, q[0] + at * (R + .55) * E, 0); B.addColorStop(0, 'rgba(38,31,26,.34)'); B.addColorStop(1, 'rgba(38,31,26,0)'); x.fillStyle = B; x.beginPath(); x.moveTo(q[0] + at * R * .8 * E, q[1] - .16 * E); x.quadraticCurveTo(q[0] + at * (R + .3) * E, q[1] - .05 * E, q[0] + at * (R + .55) * E, q[1] + .10 * E); x.lineTo(q[0] + at * (R + .55) * E, q[1] + .3 * E); x.lineTo(q[0] + at * R * .8 * E, q[1] + .3 * E); x.fill(); // polvo de freno detrás de cada rueda
    } for (const c of [x, h]) c.restore(); }
  // brillo desigual: velos de polvo y pasadas de trapo en la rugosidad, sin tocar faros ni pilotos
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, d = p.d; d.save(); d.globalCompositeOperation = 'lighter'; for (let i = 0; i < 260; i++) { const a = r() * W, b = r() * H, w = 30 + r() * 190; d.fillStyle = `rgba(0,${10 + r() * 16 | 0},0,.55)`; d.beginPath(); d.ellipse(a, b, w, 3 + r() * 16, (r() - .5) * .5, 0, 7); d.fill(); } d.restore();
}
export function librea(id, sec, an, ch) { const p = LIB[id](sec); ROT[id](p); if (DET) detalle(p, ch); p.suciedad(); return p.texturas(an); }
export function letrasRueda(id) { const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const x = c.getContext('2d'); x.fillStyle = id === 'ferralla' ? '#f0d91c' : '#fff'; for (const a of [90, 602]) x.fillRect(a, 12, 330, 40); const t = new THREE.CanvasTexture(c); t.wrapS = 1000; t.anisotropy = 8; return t; } // arco de color en el flanco del neumático, sin marca
