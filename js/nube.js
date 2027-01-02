// Ranking mundial de la web propia. Hace lo mismo que la base de claude.ai (doc, collection…) pero contra una base Firebase Realtime Database, sin librerías.
// La clave web de Firebase no es secreta: lo que protege los datos son las reglas (tools/web/reglas.json).
import { WEB } from './web.js?v=e1b617aa';
const CL = 'pique-gt:pase', ID = WEB?.id || 'https://identitytoolkit.googleapis.com/v1', TK = WEB?.tk || 'https://securetoken.googleapis.com/v1';
export const hay = !!(WEB && WEB.apiKey && WEB.databaseURL);
const lee = () => { try { return JSON.parse(localStorage.getItem(CL)) || null; } catch { return null; } };
let pase = lee(), pide = null; const guarda = p => { pase = p; try { localStorage.setItem(CL, JSON.stringify(p)); } catch { /* modo privado: dura la visita */ } };
const manda = async (u, o) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); try { const r = await fetch(u, { ...o, signal: c.signal }), j = await r.json().catch(() => null); if (!r.ok) throw Object.assign(new Error('nube ' + r.status), { st: r.status, j }); return j; } finally { clearTimeout(t); } };
export const quien = () => pase?.uid || null;
// pase anónimo: se crea la primera vez que alguien acaba una vuelta, y se queda en su navegador
async function renueva() {
  if (pase?.uid) { try { const j = await manda(`${TK}/token?key=${WEB.apiKey}`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: pase.re }).toString() }); guarda({ uid: j.user_id, re: j.refresh_token, tk: j.id_token, fin: Date.now() + (j.expires_in - 120) * 1e3 }); return; } catch (e) { if (e.st !== 400) throw e; /* pase caducado o borrado: uno nuevo */ } }
  const j = await manda(`${ID}/accounts:signUp?key=${WEB.apiKey}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"returnSecureToken":true}' }); guarda({ uid: j.localId, re: j.refreshToken, tk: j.idToken, fin: Date.now() + (j.expiresIn - 120) * 1e3 });
}
// la misma cuenta en otro aparato: el enlace privado lleva el pase (nunca sale de ahí). Devuelve el identificador de esa cuenta
export const pon = t => { pase = JSON.parse(t); localStorage.setItem(CL, t); };
export const pasaporte = () => pase?.re || null;
export async function usa(re) { const j = await manda(`${TK}/token?key=${WEB.apiKey}`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: re }).toString() }); guarda({ uid: j.user_id, re: j.refresh_token, tk: j.id_token, fin: Date.now() + (j.expires_in - 120) * 1e3 }); return j.user_id; }
export async function entra() { if (!pase?.tk || !(Date.now() < pase.fin)) await (pide ||= renueva().finally(() => { pide = null; })); return pase.uid; }
// las rutas del juego → las de la base: 'data/users/yo/x' → 'usuarios/yo/x'; 'ranking7/yo' → 'ranking/ranking7/yo'
const ruta = p => /^(nombres|solicitudes)\//.test(p) ? p : p.startsWith('data/users/') ? 'usuarios/' + p.slice(11) : (p.startsWith('fantasmas') ? 'fantasmas/' : 'ranking/') + p;
const url = (p, q) => `${WEB.databaseURL.replace(/\/$/, '')}/${ruta(p).split('/').map(encodeURIComponent).join('/')}.json${q && q.length ? '?' + q.join('&') : ''}`, propia = p => /^(data\/users|solicitudes)\//.test(p);
// la vuelta del fantasma viaja como un texto corto en vez de miles de casillas
const mete = o => Array.isArray(o.g) ? { ...o, g: o.g.join(',') } : o, saca = o => o && typeof o.g === 'string' ? { ...o, g: o.g.split(',').map(Number) } : o;
const llave = async si => si ? (await entra(), ['auth=' + pase.tk]) : [];
const uno = (id, v) => ({ id, exists: v != null, data: () => saca(v) });
const pinta = new Set(); // clasificaciones en pantalla: se releen al guardar, al volver a la página y cada minuto en el menú (nunca corriendo)
const libre = () => !document.hidden && ['menu', 'fin'].some(i => { const e = document.getElementById(i); return e && !e.hidden; });
export const relee = () => { for (const f of pinta) f(); }; // al abrir la tabla de tiempos
setInterval(() => { if (libre()) for (const f of pinta) f(); }, 6e4); document.addEventListener('visibilitychange', () => { if (libre()) for (const f of pinta) f(); });
export const db = {
  doc: p => ({
    async get() { return uno(p.split('/').pop(), await manda(url(p, await llave(propia(p))))); },
    async set(o) { await manda(url(p, [...await llave(true), 'print=silent']), { method: 'PUT', body: JSON.stringify(mete(o)) }).catch(e => { if (e.st === 401 && pase) pase.fin = 0; throw e; }); if (p.startsWith('ranking')) for (const f of pinta) f(); },
    async delete() { await manda(url(p, await llave(true)), { method: 'DELETE' }); }
  }),
  collection: c => ({
    async get() { const o = await manda(url(c, await llave(propia(c)))); return { docs: Object.entries(o || {}).map(([k, v]) => uno(k, v)), metadata: { fromCache: false } }; },
    // cuántos hay en total: la base manda solo la lista de ids, no los tiempos
    async ids() { return Object.keys(await manda(url(c, ['shallow=true'])) || {}); },
    async entre(k, a, b, n) { const o = await manda(url(c, [`orderBy=${encodeURIComponent(JSON.stringify(k))}`, 'startAt=' + a, 'endAt=' + b, 'limitToFirst=' + n])); return Object.entries(o || {}).filter(([, v]) => v && typeof v === 'object').map(([id, v]) => ({ id, ...v })).sort((x, y) => x[k] - y[k]); },
    orderBy: k => ({ limit: n => ({ onSnapshot(bien, mal) {
      let vivo = true, visto = false; const f = async () => { try { const o = await manda(url(c, [`orderBy=${encodeURIComponent(JSON.stringify(k))}`, 'limitToFirst=' + n])); if (!vivo) return; visto = true; bien({ docs: Object.entries(o || {}).filter(([, v]) => v && typeof v === 'object').sort((a, b) => a[1][k] - b[1][k]).map(([i, v]) => uno(i, v)), metadata: { fromCache: false } }); } catch (e) { if (vivo && !visto) mal(e); } };
      pinta.add(f); f(); return () => { vivo = false; pinta.delete(f); };
    } }) })
  })
};
