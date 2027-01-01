// Retos entre amigos: una vuelta entera (tiempo, parciales y recorrido del fantasma) cabe en un texto que se manda por donde sea y se pega en el menú de amigos.
// El recorrido va a 3,3 puntos por segundo y en segundas diferencias: casi todo cabe en un byte. Al leerlo se rehacen los 10 por segundo que usa el juego.
const PASO = 3, ENT = 'PGT1.', enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true });
const COCHES = ['corbeta', 'porron', 'ferralla'];
const suma = b => { let a = 7, c = 3; for (const x of b) { a = (a * 31 + x) % 65521; c = (c + a) % 65521; } return (a ^ c) & 0xffff; };
const a64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), de64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
function pon(B, v) { let u = v < 0 ? -v * 2 - 1 : v * 2; while (u > 127) { B.push(u % 128 | 128); u = Math.floor(u / 128); } B.push(u); }
function toma(b, p) { let u = 0, m = 1, x; do { if (p.i >= b.length || m > 2 ** 35) throw 0; x = b[p.i++]; u += (x & 127) * m; m *= 128; } while (x & 128); return u % 2 ? -(u + 1) / 2 : u / 2; }
const texto = (B, s) => { const t = enc.encode(s); B.push(t.length, ...t); }, lee = (b, p) => { const n = b[p.i++]; if (p.i + n > b.length) throw 0; const s = dec.decode(b.subarray(p.i, p.i + n)); p.i += n; return s; };
export function escribe({ circ, serie, id, apodo, v }) {
  const B = [1]; texto(B, circ); texto(B, serie); texto(B, id); texto(B, apodo.slice(0, 14)); B.push(Math.max(0, COCHES.indexOf(v.coche))); pon(B, Math.round(v.t * 1000)); pon(B, Math.round(v.sec[0] * 1000)); pon(B, Math.round(v.sec[1] * 1000));
  const n = v.g.length / 3 | 0, I = []; for (let i = 0; i < n; i += PASO) I.push(i); if (I[I.length - 1] !== n - 1) I.push(n - 1); pon(B, n); for (let c = 0; c < 3; c++) { let a = 0, d = 0, vu = 0, h0 = null; for (const i of I) { let q = v.g[i * 3 + c]; if (c === 2) { q /= 500; if (h0 !== null) { while (q + vu - h0 > Math.PI) vu -= 2 * Math.PI; while (q + vu - h0 < -Math.PI) vu += 2 * Math.PI; } h0 = q + vu; q = Math.round(h0 * 80); } const e = q - a; pon(B, e - d); a = q; d = e; } }
  const s = suma(B); B.push(s >> 8, s & 255); return ENT + a64(B) + '.'; // el punto marca el final: detrás puede venir más mensaje
}
// devuelve null si el texto no lleva un reto entero y sano: puede venir de cualquiera
export function interpreta(txt) {
  try {
    const i = String(txt).lastIndexOf(ENT); if (i < 0) return null; const m = String(txt).slice(i + ENT.length, i + 9000).replace(/[\s\u200b-\u200d\ufeff]/g, '').match(/^([\w-]+)\./); if (!m) return null; const b = de64(m[1]), L = b.length - 2; if (L < 40 || (b[L] << 8 | b[L + 1]) !== suma(b.subarray(0, L)) || b[0] !== 1) return null;
    const D = b.subarray(0, L), p = { i: 1 }, circ = lee(D, p), serie = lee(D, p), id = lee(D, p), apodo = lee(D, p).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 14), coche = COCHES[D[p.i++]], t = toma(D, p) / 1000, s1 = toma(D, p) / 1000, s2 = toma(D, p) / 1000, n = toma(D, p);
    if (!coche || !/^[a-z0-9]{4,12}$/.test(id) || !(t > 45 && t < 900) || !(s1 > 0 && s2 > 0 && s1 + s2 < t) || n < 100 || n > 9200 || Math.abs(n * .1 - t) > 2) return null; const I = []; for (let k = 0; k < n; k += PASO) I.push(k); if (I[I.length - 1] !== n - 1) I.push(n - 1);
    const C = [0, 1, 2].map(c => { const A = []; let a = 0, d = 0; for (const _ of I) { d += toma(D, p); a += d; if (Math.abs(a) > 2e5) throw 0; A.push(c === 2 ? a / 80 * 500 : a); } return A; }); if (p.i !== L) return null;
    const g = new Array(n * 3); for (let c = 0; c < 3; c++) { const A = C[c], u = A.length; for (let k = 0; k < u - 1; k++) { const i0 = I[k], w = I[k + 1] - i0, y0 = A[Math.max(0, k - 1)], y1 = A[k], y2 = A[k + 1], y3 = A[Math.min(u - 1, k + 2)], m1 = k ? (y2 - y0) / 2 : y2 - y1, m2 = k < u - 2 ? (y3 - y1) / 2 : y2 - y1; for (let j = 0; j <= w; j++) { const f = j / w, f2 = f * f, f3 = f2 * f; g[(i0 + j) * 3 + c] = Math.round((2 * f3 - 3 * f2 + 1) * y1 + (f3 - 2 * f2 + f) * m1 + (-2 * f3 + 3 * f2) * y2 + (f3 - f2) * m2); } } }
    return { circ, serie, id, apodo: apodo || 'Alguien', v: { coche, t, sec: [s1, s2, +(t - s1 - s2).toFixed(3)], g } };
  } catch { return null; }
}
