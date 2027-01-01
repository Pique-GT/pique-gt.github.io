// Física y pista. Sin dependencias del navegador: también corre en Node (tools/entrena.mjs).
// Ejes: x = este, z = sur (−norte), y = arriba. Rumbo h: adelante = (sin h, cos h). Izquierda = +.
export const DT = 1 / 120;
const G = 9.81, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const angulo = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };

export class Pista {
  constructor(d) {
    const T = d.track, n = this.n = T.length;
    this.L = d.L; this.ds = d.L / (n - 1); this.nombres = d.names; this.salida = d.hitos.salida; this.meta = d.hitos.meta; this.w = i => i < 0 ? 0 : i >= n ? n - 1 : i; // tramo abierto: los índices no dan la vuelta
    for (const k of ['x', 'z', 'y', 'wl', 'wr', 'tx', 'tz', 'k', 'pend']) this[k] = new Float64Array(n);
    T.forEach((p, i) => { this.x[i] = p[0]; this.z[i] = -p[1]; this.y[i] = p[2]; this.wl[i] = p[3]; this.wr[i] = p[4]; });
    for (let i = 0; i < n; i++) {
      const a = this.w(i - 1), b = this.w(i + 1), dx = this.x[b] - this.x[a], dz = this.z[b] - this.z[a], l = Math.hypot(dx, dz);
      this.tx[i] = dx / l; this.tz[i] = dz / l; this.pend[i] = (this.y[b] - this.y[a]) / l;
    }
    // Paseos de los parques: de aquí a aquí hay setos y hojas. El suelo es asfalto en todo el recorrido.
    this.tramos = d.parque || d.tierra || [[d.hitos.retiro + 8, d.hitos.retiro2 - 8], [d.hitos.final + 6, d.L + 9]];
    for (let i = 0; i < n; i++) {
      const a = this.w(i - 1), b = this.w(i + 1);
      this.k[i] = angulo(Math.atan2(this.tx[b], this.tz[b]) - Math.atan2(this.tx[a], this.tz[a])) / (2 * this.ds);
    }
  }
  // Proyecta un punto sobre el eje. `pista` = índice anterior (búsqueda local).
  proyecta(x, z, i0 = -1, o = {}) {
    const n = this.n; let bi = 0, bd = 1e18;
    const mira = i => { const d = (x - this.x[i]) ** 2 + (z - this.z[i]) ** 2; if (d < bd) { bd = d; bi = i; } };
    if (i0 < 0) for (let i = 0; i < n; i++) mira(i); else for (let j = -8; j <= 12; j++) mira(this.w(i0 + j));
    const px = x - this.x[bi], pz = z - this.z[bi];
    let u = (px * this.tx[bi] + pz * this.tz[bi]) / this.ds, i = bi;
    if (u < 0 && bi) { i = bi - 1; u += 1; }
    u = clamp(u, 0, 1); const j = this.w(i + 1);
    const tx = lerp(this.tx[i], this.tx[j], u), tz = lerp(this.tz[i], this.tz[j], u), l = Math.hypot(tx, tz);
    o.i = i; o.u = u; o.s = (i + u) * this.ds; o.tx = tx / l; o.tz = tz / l;
    const cx = lerp(this.x[i], this.x[j], u), cz = lerp(this.z[i], this.z[j], u);
    o.d = (x - cx) * o.tz - (z - cz) * o.tx;                      // + = izquierda
    o.wl = lerp(this.wl[i], this.wl[j], u); o.wr = lerp(this.wr[i], this.wr[j], u);
    o.y = lerp(this.y[i], this.y[j], u); o.pend = lerp(this.pend[i], this.pend[j], u); o.k = lerp(this.k[i], this.k[j], u);
    return o;
  }
  punto(s, d = 0) {
    const n = this.n; const f = clamp(s / this.ds, 0, n - 1.001);
    const i = Math.floor(f), j = i + 1, u = f - Math.floor(f);
    const tx = lerp(this.tx[i], this.tx[j], u), tz = lerp(this.tz[i], this.tz[j], u);
    return { x: lerp(this.x[i], this.x[j], u) + tz * d, z: lerp(this.z[i], this.z[j], u) - tx * d, y: lerp(this.y[i], this.y[j], u), h: Math.atan2(tx, tz), i, tx, tz };
  }
}

const interp = (t, x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) return lerp(t[i - 1][1], t[i][1], (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); return t[t.length - 1][1]; };
// Curva de neumático: sube hasta el pico (~7,5°) y cae con suavidad: avisa antes de irse.
const PICO = 0.125;
const goma = a => { const s = Math.abs(a) / PICO, f = s < 1 ? s * (1.5 - .5 * s * s) : Math.max(.80, 1 - .10 * (s - 1)); return a < 0 ? -f : f; };

// Tacto del volante. suave: cuánto se guarda al empezar a girar; entra / recta: rapidez con que se suelta el resto dentro de una curva o en recta; pie: aceleración de la mano; sube: rapidez con que el coche se apoya; extra: agarre de más ya apoyado; morro: reparto hacia delante
export const TACTO = { suave: .75, pie: 35, entra: 3.5, recta: .8, sube: 1.6, extra: .30, morro: .10 };
// Tierra. agarre: el que queda respecto al asfalto; angulo: cuánto se cruza el coche a fondo de volante (radianes); entra / sale: rapidez con que se cruza y se endereza; guia: cuánto obedece la trayectoria al volante aunque el coche vaya de lado (0 = solo neumáticos)
// Tierra: no es perder agarre, es derrapar con control. El volante lleva la trayectoria y el coche se cruza encima de ella; el gas aguanta el ángulo.
// agarre: casi el del asfalto; angulo: cruce máximo (rad); entra/cruza/sale: rapidez al cruzarse, al cambiar de lado y al enderezar; aguanta: cuánto frena el gas ese enderezado
export const TIERRA = { agarre: .93, angulo: .54, entra: 5.5, cruza: 6.5, sale: 5.2, aguanta: .45, guia: .94, tira: .10 };
// Freno de mano: bloquea las ruedas de atrás y el coche se cruza hacia donde mira el volante, con el giro asistido. angulo: cruce a fondo (rad); entra / sale: rapidez con que actúa y con que devuelve el agarre; gira: cuánto más dobla la trayectoria; frena: cuánto retiene
// Deslizamiento a la salida. Entrar pasado, o frenar con el volante girado, va cargando `forz`; al dar gas todavía girando, esa carga se suelta y la zaga se abre más o menos según lo forzado de la entrada.
// Se recoge sola: con el volante recto enseguida, y aguantándolo en poco más de medio segundo. Una entrada limpia no desliza nada.
export const DESLIZA = { desde: .95, tope: .50, carga: 4, olvida: .5, base: .36, mas: .52, entra: 5.5, sale: 1.7, gasta: .22, angulo: .52, manda: .62, traccion: .16, abre: .06, tuerce: .15, pega: 1.2, chicane: .95, mira: 1.5 };
export const MANO = { angulo: .66, entra: 11, sale: 3.4, gira: 1.50, frena: .62 };
export const suelo = (P, i) => P.tierra ? P.tierra[i] || 0 : 0;
export const agarra = t => 1 - (1 - TIERRA.agarre) * t;
export class Coche {
  constructor(ficha, pista) { this.f = ficha; this.pista = pista; this.p = {}; this.reset(0, 0); }
  reset(s, vel, d = 0, dh = 0) {
    const q = this.pista.punto(s, d); q.h += dh;
    Object.assign(this, { x: q.x, z: q.z, y: q.y, h: q.h, u: vel, v: 0, r: 0, dir: 0, man: 0, vd: 0, apoyo: 0, gas: 0, freno: 0, marcha: 1, rpm: 2000, corte: 0, desliza: 0, chirrido: 0, golpe: 0, tocado: 0, roce: 0, ax: 0, ay: 0, tcs: 0, tierra: 0, cruce: 0, derrape: 0, hm: 0, forz: 0, sl: 0, ayM: 30, chi: 0, bloq: false });
    this.pista.proyecta(this.x, this.z, q.i ?? -1, this.p);
    while (this.marcha < 6 && this.u * 3.6 > this.f.marchas[this.marcha - 1] * .93) this.marcha++;
  }
  // mando: {dir −1..1 (+ izquierda), gas 0..1, freno 0..1, mano bool}
  paso(mando, dt = DT) {
    const f = this.f, L = f.a + f.b, u = this.u, V = Math.max(Math.abs(u), 0.1), kmh = u * 3.6;
    // --- mandos con inercia humana
    // Volante en tres tiempos: entra suave, llega a tope al mantenerlo y, con el coche ya apoyado en la curva, gira más de lo que giraba al entrar.
    const vel = 5.6 - 2.2 * clamp(kmh / 260, 0, 1), md = Math.abs(mando.dir), igual = Math.sign(mando.dir) === Math.sign(this.dir) || Math.abs(this.dir) < .02;
    const lado = Math.sign(mando.dir || this.dir), P = this.pista, ti = this.tierra = suelo(P, this.p.i), kc = Math.max(this.p.k * lado, P.k ? P.k[P.w(Math.floor((this.p.s + V * .3) / P.ds))] * lado : 0), curva = clamp((kc - .002) / .006, 0, 1); // hay curva hacia ese lado, aquí o a tres décimas
    this.bloq = !!mando.mano && u > 1.5; this.hm = clamp(this.hm + (mando.mano && u > 5 ? MANO.entra : -MANO.sale) * dt, 0, 1); const hm = this.hm;
    /* ¿viene enseguida una curva hacia el otro lado? Entonces la zaga se abre menos y se recoge antes, para llegar recto a la siguiente */
    { let o = 0; if (P.k && u > 8) for (let m = 6; m < 14 + V * DESLIZA.mira; m += 4) o = Math.max(o, -P.k[P.w(Math.floor((this.p.s + m) / P.ds))] * lado); const c = clamp((o - .006) / .010, 0, 1); this.chi += clamp(c - this.chi, -dt * 2.5, dt * 5); }
    { const D = DESLIZA, chi = this.chi, giro = Math.abs(this.dir), pasado = clamp((V * V * kc / this.ayM - D.desde) / D.tope, 0, 1), f0 = u > 10 ? Math.max(pasado, .8 * hm, .45 * this.freno * clamp((giro - .35) / .4, 0, 1) * clamp((kmh - 60) / 60, 0, 1)) : 0;
      this.forz = clamp(this.forz + (f0 > this.forz ? (f0 - this.forz) * D.carga : -D.olvida * (kc < .004 ? 2 : 1)) * dt - this.sl * D.gasta * dt, 0, 1); /* al estilo de los rallies pero con agarre de asfalto: en curva el coche siempre va un poco cruzado y se guía con el volante; cuanto más forzada la entrada y más gas, más se abre la zaga */
      const enc = clamp((kc - .003) / .008, 0, 1), q = u > 8 ? clamp((D.base * enc + D.mas * this.forz) * (.55 + .45 * this.gas), 0, 1) * clamp((giro - .20) / .45, 0, 1) * (1 - .12 * this.freno) * (1 - D.chicane * chi) : 0; this.sl += clamp(q - this.sl, -dt * D.sale * (1 + 1.2 * chi), dt * D.entra); }
    const sl = this.sl, sua = Math.min(1, sl * DESLIZA.pega), agu = sua * sua * (3 - 2 * sua), de = Math.max(ti, hm, agu * DESLIZA.manda * (.55 + .45 * sl)); // de: cuánto manda el derrape controlado
    this.man = md > .5 && igual ? Math.min(1, this.man + dt * (this.sens || 1) * lerp(lerp(TACTO.recta, TACTO.entra, curva), 6, de)) : Math.max(0, this.man - dt * 6);                  // cuánto lleva manteniendo el giro
    const sn = this.sens || 1; /* sensibilidad elegida en Ajustes: cambia lo deprisa que gira el volante y lo que hace un toque corto; manteniendo pulsado se llega al mismo tope. A 1 no toca nada */
    const meta = mando.dir * (1 - clamp(TACTO.suave + (1 - sn) * .35, .4, .92) * (1 - .5 * ti) * (1 - hm) * clamp((md - .5) * 2, 0, 1) * (1 - this.man)), dd = meta - this.dir, cruza = this.dir && Math.sign(dd) !== Math.sign(this.dir);
    this.vd = cruza ? vel * 1.9 : Math.min(vel, Math.max(1.6, this.vd) + dt * TACTO.pie); if (Math.abs(dd) < .02) this.vd = 0; // la mano arranca despacio; al enderezar o cambiar de lado, rápida
    this.dir += clamp(dd, -dt * this.vd * sn, dt * this.vd * sn);
    const cur = (1 - ti) * curva * clamp((Math.abs(this.dir) - .55) / .4, 0, 1) * clamp((Math.abs(this.r) * V / (f.mu * G) - .35) / .4, 0, 1); this.apoyo += clamp(cur - this.apoyo, -dt * 4, dt * TACTO.sube); const ap = this.apoyo * this.apoyo * (3 - 2 * this.apoyo);
    this.tocado = Math.max(0, this.tocado - dt); /* tras un golpe fuerte el motor se ahoga un momento */ const pg = this.tocado > 0 ? Math.min(mando.gas, .3) : mando.gas; this.gas += clamp(pg - this.gas, -dt * 14, dt * 7); this.freno += clamp(mando.freno - this.freno, -dt * 14, dt * 9);
    // --- cargas
    const Fz = f.m * G + f.cl * u * u, tr = clamp(this.ax * f.m * .46 / L, -.3 * Fz, .3 * Fz);
    const Nf = Fz * f.b / L * .5 + Fz * .5 * f.b / L - tr, Nr = Fz * f.a / L + tr;
    const mu = f.mu * agarra(ti) * (1 + TACTO.extra * ap), Ff = Math.max(600, mu * (1 + TACTO.morro * ap) * Nf), Fr = Math.max(600, mu * f.equilibrio * Nr);
    // --- dirección: el tope sigue al agarre disponible, con contravolante asistido
    const ayMax = mu * Fz / f.m, lim = Math.min(.52, Math.atan(L * ayMax / (V * V + 6)) + PICO * .9);
    this.ayM = ayMax; const beta = u > 4 ? Math.atan2(this.v - f.b * this.r, V) : 0;
    const ayuda = clamp(Math.abs(beta) - .05 * (1 - de), 0, lerp(.35, .60, de)) * Math.sign(beta) * lerp(.75, .92, de); // en la tierra las ruedas de delante apuntan casi solas hacia donde va el coche
    const delta = clamp(this.dir * lim + ayuda, -.6, .6);
    // --- motor y cambio
    const tope = f.marchas[this.marcha - 1];
    let rpm = Math.max(f.rpmRal, f.rpmMax * V * 3.6 / tope);
    if (this.corte > 0) this.corte -= dt;
    else if (rpm > f.rpmMax * .985 && this.marcha < 6) { this.marcha++; this.corte = .07; this.cambio = 1; }
    else if (this.marcha > 1 && kmh < f.marchas[this.marcha - 2] * (this.freno > .1 ? .86 : .70)) { this.marcha--; this.corte = .05; this.cambio = -1; }
    rpm = Math.max(f.rpmRal, f.rpmMax * V * 3.6 / f.marchas[this.marcha - 1]);
    if (kmh < 45) rpm = Math.max(rpm, lerp(f.rpmRal, f.rpmMax * .6, this.gas));
    this.rpm += (Math.min(rpm, f.rpmMax * 1.02) - this.rpm) * Math.min(1, dt * 28);
    // fuerza = potencia/velocidad modulada por la curva de par en la marcha metida
    const vm = f.marchas[this.marcha - 1] / 3.6, par = interp(f.par, this.rpm), w = clamp(V / vm, .18, 1.02);
    let Fm = this.corte > 0 && this.cambio > 0 ? 0 : this.gas * f.P * 1.02 * par / vm * (w > 1.005 ? 0 : 1);
    const mot = (1 - this.gas) * 900 * (this.rpm / f.rpmMax);                    // freno motor
    Fm *= 1 - DESLIZA.traccion * sl; // la rueda que resbala empuja menos
    if (mando.mano) Fm = 0; // con las ruedas de atrás bloqueadas el motor no empuja
    const gmax = Fr * .97; this.tcs = Fm > gmax ? 1 : 0; if (Fm > gmax) Fm = gmax;    // control de tracción
    // ABS: la frenada nunca gasta todo el neumático, y cuanto más giras más se reparte hacia girar. El eje trasero frena siempre menos que el delantero.
    const giro = Math.min(1, Math.abs(this.dir)), abs = 1 - .42 * giro;
    let Bf = this.freno * Ff * .97 * abs, Br = this.freno * Fr * .62 * abs + (mando.mano ? Fr * MANO.frena : 0);
    if (u < .5) { Bf *= Math.max(0, u * 2); Br *= Math.max(0, u * 2); }
    // --- neumáticos
    const af = Math.atan2(this.v + f.a * this.r, V) - delta, ar = Math.atan2(this.v - f.b * this.r, V);
    const lento = clamp(u / 5, 0, 1);
    const cf = Math.sqrt(Math.max(.08, 1 - (Bf / Ff) ** 2 * .45)), cr = Math.sqrt(Math.max(.08, 1 - ((Fm - Br) / Fr) ** 2 * lerp(.12, .72, hm)));
    const pi = 1 - .35 * ti /* la goma avisa más tarde y se va más despacio */, Yf = -goma(af * pi) * Ff * cf * lento, Yr = -goma(ar * pi) * Fr * cr * lento;
    let X = Fm - mot * lento - Bf * Math.cos(delta) - Br - Yf * Math.sin(delta) - f.cd * u * Math.abs(u) - 180 * lento - f.m * G * this.p.pend * (Math.sin(this.h) * this.p.tx + Math.cos(this.h) * this.p.tz);
    if (mando.atras && u < 1.5) { X = -4500 * (u > -6 ? 1 : 0); }
    // en la tierra el volante dobla la trayectoria sin rodeos, y el coche cruzado sigue tirando hacia dentro mientras aguantes el ángulo
    const Vv = Math.hypot(u, this.v) || 1, dobla = clamp(this.dir * .93 + this.cruce / TIERRA.angulo * TIERRA.tira, -1, 1) * ayMax * .97 * lento * lerp(1, MANO.gira, hm) * (1 + DESLIZA.tuerce * sl * (1 - this.forz) - DESLIZA.abre * sl * this.forz), gu = de * TIERRA.guia;
    const ax = X / f.m - gu * dobla * this.v / Vv * .88, ay = lerp((Yf * Math.cos(delta) + Yr) / f.m, dobla * Math.abs(u) / Vv, gu);
    this.u += (ax + this.v * this.r) * dt; this.v += (ay - u * this.r) * dt;
    const Iz = f.m * 1.75;
    this.r += (f.a * Yf * Math.cos(delta) - f.b * Yr) / Iz * dt * (1 - .8 * de); this.r -= this.r * dt * .8;
    // El volante pide un ángulo de cruce y el coche lo coge enseguida; con gas o freno de mano, más. Al soltar endereza suave, y con gas aguanta un poco más. No puede hacer un trompo.
    const pide = this.dir * clamp((u - 4) / 7, 0, 1) * lerp(1, .55, clamp((u - 24) / 26, 0, 1)) * Math.max(ti * TIERRA.angulo * Math.min(1.3, .55 + .45 * this.gas + .30 * this.freno), mando.mano ? hm * MANO.angulo : 0, sl * DESLIZA.angulo), otro = pide * this.cruce < 0, mas = Math.abs(pide) > Math.abs(this.cruce);
    this.cruce += (pide - this.cruce) * (1 - Math.exp(-dt * (otro ? TIERRA.cruza : mas ? TIERRA.entra : TIERRA.sale * (1 - TIERRA.aguanta * this.gas))));
    const va_ = u > 3 ? -Math.atan2(this.v, u) : 0; if (de > 0 && u > 3) this.r += ((dobla * gu + ay * (1 - gu)) / Vv + (this.cruce - va_) * 9 - this.r) * Math.min(1, dt * 16 * de); this.derrape = de * clamp(Math.abs(va_) / .30, 0, 1) * clamp(u / 8, 0, 1);
    // control de estabilidad: si el coche gira más de lo que pide el volante, o la zaga se descuelga, lo recoge. El freno de mano lo desconecta para poder derrapar.
    if (u > 6 && !mando.mano && de < 1) {
      const rq = clamp(u * delta / (L + .0022 * u * u), -ayMax / u, ayMax / u), sobra = this.r - rq, va = Math.sign(this.r) === Math.sign(sobra) || Math.abs(rq) < .05 ? 1 : .35, bt = Math.abs(beta) - .035;
      const as = (1 - de) * (1 - .92 * agu); this.r -= sobra * va * (5.5 + 5.5 * this.freno) * dt * as; if (bt > 0) { this.v -= this.v * Math.min(1, bt * 90 * dt * as * as); this.r -= this.r * Math.min(.9, bt * 40 * dt * as * as); }
      this.esc = va * Math.min(1, Math.abs(sobra) * 2);
    } else this.esc = 0;
    if (Math.abs(u) < 5) { const k = 1 - Math.abs(u) / 5; this.r = lerp(this.r, u * Math.tan(delta) / L, Math.min(1, k * dt * 40)); this.v *= 1 - Math.min(1, k * dt * 20); }
    if (this.u < 0 && !mando.atras) this.u = Math.min(0, this.u + 9 * dt);
    this.ax = lerp(this.ax, ax, Math.min(1, dt * 10)); this.ay = lerp(this.ay, ay, Math.min(1, dt * 10));
    this.h += this.r * dt; const S = Math.sin(this.h), C = Math.cos(this.h);
    this.x += (S * this.u + C * this.v) * dt; this.z += (C * this.u - S * this.v) * dt;
    this.delta = delta; this.desliza = beta;
    const res = Math.max(Math.abs(af), Math.abs(ar)) / PICO;
    this.chirrido = lerp(this.chirrido, (1 - ti) * clamp((res - .85) * 1.6, 0, 1) * clamp(u / 12, 0, 1) + (this.freno > .8 && u > 15 ? .18 : 0) + (this.bloq ? .55 * clamp(u / 9, 0, 1) : 0) + .75 * sl, Math.min(1, dt * 14)); this.chirrido = Math.min(1, this.chirrido);
    this.muros(dt);
    this.pista.proyecta(this.x, this.z, this.p.i, this.p); this.y = this.p.y;
    if (this.p.s < 1 && this.u < 0 || this.p.s > this.pista.L - 5 && this.u > 0) this.u = 0;
  }
  muros(dt) {
    this.golpe = 0; this.roce = Math.max(0, this.roce - dt * 5);
    for (const e of [1.75, -1.75]) {
      const S = Math.sin(this.h), C = Math.cos(this.h), q = this.pista.proyecta(this.x + S * e, this.z + C * e, this.p.i, this._q ||= {});
      const lado = q.d > 0 ? 1 : -1, pen = Math.abs(q.d) + .98 - (lado > 0 ? q.wl : q.wr);
      if (pen <= 0) continue;
      const nx = -q.tz * lado, nz = q.tx * lado;                   // normal hacia dentro
      this.x += nx * pen; this.z += nz * pen;
      let vx = S * this.u + C * this.v, vz = C * this.u - S * this.v; const vn = vx * nx + vz * nz;
      if (vn < 0) {
        let tx = vx - vn * nx, tz = vz - vn * nz; const vt = Math.hypot(tx, tz) || 1;
        const scrub = Math.max(0, 1 - Math.min(.62, Math.max(0, -vn - .8) * .032 + Math.max(0, -vn - 3.5) * .06) - dt * .45);  // rozar cuesta poco; estamparse, mucho: si no, rebotar saldría mejor que frenar
        tx *= scrub; tz *= scrub; vx = tx + nx * -vn * .10; vz = tz + nz * -vn * .10;
        this.u = vx * S + vz * C; this.v = vx * C - vz * S;
        this.r = lerp(this.r, 0, .5) + lado * -Math.sign(e) * Math.min(.8, -vn * .05);
        const he = angulo(Math.atan2(q.tx, q.tz) - this.h); if (Math.abs(he) < 1.2 && e > 0) this.h += he * .10; // el morro se recoloca hacia la calle
        this.golpe = Math.max(this.golpe, -vn); this.roce = 1; if (vn < -3) this.tocado = Math.max(this.tocado, Math.min(1.6, -vn * .2));
      }
    }
  }
}

// Piloto automático: sigue la trazada (d, v por metro) con anticipación. nivel 1 = al límite.
export class Piloto {
  constructor(pista, linea, nivel = 1) { this.pista = pista; this.ln = linea; this.nivel = nivel; }
  mando(c) {
    const P = this.pista, look = 5 + c.u * .24, i = P.w(Math.floor((c.p.s + look) / P.ds));
    const q = P.punto(c.p.s + look, this.ln.d[i]);
    const e = angulo(Math.atan2(q.x - c.x, q.z - c.z) - Math.atan2(Math.sin(c.h) * c.u + Math.cos(c.h) * c.v, Math.cos(c.h) * c.u - Math.sin(c.h) * c.v));
    const L = c.f.a + c.f.b, V = Math.max(c.u, 3), mu = c.f.mu * agarra(suelo(P, c.p.i)), lim = Math.min(.52, Math.atan(L * mu * (G + c.f.cl * V * V / c.f.m) / (V * V + 6)) + PICO * .9);
    const kap = 2 * Math.sin(e) / look, ayN = Math.abs(kap) * V * V / (mu * (G + c.f.cl * V * V / c.f.m));
    const des = Math.atan(L * kap) + Math.sign(kap) * PICO * .62 * Math.min(1.3, ayN) - .22 * (c.r - V * kap);
    const j = P.w(Math.floor((c.p.s + c.u * .06) / P.ds)), vt = this.ln.v[j] * this.nivel;
    const dv = vt - c.u;
    return { dir: clamp(des / lim, -1, 1), gas: clamp(dv * .6 + .35, 0, 1) * (dv > -.6 ? 1 : 0), freno: clamp(-dv * .35 - .12, 0, 1) };
  }
}

// Ayuda completa: guía la dirección, frena antes de las curvas y da gas al salir de ellas. En la recta el gas es de la persona.
export class Ayuda {
  constructor(pista, linea, margen = 2.7) { this.pista = pista; this.act = this.fr = this.sal = 0; this.ln = { v: linea.v, d: linea.d.map((d, i) => { const wl = pista.wl[i], wr = pista.wr[i], m = Math.min(margen, (wl + wr) * .42); return clamp(d, m - wr, wl - m); }) }; }
  mando(c, m) {
    if (m.atras || m.mano || c.u < 6) { this.fr = this.sal = 0; return m; }
    const P = this.pista, ln = this.ln, o = { ...m }, mu = c.f.mu * agarra(Math.max(suelo(P, c.p.i), suelo(P, P.w(Math.floor((c.p.s + 30) / P.ds))))), a2 = mu * G * .80, en = x => ln.v[P.w(Math.floor((c.p.s + x) / P.ds))]; let sobra = -99, lenta = 99;
    // freno: velocidad con la que aún se llega bien a cada punto de los próximos metros
    for (let x = 0; x < 190; x += 5) { const v = en(x) * .95; sobra = Math.max(sobra, c.u - Math.sqrt(v * v + 2 * a2 * x)); }
    this.fr += (clamp(sobra * .30, 0, 1) - this.fr) * .14; if (this.fr > .04) { o.freno = Math.max(m.freno, this.fr); } if (sobra > -.8) o.gas = m.gas * clamp(-sobra / .8, 0, 1);
    // gas: solo a la salida, cuando la curva ya se abre (viene de ir despacio y la trazada pide más velocidad)
    for (let x = -70; x <= 0; x += 7) lenta = Math.min(lenta, en(x)); const abre = lenta < 46 && en(12) > en(0) + .15 && en(0) > lenta + .4 && sobra < -.8 && m.freno < .1;
    this.sal += ((abre ? 1 : 0) - this.sal) * .05; if (this.sal > .05) o.gas = Math.max(o.gas, this.sal * clamp((-sobra - .8) / 2, 0, 1));
    // dirección: empuje hacia la trazada; crece si la persona gira, y cerca del muro si se va hacia él; cede si gira por decisión propia
    this.act += (Math.min(1, Math.abs(m.dir)) - this.act) * .006;
    const look = 7 + c.u * .34, q = P.punto(c.p.s + look, ln.d[P.w(Math.floor((c.p.s + look) / P.ds))]), h = Math.atan2(Math.sin(c.h) * c.u + Math.cos(c.h) * c.v, Math.cos(c.h) * c.u - Math.sin(c.h) * c.v), e = angulo(Math.atan2(q.x - c.x, q.z - c.z) - h);
    const L = c.f.a + c.f.b, V = Math.max(c.u, 3), lim = Math.min(.52, Math.atan(L * mu * (G + c.f.cl * V * V / c.f.m) / (V * V + 6)) + PICO * .9), kap = 2 * Math.sin(e) / look, ayN = Math.abs(kap) * V * V / (mu * (G + c.f.cl * V * V / c.f.m)), id = clamp((Math.atan(L * kap) + Math.sign(kap) * PICO * .6 * Math.min(1.3, ayN)) / lim, -1, 1);
    const lat = c.u * Math.sin(angulo(h - Math.atan2(c.p.tx, c.p.tz))), hueco = lat > 0 ? c.p.wl - c.p.d : c.p.wr + c.p.d, pe = clamp(1 - (hueco - 1.2) / Math.max(1.4, Math.abs(lat) * .8), 0, 1) * (Math.abs(lat) > .4 ? 1 : 0), ac = Math.min(1, this.act * 5);
    const contra = Math.abs(m.dir) > .1 && Math.sign(m.dir) !== Math.sign(id) ? .45 : 1, w = Math.max((.30 + .42 * ac) * contra, (.40 + .52 * ac) * pe); o.dir = clamp(m.dir + (id - m.dir) * w, -1, 1);
    return o;
  }
}
