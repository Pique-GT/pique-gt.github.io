// Tiempos: siempre en este dispositivo; en la web propia, además, ranking mundial (js/nube.js); con sesión en claude.ai, progreso propio en la nube (te sigue a otro móvil u ordenador) y clasificación compartida.
import { laCiudad, CIUDADES } from './ciudades.js?v=e1b617aa';
import { escribe, interpreta } from './retos.js?v=e1b617aa';
const CL = 'pique-gt:madrid:4', PERFIL = ['apodo', 'coche', 'amb', 'asist', 'circ', 'cam'], AQUI = ['coche', 'amb', 'asist', 'circ', 'cam', 'cal', 'sens', 'sinc', 'girar', 'pant', 'mapa', 'fpsq', 'son'];
const lee = () => { try { const o = JSON.parse(localStorage.getItem(CL)); if (o) { for (const k of ['mejor6', 'mejorSev4', 'mejor5', 'mejorSev3']) delete o[k]; /* con las físicas nuevas, los tiempos de antes no valen */ return o; } for (const k of ['pique-gt:madrid:3', 'pique-gt:madrid:2', 'pique-gt:madrid:1', 'pique-gt:madrid', 'pique-gt']) { const v = JSON.parse(localStorage.getItem(k) || 'null'); if (v && v.apodo) return { apodo: v.apodo }; } return {}; } catch { return {}; } };
const graba = o => { try { localStorage.setItem(CL, JSON.stringify(o)); } catch { /* modo privado: solo dura la visita */ } };
const vale = v => v && Number.isFinite(v.t) && v.t > 45 && v.t < 900 && Array.isArray(v.sec) && Array.isArray(v.g) && v.g.every(Number.isFinite);
// un nombre = un jugador: se compara sin mayúsculas ni espacios. La base no admite . # $ / [ ]
const llaveDe = a => String(a || '').toLowerCase().replaceAll(' ', '');
export const limpio = v => String(v || '').replace(/[.#$\/\[\]\x00-\x1f\x7f]/g, '').trim().replace(/\s+/g, ' ').slice(0, 14).replace(/[\ud800-\udbff]$/, '').trim();
// enlace privado para usar la misma cuenta en otro aparato (#cuenta=…): va detrás de la almohadilla, así no llega a ningún servidor
const mete = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', ''), saca = t => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))));
const ultimos = o => Object.fromEntries(Object.entries(o || {}).sort((a, b) => b[1] - a[1]).slice(0, 80));
const mejorDe = o => Object.values(o || {}).filter(Boolean).reduce((a, b) => !a || b.t < a.t ? b : a, null);
export class Marcas {
  // el botón de borrar el tiempo propio solo lo ve quien ha entrado una vez con su llave (?llave=…); se queda puesto en ese navegador
  llave() { const k = new URLSearchParams(location.search).get('llave'); if (!k) return; let x = 2166136261; for (const c of k) x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0; for (let i = 0; i < 5e4; i++) x = Math.imul(x ^ (x >>> 15) ^ i, 16777619) >>> 0; if (x === 1966260208) { this.d.borrar = 1; graba(this.d); } history.replaceState(null, '', location.pathname); }
  // ?amigo=Nombre: el enlace que se manda por WhatsApp. Se guarda hasta que haya conexión y se pueda añadir
  enlace() { const a = new URLSearchParams(location.search).get('amigo'); if (!a) return; const n = limpio(a); if (n) { this.d.invita = n; const u = new URLSearchParams(location.search).get('u'); this.d.invitaU = /^[\w-]{6,40}$/.test(u || '') ? u : 0; graba(this.d); } const q = new URLSearchParams(location.search); q.delete('amigo'); q.delete('u'); history.replaceState(null, '', location.pathname + (String(q) ? '?' + q : '')); }
  constructor(q) { this.d = lee(); this.llave(); this.enlace(); this.leeCuenta(); this.nueva = !Object.keys(this.d).length; this.top = []; this.lejos = {}; this.piden = []; this.estado = 'cargando'; this.pon(q || this.d.circ); this.conecta(); }
  // ---- la misma cuenta en todos los aparatos
  leeCuenta() { const m = String(location.hash || '').match(/^#cuenta=([\w-]{20,4000})$/); if (!m) return; history.replaceState(null, '', location.pathname + location.search); try { const [re, clave, apodo] = saca(m[1]); if (typeof re === 'string' && re && /^[A-Z0-9]{8}$/.test(clave) && limpio(apodo)) this.trae = { re, clave, apodo: limpio(apodo) }; } catch { /* enlace cortado */ } this.malEnlace = !this.trae; }
  async enlaceCuenta() { if (!this.web || !this.id) return null; try { await this.pasa(); if (!this.mio) return null; if (!this.leida) await this.recupera(); if (!await this.subePerfil()) return null; const re = this.pasaporte(); return re ? `${location.origin}${location.pathname}#cuenta=${mete([re, this.clave, this.apodo])}` : null; } catch { return null; } }
  // si aquí se jugaba con el mismo nombre (o sin nombre), lo de este aparato se junta; si era otro jugador, lo suyo se guarda aparte y no se mezcla
  async usaCuenta() {
    const o = this.trae, d = this.d, viejo = this.id, mismo = !d.apodo || d.auto || llaveDe(d.apodo) === llaveDe(o.apodo); let w; try { w = await import('./nube.js?v=e1b617aa'); if (!w.hay) return false; } catch { return false; }
    const antes = localStorage.getItem('pique-gt:pase'); let id; try { id = await w.usa(o.re); } catch { return false; }
    if (viejo && viejo !== id) { if (mismo) { const nuevo = localStorage.getItem('pique-gt:pase'); try { await w.pon(antes); for (const K of Object.values(CIUDADES)) { await this.db.doc(K.ranking + '/' + viejo).delete().catch(() => 0); await this.db.doc(K.fantasmas + '/' + viejo).delete().catch(() => 0); } } finally { await w.pon(nuevo); } } else try { localStorage.setItem('pique-gt:antes', JSON.stringify({ d, pase: antes })); } catch { /* sin sitio */ } }
    if (!mismo) for (const k of Object.keys(d)) if (!AQUI.includes(k)) delete d[k]; for (const k of ['pedido', 'yo']) if (viejo !== id) delete d[k]; if (viejo !== id) { d.ocultoA = 0; delete d.oculto; }
    Object.assign(d, { apodo: o.apodo, clave: o.clave, auto: false }); clearTimeout(this.tp); this.leida = false; this.id = id; this.pon(this.K.id); graba(d); this.trae = null; return true;
  }
  // al volver al juego: trae lo que se haya cambiado en el otro aparato
  refresca() { if (!this.web || !this.id || Date.now() - (this.rec || 0) < 3e4) return; this.sinNube = false; this.recupera(); }
  pon(id) { const K = this.K = laCiudad(id); this.d[K.mejor] ||= {}; }
  cambia(id) { this.pon(id); this.top = []; if (this.db) this.escucha(); this.avisa(); } // al cambiar de circuito, su clasificación
  get apodo() { return this.d.apodo || ''; } set apodo(v) { this.d.apodo = v; this.d.auto = false; graba(this.d); this.perfil(); }
  ajuste(k, v) { if (v !== undefined && this.d[k] !== v) { this.d[k] = v; graba(this.d); if (PERFIL.includes(k)) this.perfil(); } return this.d[k]; }
  get mejor() { const m = Object.values(this.d[this.K.mejor]).filter(Boolean); return m.length ? m.reduce((a, b) => b.t < a.t ? b : a) : null; }
  deCoche(c) { return this.d[this.K.mejor][c] || null; }
  // ---- amigos: cada uno con su mejor vuelta en cada circuito, guardada aquí (y en la ficha privada de quien juega). Llegan pegando su reto o marcándolos en la clasificación
  get yo() { return this.d.yo ||= Array.from({ length: 8 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.random() * 32 | 0]).join(''); }
  // quien no ha puesto apodo también cuenta: sale como Piloto y un número hasta que se ponga uno
  nombre() { if (!this.apodo) { this.d.auto = true; this.d.apodo = 'Piloto ' + (1000 + Math.random() * 9000 | 0); graba(this.d); this.perfil(); } return this.d.apodo; }
  // ---- nombre único (web propia). nombres/<nombre> dice de quién es; cada jugador tiene una clave para recuperarlo desde otro móvil o si el navegador borra lo guardado
  get clave() { if (!this.d.clave) { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; this.d.clave = [...crypto.getRandomValues(new Uint8Array(8))].map(n => A[n & 31]).join(''); graba(this.d); } return this.d.clave; }
  // uno detrás de otro: guardar un tiempo y cambiar de nombre no se pueden cruzar
  async turno(f) { const a = this.fila; let s; this.fila = new Promise(r => { s = r; }); await a; try { return await f(); } finally { s(); } }
  async dueno(n) { try { return (await this.db.doc('nombres/' + llaveDe(n) + '/uid').get()).data() ?? null; } catch (e) { if (e.st === 401) return undefined; /* reglas sin nombres todavía */ throw e; } }
  // 'si' ya era mío, 'nuevo' acaba de ser mío, 'no' es de otro, 'sin' la base aún no lleva nombres
  async reserva(n, clave) {
    const d = await this.dueno(n); if (d === undefined) return 'sin'; if (d === this.id && this.d.clave) return 'si'; const o = { uid: this.id, clave: clave || this.clave };
    for (let i = 0; i < 2; i++) try { await this.entra(); await this.db.doc('nombres/' + llaveDe(n)).set(o); if (clave) { this.d.clave = clave; graba(this.d); } return d === this.id ? 'si' : 'nuevo'; } catch (e) { if (e.st !== 401) throw e; }
    return 'no';
  }
  async escribe(K, v) { if (this.d.oculto) return; await this.db.doc(K.fantasmas + '/' + this.id).set({ coche: v.coche, t: v.t, sec: v.sec, g: v.g }); await this.db.doc(K.ranking + '/' + this.id).set({ apodo: this.nombre().slice(0, 14), coche: v.coche, t: v.t, sec: v.sec, dia: new Date().toISOString().slice(0, 10) }); }
  // al hacerse con un nombre, los tiempos que ya tenía en la clasificación pasan a este jugador y queda una sola fila por circuito
  async adopta() {
    const k = llaveDe(this.apodo), fuera = []; for (const K of Object.values(CIUDADES)) { const s = await this.db.collection(K.ranking).get(); for (const x of s.docs) { const r = x.data(); if (x.id === this.id || llaveDe(r.apodo) !== k) continue; const f = await this.db.doc(K.fantasmas + '/' + x.id).get(), v = f.exists && f.data(); if (!vale(v) || v.t > r.t + .0005) continue; const o = this.d[K.mejor] ||= {}; if (!o[v.coche] || v.t < o[v.coche].t) { o[v.coche] = { coche: v.coche, t: v.t, sec: [...v.sec], g: [...v.g] }; this.nube(K.mejor, o[v.coche]); } fuera.push(K.ranking + '/' + x.id); } } graba(this.d);
    await this.filas(); for (const p of fuera) await this.db.doc(p).delete().catch(() => 0); if (fuera.length) this.avisa();
  }
  async filas() { for (const K of Object.values(CIUDADES)) { const m = mejorDe(this.d[K.mejor]); if (m) await this.escribe(K, m); } }
  // antes de apuntar un tiempo, el nombre tiene que ser suyo. Si resulta ser de otro, sale como Piloto y se le pide uno nuevo
  async asegura() {
    if (!this.web || this.sinNombres) return; for (let i = 0; i < 4; i++) { const n = this.nombre(), l = limpio(n); if (l && l !== n) { this.d.apodo = l; graba(this.d); } if (this.mio === llaveDe(this.apodo)) return; const r = l ? await this.reserva(l) : 'no'; if (r === 'sin') { this.sinNombres = true; return; } if (r !== 'no') { this.mio = llaveDe(l); if (r === 'nuevo') await this.adopta(); return; } if (!this.d.auto) this.quitado = n; this.d.apodo = ''; this.nombre(); this.avisa(); }
  }
  // lo que escribe el jugador. Devuelve 'si', 'no' (es de otro) o 'red'
  async ponNombre(v, clave) {
    v = limpio(v); if (!v) return 'si'; if (!this.web) { this.apodo = v; if (this.mejor) this.sube(this.mejor); return 'si'; }
    try {
      if (!this.id && !clave) { const d = await this.dueno(v); if (d) return 'no'; this.apodo = v; return 'si'; } // se registra al acabar la primera vuelta
      if (!this.id) { this.id = await this.entra(); this.recupera(); }
      return await this.turno(async () => { const antes = this.mio, r = await this.reserva(v, clave); if (r === 'no') return r; this.apodo = v; this.quitado = null; if (r === 'sin') { await this.filas(); return 'si'; } this.mio = llaveDe(v); if (r === 'nuevo') await this.adopta(); else await this.filas(); if (antes && antes !== this.mio) await this.db.doc('nombres/' + antes).delete().catch(() => 0); this.avisa(); return 'si'; });
    } catch { return 'red'; }
  }
  get amigos() { return this.d.amigos ||= {}; }
  reto(K = this.K) { const v = this.mejorEn(K); return v ? { txt: escribe({ circ: K.id, serie: K.mejor, id: this.yo, apodo: this.nombre(), v }), t: v.t } : null; }
  recibe(txt) {
    const o = interpreta(txt); if (!o) return { mal: 'Ahí no hay un reto entero. Copia el mensaje completo de tu amigo y pégalo otra vez.' }; const K = CIUDADES[o.circ]; if (!K) return { mal: 'Ese reto es de un circuito que este juego no tiene.' }; if (K.mejor !== o.serie) return { mal: 'Ese reto es de una versión anterior del circuito. Pídele a tu amigo que te mande otro.' }; if (o.id === this.yo) return { mal: 'Ese reto es tuyo. Mándaselo a un amigo.' };
    const A = this.amigos[o.id] ||= { v: {} }, a = A.v[o.circ], mejora = !a || o.v.t < a.t; if (!a && Object.keys(this.amigos).length > 60) { delete this.amigos[o.id]; return { mal: 'Has llegado a 60 amigos. Quita alguno para añadir otro.' }; } A.apodo = o.apodo; if (mejora) A.v[o.circ] = { coche: o.v.coche, t: o.v.t, reto: escribe({ circ: o.circ, serie: o.serie, id: o.id, apodo: o.apodo, v: o.v }), serie: o.serie }; graba(this.d); this.amigoNube(o.id); this.avisa(); return { id: o.id, apodo: o.apodo, circ: K, t: A.v[o.circ].t, mejora };
  }
  marca(id, si) { const t = Date.now(); (this.d[si ? 'puso' : 'quit'] ||= {})[id] = t; delete this.d[si ? 'quit' : 'puso']?.[id]; }
  olvida(id) { this.marca(id, false); delete this.amigos[id]; if (id.startsWith('u_') && this.d.sigo) delete this.d.sigo[id]; graba(this.d); this.caja('amigo-' + id)?.delete().catch(() => 0); this.avisa(); }
  // los de la clasificación se guardan solo por su identificador: su tiempo se lee siempre al día
  sigue(id, si, nombre, otro, enlace) { const S = this.d.sigo ||= {}, N = this.d.enl ||= {}; this.marca(id, si); if (si && enlace) N[id] = 1; else if (!si) delete N[id]; if (si) { if (!S[id] && Object.keys(S).length >= 60) return false; S[id] = nombre || this.deTabla(id)?.apodo || S[id] || 1; } else delete S[id]; this.piden = this.piden.filter(x => x.id !== id); graba(this.d); this.perfil(); this.avisa(); this.pideA(id, si, otro); return true; }
  // la fila de alguien en este circuito: de la tabla (los 100 primeros) o, si es un amigo que va más atrás, leída aparte
  deTabla(id, K = this.K) { return K === this.K && this.top.find(x => x.id === id) || this.lejos[K.ranking]?.[id] || null; }
  mejorEn(K) { return mejorDe(this.d[K.mejor]); }
  async faltan(K = this.K) { const S = this.d.sigo || {}, L = this.lejos[K.ranking] ||= {}, f = Object.keys(S).filter(i => K !== this.K || !this.top.some(x => x.id === i)); if (!this.web || !f.length) return; await Promise.all(f.map(async i => { try { const s = await this.db.doc(K.ranking + '/' + i).get(), x = s.exists && s.data(); L[i] = x && x.t > 45 && x.t < 900 ? { id: i, ...x } : null; } catch { /* se queda lo que hubiera */ } })); for (const i of f) if (L[i]?.apodo) S[i] = L[i].apodo; else if (typeof S[i] === 'string') try { /* juega con el mismo nombre desde otro aparato: ahora su fila es otra */ const d = await this.dueno(S[i]); if (d && d !== i && d !== this.id && S[i]) { const n = S[i]; delete S[i]; if (this.d.pedido) delete this.d.pedido[i]; S[d] ||= n; const s = await this.db.doc(K.ranking + '/' + d).get(), x = s.exists && s.data(); L[d] = x && x.t > 45 && x.t < 900 ? { id: d, ...x } : null; } } catch { /* se queda como estaba */ } graba(this.d); this.avisa(); }
  // ---- solicitudes/<a quién>/<de quién> = { apodo }: así la otra persona se entera y puede añadir de vuelta. Sin esas reglas en la base, se añade igual pero sin aviso
  async pasa() { if (!this.id) { this.id = await this.entra(); this.recupera(); } await this.turno(() => this.asegura()); }
  // quien llega por un enlace lo dice con un espacio detrás de su nombre (las reglas no dejan guardar nada más): quien mandó el enlace lo añade solo, sin preguntar. A los nombres de 14 letras no les cabe; con esos basta haber mandado algún enlace
  async pideA(id, si, otro) { if (!this.web) return; const D = this.d.pedido ||= {}; if (!si) delete D[id]; try { const c = this.db.doc(`solicitudes/${id}/${this.id}`); if (si) { await this.pasa(); for (const i of new Set([id, otro || id])) if (i !== this.id) await this.db.doc(`solicitudes/${i}/${this.id}`).set({ apodo: this.nombre() + (this.d.enl?.[id] && this.nombre().length < 14 ? ' ' : '') }); D[id] = 1; graba(this.d); await this.db.doc(`solicitudes/${this.id}/${id}`).delete(); } else if (this.id) await c.delete(); } catch { /* sin aviso */ } }
  // avisos que no llegaron a salir (sin conexión, reglas sin publicar…): se vuelven a mandar hasta que salgan
  async repide() { if (!this.web || this.pidiendo) return; this.pidiendo = true; try { for (const i of Object.keys(this.d.sigo || {})) if (!this.d.pedido?.[i]) await this.pideA(i, true); } finally { this.pidiendo = false; } }
  async solicitudes() { if (!this.web || !this.id) return; try { const s = await this.db.collection('solicitudes/' + this.id).get(), S = this.d.sigo ||= {}; this.piden = []; for (const d of s.docs) { const cru = String(d.data()?.apodo || ''), n = limpio(cru); if (n && !S[d.id] && (/\s$/.test(cru) || cru.length >= 14 && this.d.mande) && Object.keys(S).length < 60) { if (!Object.values(S).some(x => x !== 1 && llaveDe(x) === llaveDe(n))) (this.llegan ||= []).push(d.id); S[d.id] = n; this.marca(d.id, true); (this.d.pedido ||= {})[d.id] = 1; graba(this.d); this.perfil(); this.faltan(); } if (S[d.id] || n && Object.values(S).some(x => x !== 1 && llaveDe(x) === llaveDe(n))) { if (n && S[d.id] === 1) S[d.id] = n; this.db.doc(`solicitudes/${this.id}/${d.id}`).delete().catch(() => 0); } else if (n) this.piden.push({ id: d.id, apodo: n }); } this.piden.splice(30); this.avisa(); } catch { /* reglas sin solicitudes o sin conexión */ } }
  rechaza(id) { this.piden = this.piden.filter(x => x.id !== id); this.db.doc(`solicitudes/${this.id}/${id}`).delete().catch(() => 0); this.avisa(); }
  // añadir con el nombre, con el enlace o con el mensaje de WhatsApp entero
  async agrega(txt, u, enl) {
    const m = String(txt).match(/[?&]amigo=([^\s&#]+)/); let n = m ? m[1] : String(txt).trim(); u ||= String(txt).match(/[?&]u=([\w-]{6,40})/)?.[1]; if (m) try { n = decodeURIComponent(n.replace(/\+/g, ' ')); } catch { /* tal cual */ } if (!m && n.length > 24) return { mal: 'Escribe solo el nombre de tu amigo, o pega su enlace.' }; const raro = /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(n); n = limpio(n); if (!n) return { mal: 'Escribe el nombre de tu amigo.' }; if (!this.web) return { mal: 'Aquí solo puedes añadir amigos con su reto.' };
    try { const d = await this.dueno(n); if (!d) return { mal: raro ? 'Eso parece la clave secreta de tu amigo. No la uséis para esto: escribe su nombre.' : `No hay nadie que se llame ${n}. Mira que esté bien escrito.` }; if (d === this.id) return { mal: 'Ese eres tú. Mándale tu enlace a un amigo.' }; if (this.d.sigo?.[d]) return { ya: true, apodo: this.deTabla(d)?.apodo || n }; const s = await this.db.doc(this.K.ranking + '/' + d).get().catch(() => null), a = s?.exists && s.data().apodo || n; if (!this.sigue(d, true, a, u, !!m || enl)) return { mal: 'Has llegado a 60 amigos. Quita alguno para añadir otro.' }; this.faltan(); return { apodo: a }; } catch { return { mal: 'Sin conexión. Inténtalo otra vez.', red: true }; }
  }
  async invitado() { const n = this.d.invita; if (!n) return; const r = await this.agrega(n, this.d.invitaU, true); if (!r.red) { delete this.d.invita; delete this.d.invitaU; graba(this.d); } this.alInvita?.(r); }
  // el enlace propio: antes hay que tener el nombre a mi nombre
  async miEnlace() { if (!this.web) return null; try { await this.pasa(); return this.mio ? `${location.origin}${location.pathname}?amigo=${encodeURIComponent(this.apodo)}&u=${this.id}` : null; } catch { return null; } }
  listaAmigos(K = this.K) { const L = Object.entries(this.amigos).map(([id, a]) => { const v = a.v[K.id]; return { id: '#' + id, apodo: String(a.apodo || 'Alguien').slice(0, 14), ...(v && v.serie === K.mejor ? { t: v.t, coche: v.coche } : {}) }; }); for (const [i, n] of Object.entries(this.d.sigo || {})) if (i !== this.id) { const x = this.deTabla(i, K); L.push({ id: '@' + i, apodo: String(x?.apodo || (n === 1 ? 'Alguien' : n)).slice(0, 14), ...(x ? { t: x.t, coche: x.coche } : {}) }); } return L.sort((a, b) => (a.t ?? 1e9) - (b.t ?? 1e9)); }
  deAmigo(id) { const a = this.amigos[id], v = a?.v[this.K.id], o = v && interpreta(v.reto); return o ? { ...o.v, nombre: String(a.apodo || 'Alguien').slice(0, 14) } : null; }
  async amigoNube(id) { const a = this.amigos[id]; try { await this.caja('amigo-' + id)?.set({ amigo: id, apodo: a.apodo, v: a.v }); } catch { /* se queda en este dispositivo */ } }
  // puesto propio en la clasificación compartida y a quién se tiene justo delante
  // puesto entre todos los jugadores, no solo entre los 200 de la tabla. de: null mientras no se sabe el total
  puesto() {
    const m = this.mejor; if (this.estado !== 'online' || !m) return null; const O = this.top.filter(x => x.id !== this.id), d = O.filter(x => x.t < m.t), dentro = this.top.some(x => x.id === this.id);
    if (!this.corte) return { n: d.length + 1, de: O.length + 1, dentro, delante: d[d.length - 1] || null };
    const C = this.censos?.[this.K.ranking], de = C ? Math.max(C.n - this.repes + (C.yo ? 0 : 1), O.length + 1) : null; if (m.t <= this.corte) return { n: d.length + 1, de, dentro, delante: d[d.length - 1] || null };
    const D = C?.t === m.t ? C.tras.filter(x => x.id !== this.id) : null; return D ? { n: O.length + D.length + 1, de, dentro, delante: D[D.length - 1] || O[O.length - 1] || null, mas: C.tope } : null;
  }
  // recuento del circuito cuando la tabla está llena. El total se guarda 5 minutos; los de delante solo se piden si tu tiempo no entra en los 200
  async censo() {
    const K = this.K, k = K.ranking, m = this.mejor; if (!this.web || !this.corte || !m || this.contando) return; const C = (this.censos ||= {})[k], viejo = !C || Date.now() - C.a > 3e5, lejos = m.t > this.corte && C?.t !== m.t; if (!viejo && !lejos) return; this.contando = true;
    try { const q = this.db.collection(k), corte = this.corte, I = viejo ? await q.ids() : null, N = { ...C, ...(I ? { a: Date.now(), n: I.length, yo: I.includes(this.id) } : {}) }; if (m.t > corte) { const L = await q.entre('t', corte + .0001, m.t - .0001, 3000); N.tras = L; N.t = m.t; N.tope = L.length >= 3000; } this.censos[k] = N; if (this.K === K) this.avisa(); } catch { /* sin cobertura: se queda sin total hasta la próxima */ } this.contando = false;
  }
  guarda(v) { const a = this.d[this.K.mejor][v.coche]; const rec = !this.mejor || v.t < this.mejor.t; if (!a || v.t < a.t) { this.d[this.K.mejor][v.coche] = v; graba(this.d); this.nube(this.K.mejor, v); } this.d.vueltas = (this.d.vueltas || 0) + 1; graba(this.d); this.perfil(); if (rec) { this.sube(v); this.censo(); } return rec; }
  // quitar los tiempos propios de este circuito (los tres coches): ranking, fantasma, copia privada y este aparato. La cuenta, el nombre y el otro circuito no se tocan
  async borra() {
    const K = this.K, fuera = () => { this.d[K.mejor] = {}; (this.d.borrado ||= {})[K.mejor] = Date.now(); this.cola = null; graba(this.d); this.perfil(); }; if (!this.web || !this.id) { fuera(); this.avisa(); return 'si'; }
    try {
      return await this.turno(async () => {
        await this.entra(); const k = llaveDe(this.apodo), s = await this.db.collection(K.ranking).get(), otras = s.docs.filter(x => x.id !== this.id && k && llaveDe(x.data().apodo) === k).map(x => x.id), antes = this.d[K.mejor]; fuera();
        try { await this.db.doc(K.ranking + '/' + this.id).delete(); await this.db.doc(K.fantasmas + '/' + this.id).delete(); for (const c of ['corbeta', 'porron', 'ferralla']) await this.db.doc(`data/users/${this.id}/${K.mejor}-${c}`).delete(); } catch (e) { this.d[K.mejor] = antes; graba(this.d); throw e; }
        for (const i of otras) await this.db.doc(K.ranking + '/' + i).delete().catch(() => 0); // filas viejas con el mismo nombre
        if (this.K === K) this.top = this.top.filter(x => x.id !== this.id && !otras.includes(x.id)); this.avisa(); this.relee?.(); return 'si';
      });
    } catch { return 'red'; }
  }
  // esconder los tiempos propios (solo con llave): se quitan de la base los de todos los circuitos y no se suben más; aquí siguen guardados y al volver a mostrarlos se suben otra vez
  async oculta(si) {
    const antes = this.d.oculto; const antesA = this.d.ocultoA; this.d.oculto = si ? 1 : 0; this.d.ocultoA = Date.now(); graba(this.d); this.perfil(); if (!this.web || !this.id) return 'si';
    try {
      await this.turno(async () => {
        await this.entra(); if (!si) { await this.asegura(); return this.filas(); } this.cola = null; const k = llaveDe(this.apodo);
        for (const K of Object.values(CIUDADES)) { const s = await this.db.collection(K.ranking).get(), D = s.docs.filter(x => x.id === this.id || k && llaveDe(x.data().apodo) === k).map(x => x.id); for (const i of D) { const b = this.db.doc(K.ranking + '/' + i).delete(); await (i === this.id ? b : b.catch(() => 0)); } await this.db.doc(K.fantasmas + '/' + this.id).delete(); if (this.K === K) this.top = this.top.filter(x => !D.includes(x.id)); }
      }); this.avisa(); this.relee?.(); return 'si';
    } catch { this.d.oculto = antes; this.d.ocultoA = antesA; graba(this.d); this.perfil(); return 'red'; }
  }
  async conecta() {
    try { const u = window.claude && window.claude.use; if (!u) return await this.mundial(); const [db, us] = await Promise.all([u('db'), u('user')]); if (!db) { this.estado = 'local'; return this.avisa(); } this.db = db; this.id = us ? await us.id() : null; this.puede = us ? await us.can('data.write') : null; this.escucha(); this.recupera();
    } catch { this.estado = 'local'; this.avisa(); }
  }
  // en la web propia: la clasificación es la mundial. El pase (anónimo) solo se pide al guardar la primera vuelta
  async mundial() { const w = await import('./nube.js?v=e1b617aa'); if (!w.hay) { this.estado = 'local'; return this.avisa(); } this.web = true; this.relee = w.relee; this.db = w.db; this.entra = w.entra; this.pasaporte = w.pasaporte; this.id = w.quien(); this.puede = null; this.escucha(); if (this.id) { this.recupera(); this.solicitudes(); } this.invitado().finally(() => this.repide()); }
  escucha() {
    this.deja?.(); this.estado = 'cargando'; const K = this.K, t = setTimeout(() => { if (this.estado === 'cargando' && this.K === K) { this.estado = 'local'; this.avisa(); } }, 10000);
    this.deja = this.db.collection(K.ranking).orderBy('t').limit(this.web ? 240 : 200).onSnapshot(s => { if (this.K !== K) return; clearTimeout(t); this.estado = 'online'; const T = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(x => typeof x.t === 'number' && x.t > 45 && x.t < 900), yo = T.find(x => x.id === this.id), V = new Map(); if (this.web) { for (const x of T) { const k = llaveDe(x.apodo), a = V.get(k); if (!a) V.set(k, { ...x }); else if (x.id === this.id) a.id = x.id; } } const U = this.web ? [...V.values()] : T; this.top = U.slice(0, 200); /* se piden algunos de más por si hay nombres repetidos */ this.corte = this.web && U.length > 200 ? this.top[199].t : 0; this.repes = T.length - U.length; this.avisa(); this.censo(); if (this.visto !== K.id) { this.visto = K.id; this.faltan(); } else this.solicitudes(); /* cada minuto en el menú */ const m = this.mejor; if (!s.metadata?.fromCache && m && !this.puesta && (!yo || m.t < yo.t - .0005)) this.sube(m); }, () => { if (this.K !== K) return; clearTimeout(t); this.estado = 'local'; this.avisa(); });
  }
  avisa() { this.alCambiar && this.alCambiar(); }
  async sube(v) { if (this.web && this.primera) await this.primera; /* antes de publicar hay que saber si en el otro aparato se han ocultado o borrado los tiempos */ if (this.d.oculto || !this.db || this.puede === false || this.fallos > 4) return; if (!this.id && this.entra && !this.puesta) { this.puesta = true; try { this.id = await this.entra(); this.recupera(); } catch { this.fallos = (this.fallos || 0) + 1; } this.puesta = false; if (this.cola) { v = this.cola; this.cola = null; } } if (!this.id) return; if (this.puesta) { this.cola = v; return; } this.puesta = true; const K = this.K; try { await this.turno(async () => { await this.asegura(); const b = mejorDe(this.d[K.mejor]); if (b) await this.escribe(K, b); }); this.fallos = 0; } catch { this.mio = null; if (this.web) this.fallos = (this.fallos || 0) + 1; /* sin cobertura: se reintenta solo */ else this.puede = false; this.avisa(); } this.puesta = false; if (this.cola) { const c = this.cola; this.cola = null; if (this.K === K) this.sube(c); } }
  async fantasma(id) { try { const s = await this.db.doc(this.K.fantasmas + '/' + id).get(); if (!s.exists) return null; const f = s.data(); return Array.isArray(f.g) && f.g.length > 300 && f.g.every(Number.isFinite) ? f : null; } catch { return null; } }
  // ---- progreso propio: data/users/<yo>/ solo lo ve cada cual
  caja(n) { return this.db && this.id && !this.sinNube ? this.db.doc(`data/users/${this.id}/${n}`) : null; }
  async nube(clave, v) { const c = this.caja(`${clave}-${v.coche}`); if (!c) return; try { await c.set({ clave, coche: v.coche, t: v.t, sec: v.sec, g: v.g }); } catch { this.sinNube = true; } }
  // cómo de fluido va el juego en este aparato (nada personal): sirve para encontrar los tirones
  async fluidez(n, o) { if (this.web) return; /* en la web de todos no se apunta nada de nadie */ try { await this.caja('fps-' + n + '-' + (this.nf = ((this.nf || 0) % 4) + 1))?.set(o); } catch { /* no pasa nada */ } }
  perfil() { clearTimeout(this.tp); this.tp = setTimeout(() => this.subePerfil(), 1500); }
  async subePerfil() { clearTimeout(this.tp); const c = this.leida && this.caja('perfil'); if (!c) return false; const o = { vueltas: this.d.vueltas || 0 }; for (const k of PERFIL) if (this.d[k] !== undefined) o[k] = this.d[k]; o.yo = this.yo; o.sigo = Object.keys(this.d.sigo || {}).slice(0, 60); o.sigoN = Object.fromEntries(o.sigo.filter(i => typeof this.d.sigo[i] === 'string').map(i => [i, this.d.sigo[i]])); if (this.d.borrar) o.borrar = 1; o.oculto = this.d.oculto ? 1 : 0; o.ocultoA = this.d.ocultoA || (this.d.oculto ? 1 : 0); for (const k of ['quit', 'puso', 'borrado']) o[k] = ultimos(this.d[k]); const j = JSON.stringify(o); if (j === this.ultimo) return true; try { await c.set(o); this.ultimo = j; return true; } catch { this.sinNube = true; return false; } }
  recupera() { this.rec = Date.now(); const p = this.trabaja = (this.trabaja || Promise.resolve()).then(() => this.junta()); this.primera ||= p; return p; }
  async junta() { // junta lo de la nube con lo de este dispositivo y se queda con lo mejor de cada sitio
    if (!this.id) return; try {
      const s = await this.db.collection(`data/users/${this.id}`).get(), D = s.docs.map(d => ({ id: d.id, ...d.data() })), claves = new Set(Object.values(CIUDADES).map(c => c.mejor)), visto = {};
      const p = D.find(x => x.id === 'perfil'), T = o => Object.entries(o && typeof o === 'object' ? o : {}).filter(x => Number.isFinite(x[1]));
      if (p) { for (const [k, t] of T(p.borrado)) if (claves.has(k) && t > (this.d.borrado?.[k] || 0)) { (this.d.borrado ||= {})[k] = t; this.d[k] = {}; } if (p.ocultoA > (this.d.ocultoA || 0)) { this.d.oculto = p.oculto ? 1 : 0; this.d.ocultoA = p.ocultoA; } if (p.borrar) this.d.borrar = 1; }
      for (const x of D) if (claves.has(x.clave) && vale(x)) { visto[x.clave + x.coche] = x.t; const a = (this.d[x.clave] ||= {})[x.coche]; if (!a || x.t < a.t) this.d[x.clave][x.coche] = { coche: x.coche, t: x.t, sec: [...x.sec], g: [...x.g] }; }
      if (p) { this.d.vueltas = Math.max(this.d.vueltas || 0, p.vueltas | 0); if ((!this.d.apodo || this.d.auto) && typeof p.apodo === 'string' && p.apodo && !/^Piloto \d{4}$/.test(p.apodo)) { this.d.apodo = p.apodo.slice(0, 14); this.d.auto = false; } if (typeof p.yo === 'string' && /^[a-z0-9]{4,12}$/.test(p.yo)) this.d.yo = p.yo; const Q = this.d.quit ||= {}, P = this.d.puso ||= {}, S = this.d.sigo ||= {};
        for (const [i, t] of T(p.quit)) if (t > (P[i] || 0) && t > (Q[i] || 0)) { Q[i] = t; delete P[i]; delete S[i]; delete this.amigos[i]; if (this.d.pedido) delete this.d.pedido[i]; } for (const [i, t] of T(p.puso)) if (t > (P[i] || 0) && t > (Q[i] || 0)) { P[i] = t; delete Q[i]; }
        if (Array.isArray(p.sigo)) for (const i of p.sigo) if (typeof i === 'string' && !Q[i] && i !== this.id) { S[i] ||= limpio(p.sigoN?.[i]) || 1; (this.d.pedido ||= {})[i] = 1; /* el aviso ya salió desde el otro aparato */ } }
      for (const x of D) if (typeof x.amigo === 'string' && !this.d.quit?.[x.amigo] && /^[a-z0-9]{4,12}$/.test(x.amigo) && x.v && typeof x.v === 'object') { const A = this.amigos[x.amigo] ||= { apodo: String(x.apodo || 'Alguien').slice(0, 14), v: {} }; for (const [c, v] of Object.entries(x.v)) if (CIUDADES[c] && v && typeof v.reto === 'string' && Number.isFinite(v.t) && (!A.v[c] || v.t < A.v[c].t)) A.v[c] = { ...v }; } graba(this.d); if (!s.metadata?.fromCache) { this.leida = true; for (const k of claves) for (const v of Object.values(this.d[k] || {})) if (v && !(visto[k + v.coche] <= v.t)) await this.nube(k, v); this.perfil(); } if (this.web && [...claves].some(k => mejorDe(this.d[k]))) this.turno(() => this.asegura()).catch(() => 0); this.avisa();
    } catch { this.sinNube = true; }
  }
}
