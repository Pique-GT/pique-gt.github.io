// Texturas PBR 100 % procedurales: color + normal (Sobel sobre altura) + rugosidad/AO + emisión nocturna.
import { THREE, azar, sube, vacia } from './base.js?v=53afede2';
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let ANI = 8;
export const setAniso = a => ANI = a;
function tex(c, srgb, rep = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANI; return sube(t); }
export function normalDe(c, fuerza) {
  const w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h).data, o = lienzo(w, h), x = o.getContext('2d'), d = x.createImageData(w, h), D = d.data, H = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) H[i] = s[i * 4] / 255;
  for (let y = 0; y < h; y++) { const yu = ((y + h - 1) % h) * w, yd = ((y + 1) % h) * w, yy = y * w; for (let q = 0; q < w; q++) { const l = (q + w - 1) % w, r = (q + 1) % w, nx = (H[yy + l] - H[yy + r]) * fuerza, ny = (H[yd + q] - H[yu + q]) * fuerza, k = 1 / Math.hypot(nx, ny, 1), i = (yy + q) * 4; D[i] = (nx * k * .5 + .5) * 255; D[i + 1] = (ny * k * .5 + .5) * 255; D[i + 2] = (k * .5 + .5) * 255; D[i + 3] = 255; } }
  x.putImageData(d, 0, 0); vacia(c); return tex(o, false);
}
// ruido de valor que cose por los bordes
function campo(n, oct, sem, base = 4) {
  const r = azar(sem), F = new Float32Array(n * n); let amp = 1, tot = 0;
  for (let o = 0, f = base; o < oct; o++, f *= 2, amp *= .55) { const g = new Float32Array(f * f).map(r); tot += amp; for (let y = 0; y < n; y++) { const v = y / n * f, y0 = v | 0, b = v - y0, fy = b * b * (3 - 2 * b), a0 = (y0 % f) * f, a1 = ((y0 + 1) % f) * f; for (let x = 0; x < n; x++) { const u = x / n * f, x0 = u | 0, c = u - x0, fx = c * c * (3 - 2 * c), x1 = (x0 + 1) % f; F[y * n + x] += amp * ((g[a0 + x0] * (1 - fx) + g[a0 + x1] * fx) * (1 - fy) + (g[a1 + x0] * (1 - fx) + g[a1 + x1] * fx) * fy); } } }
  for (let i = 0; i < F.length; i++) F[i] /= tot; return F;
}
function deCampo(n, fn) { const c = lienzo(n, n), x = c.getContext('2d'), d = x.createImageData(n, n); for (let i = 0; i < n * n; i++) { const v = fn(i % n, i / n | 0, i); d.data[i * 4] = v[0]; d.data[i * 4 + 1] = v[1]; d.data[i * 4 + 2] = v[2]; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); return c; }
export function asfalto() { // árido visto: piedrecitas de 6 a 12 mm sobre betún, 1,3 m por azulejo
  const n = 512, m = 104, q = n / m, r = azar(9), X = new Float32Array(m * m).map(r), Y = new Float32Array(m * m).map(r), V = new Float32Array(m * m).map(r), S = new Float32Array(m * m).map(r), c = new Float32Array(n * n), h = new Float32Array(n * n), G = new Float32Array(n * n).map(r);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const cx = x / q | 0, cy = y / q | 0; let b = 9, id = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = ((cy + j + m) % m) * m + (cx + i + m) % m, dx = cx + i + X[k] - x / q, dy = cy + j + Y[k] - y / q, d = Math.hypot(dx, dy) / (.42 + .30 * S[k]); if (d < b) { b = d; id = k; } } const p = Math.min(1, Math.max(0, (1.05 - b) * 3)), v = V[id], t = v > .95 ? 172 : v > .80 ? 128 : 84 + v * 32; c[y * n + x] = 66 * (1 - p) + t * p + (G[y * n + x] - .5) * 16; h[y * n + x] = p * (.55 + .45 * S[id]) * (1 - .35 * Math.min(1, b)); }
  let md = 0; for (const v of c) md += (Math.max(0, v) / 255) ** 2.2; md /= c.length;
  return { media: [md, md * .967, md * .904].map(v => v.toFixed(4)).join(), map: tex(deCampo(n, (x, y, i) => { const v = c[i]; return [v, v * .985, v * .955]; }), true), normalMap: normalDe(deCampo(n, (x, y, i) => { const v = h[i] * 255; return [v, v, v]; }), 1.6), roughnessMap: tex(deCampo(n, (x, y, i) => [255, 240 - h[i] * 34, 0])) };
}
export function losas() { // granito de aceras y Sol
  const n = 512, A = campo(n, 5, 13, 8), r = azar(4), f = 8, t = new Float32Array(f * f).map(r);
  const j = (x, y) => { const q = n / f, fy = y / q | 0, sx = (x + (fy % 2) * q / 2) % n, a = sx % q, b = y % q; return { e: Math.min(a, b, q - a, q - b), id: fy * f + (sx / q | 0) }; };
  const c = deCampo(n, (x, y, i) => { const { e, id } = j(x, y), v = e < 1.6 ? 120 : 196 + (t[id] - .5) * 34 + (A[i] - .5) * 40; return [v, v * .98, v * .95]; });
  const h = deCampo(n, (x, y, i) => { const { e } = j(x, y), v = Math.min(1, e / 3) * 190 + A[i] * 60; return [v, v, v]; });
  return { map: tex(c, true), normalMap: normalDe(h, 2) };
}
export function grano() { // detalle fino común a piedra, enlucido y mármol
  const n = 256, A = campo(n, 6, 31, 4), r = azar(6), G = new Float32Array(n * n).map(r);
  const c = deCampo(n, (x, y, i) => { const v = 214 + (A[i] - .5) * 60 + (G[i] - .5) * 14; return [v, v, v]; }), h = deCampo(n, (x, y, i) => { const v = A[i] * 210 + G[i] * 40; return [v, v, v]; });
  return { map: tex(c, true), normalMap: normalDe(h, 1.6) };
}
export function hormigon() { // muro New Jersey, 4 m de módulo, con pintura
  const w = 1024, h = 256, c = lienzo(w, h), x = c.getContext('2d'), r = azar(8); x.fillStyle = '#d6d2c8'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() < .5 ? '90,84,76' : '255,252,244'},${r() * .07})`; x.fillRect(r() * w, r() * h, r() * 120, r() * 10); }
  for (let i = 0; i < 46; i++) { x.strokeStyle = `rgba(28,28,30,${.08 + r() * .22})`; x.lineWidth = 1 + r() * 4; x.beginPath(); const y = h * (.35 + r() * .5), a = r() * w; x.moveTo(a, y); x.lineTo(a + 60 + r() * 300, y + r() * 12 - 6); x.stroke(); }
  x.fillStyle = 'rgba(40,36,32,.55)'; x.fillRect(0, 0, 5, h); x.fillRect(w - 3, 0, 3, h); const g = x.createLinearGradient(0, h * .7, 0, h); g.addColorStop(0, 'rgba(50,44,38,0)'); g.addColorStop(1, 'rgba(50,44,38,.55)'); x.fillStyle = g; x.fillRect(0, 0, w, h); return tex(c, true);
}
export function valla() { // malla de seguridad (alfa)
  const n = 256, c = lienzo(n, n), x = c.getContext('2d'); x.clearRect(0, 0, n, n); x.strokeStyle = '#a7adb3'; x.lineWidth = 3.2; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, n); x.moveTo(0, i * 32); x.lineTo(n, i * 32); x.stroke(); } const t = tex(c, true); return t;
}
export function pancartas() { // patrocinadores sin nombre: solo los colores de cada uno, en franjas inclinadas
  const L = [['#c8102e', '#ffffff'], ['#ffd23f', '#5a2a10'], ['#1d4fa3', '#ffffff'], ['#f4f3ee', '#c8102e'], ['#0f7a4d', '#ffffff'], ['#f4f3ee', '#1d4fa3'], ['#f26a1b', '#ffffff'], ['#15171a', '#ffd23f']];
  const c = lienzo(2048, 1024), x = c.getContext('2d'); L.forEach(([a, b], i) => { const X = (i % 2) * 1024, Y = (i >> 1) * 256, f = (x0, w) => { x.beginPath(); x.moveTo(X + x0 + 90, Y); x.lineTo(X + x0 + w + 90, Y); x.lineTo(X + x0 + w - 90, Y + 256); x.lineTo(X + x0 - 90, Y + 256); x.fill(); };
    x.save(); x.beginPath(); x.rect(X, Y, 1024, 256); x.clip(); x.fillStyle = a; x.fillRect(X, Y, 1024, 256); x.fillStyle = b; f(110, 70); f(215, 26); f(740, 26); f(800, 70); x.fillRect(X, Y, 1024, 12); x.fillRect(X, Y + 244, 1024, 12); x.restore(); });
  return tex(c, true, false);
}
// Fachadas: 4 vanos × 4 plantas por azulejo. Casan con los elementos modelados en Blender.
export function fachada(est, N = 1024) {
  const C = lienzo(N, N), H = lienzo(N, N), R = lienzo(N, N), E = lienzo(N >> 1, N >> 1), c = C.getContext('2d'), h = H.getContext('2d'), k = R.getContext('2d'), e = E.getContext('2d'), r = azar(est * 77 + 5), q = N / 4, m = q / 3.2, f = q / 3.45;
  e.scale(.5, .5); c.fillStyle = '#fff'; c.fillRect(0, 0, N, N); h.fillStyle = '#808080'; h.fillRect(0, 0, N, N); k.fillStyle = 'rgb(255,222,0)'; k.fillRect(0, 0, N, N); e.fillStyle = '#000'; e.fillRect(0, 0, N, N);
  const todo = (col, alt, rug, x, y, w, hh) => { if (col) { c.fillStyle = col; c.fillRect(x, y, w, hh); } if (alt != null) { h.fillStyle = `rgb(${alt},${alt},${alt})`; h.fillRect(x, y, w, hh); } if (rug != null) { k.fillStyle = `rgb(255,${rug},0)`; k.fillRect(x, y, w, hh); } };
  // paramento
  if (est === 0) for (let i = 0; i < 2600; i++) { const a = r() * .06; c.fillStyle = r() < .5 ? `rgba(90,60,40,${a})` : `rgba(255,255,255,${a})`; c.fillRect(r() * N, r() * N, 10 + r() * 60, 4 + r() * 60); }
  if (est === 1) { const hh = q / 6; for (let y = 0; y < N; y += hh) { const o = ((y / hh | 0) % 2) * q / 4; for (let x = -q / 2; x < N; x += q / 2) { const v = 232 + r() * 23 | 0; todo(`rgb(${v},${v},${v - 4})`, 128 + r() * 14, null, x + o + 1.5, y + 1.5, q / 2 - 3, hh - 3); } } }
  if (est === 2) { const hh = N / 128, w = N / 32; for (let y = 0; y < N; y += hh) for (let x = -w; x < N; x += w) { const v = 188 + r() * 60 | 0; todo(`rgb(${v},${v * .96 | 0},${v * .93 | 0})`, 150 + r() * 20, null, x + ((y / hh | 0) % 2) * w / 2 + 1, y + 1, w - 2, hh - 2); } }
  if (est === 3) { todo('#e8ecee', 128, 120, 0, 0, N, N); for (let i = 0; i < 16; i++) todo('#b9bfc3', 150, 90, i * N / 16 - 2, 0, 4, N); }
  for (let p = 0; p < 4; p++) for (let v = 0; v < 4; v++) {
    const X = v * q, Y = N - (p + 1) * q, cx = X + q / 2, y0 = Y + q - .45 * f, w = 1.25 * m, hh = 2.3 * f, W = est === 3 ? 2.9 * m : w, HH = est === 3 ? 2.5 * f : hh;
    if (est < 3) { todo(est === 2 ? '#f6efe0' : '#fffdf6', 190, 200, cx - w / 2 - .17 * m, y0 - hh - .17 * f, w + .34 * m, hh + .17 * f); todo('#fffdf6', 215, 190, cx - .95 * m, y0, 1.9 * m, .12 * f); todo('#f1eadb', 200, 200, X, Y + q - .10 * f, q, .10 * f); }
    const g = c.createLinearGradient(0, y0 - HH, 0, y0); g.addColorStop(0, '#5d7486'); g.addColorStop(.5, '#33434f'); g.addColorStop(1, '#1f2a32'); todo(g, 40, 34, cx - W / 2, y0 - HH, W, HH);
    if (r() < .45 && est !== 3) { c.fillStyle = 'rgba(240,232,214,.55)'; c.fillRect(cx - w / 2, y0 - hh, w * .28, hh); c.fillRect(cx + w * .22, y0 - hh, w * .28, hh); } if (r() < .3) { c.fillStyle = 'rgba(236,230,215,.9)'; c.fillRect(cx - W / 2, y0 - HH, W, HH * (.2 + r() * .4)); }
    todo('#f2ede0', 120, 150, cx - .035 * m, y0 - HH, .07 * m, HH); todo('#f2ede0', 120, 150, cx - W / 2, y0 - HH * .72, W, .06 * f);
    if (r() < .42) { const b = .5 + r() * .5, tt = r() < .75 ? [255, 190, 104] : [225, 235, 255]; const ge = e.createLinearGradient(0, y0 - HH, 0, y0); ge.addColorStop(0, `rgb(${tt.map(z => z * b * .75 | 0)})`); ge.addColorStop(1, `rgb(${tt.map(z => z * b * .35 | 0)})`); e.fillStyle = ge; e.fillRect(cx - W / 2, y0 - HH, W, HH); e.fillStyle = '#000'; e.fillRect(cx - .035 * m, y0 - HH, .07 * m, HH); }
    c.fillStyle = 'rgba(70,52,36,.10)'; c.fillRect(cx - .9 * m, y0 + .12 * f, 1.8 * m, .3 * f);
  }
  return { map: tex(C, true), normalMap: normalDe(H, 3.2), roughnessMap: tex(R), emissiveMap: tex(E, true) };
}
export function bajos() {
  const W = 1024, Hh = 352, C = lienzo(W, Hh), E = lienzo(W, Hh), H = lienzo(W, Hh), c = C.getContext('2d'), e = E.getContext('2d'), h = H.getContext('2d'), r = azar(41), q = 256, m = 80; c.fillStyle = '#f2ead9'; c.fillRect(0, 0, W, Hh); h.fillStyle = '#999'; h.fillRect(0, 0, W, Hh); e.fillStyle = '#000'; e.fillRect(0, 0, W, Hh);
  ['', '', '', ''].forEach((t, i) => { const X = i * q; const col = ['#7a1f24', '#1f4f3a', '#23406e', '#3a2a20'][i]; c.fillStyle = col; c.fillRect(X + 20, 30, 216, 52);
    const g = c.createLinearGradient(0, 90, 0, 320); g.addColorStop(0, '#50616c'); g.addColorStop(1, '#20292f'); c.fillStyle = g; c.fillRect(X + 24, 90, 208, 230); h.fillStyle = '#333'; h.fillRect(X + 24, 90, 208, 230); for (let j = 0; j < 14; j++) { c.fillStyle = `hsla(${r() * 360},55%,60%,.5)`; c.fillRect(X + 34 + r() * 180, 210 + r() * 80, 8 + r() * 22, 14 + r() * 30); }
    const ge = e.createLinearGradient(0, 90, 0, 320); ge.addColorStop(0, '#ffcf8a'); ge.addColorStop(1, '#5a3c1c'); e.fillStyle = ge; e.fillRect(X + 24, 90, 208, 230); e.fillStyle = '#7a5a30'; e.fillRect(X + 20, 30, 216, 52); c.fillStyle = '#2a2d30'; c.fillRect(X + 124, 90, 7, 230); e.fillStyle = '#000'; e.fillRect(X + 124, 90, 7, 230); });
  return { map: tex(C, true), emissiveMap: tex(E, true), normalMap: normalDe(H, 2) };
}
