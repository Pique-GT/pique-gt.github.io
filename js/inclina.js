// Girar inclinando el móvil, como un volante. Se mide cuánto baja un lado de la pantalla respecto al otro con la gravedad: vale igual con el móvil recostado o de pie, y no hay que calibrar nada.
const RAD = Math.PI / 180, NADA = 2, TOPE = 27; // grados: hasta NADA no gira; a TOPE va el volante entero (con la dirección al 100 %)
let oye = false, dir = 0, t = -1e9, girado = () => false;
const evento = e => {
  if (e.beta == null || e.gamma == null) return; const b = e.beta * RAD, g = e.gamma * RAD, x = -Math.cos(b) * Math.sin(g), y = Math.sin(b); // hacia dónde queda «arriba», visto desde el móvil
  const f = (+(window.orientation ?? screen.orientation?.angle ?? 0) + (girado() ? 90 : 0)) * RAD, a = Math.asin(Math.max(-1, Math.min(1, x * Math.cos(f) - y * Math.sin(f)))) / RAD; // + es tumbado a la izquierda
  const ya = performance.now(); dir = ya - t > 400 ? a : dir + (a - dir) * .45; t = ya;
};
export const INCLINA = {
  hay: typeof DeviceOrientationEvent !== 'undefined',
  prepara(f) { girado = f; },
  // el iPhone pide permiso, y solo deja preguntarlo justo al tocar un botón. Devuelve si se puede usar
  async pide() { if (!this.hay) return false; let ok = true; try { const q = DeviceOrientationEvent.requestPermission; if (typeof q === 'function') ok = await q.call(DeviceOrientationEvent) === 'granted'; } catch { ok = false; } if (!oye) { oye = true; addEventListener('deviceorientation', evento); } return ok; }, // se escucha igualmente: lo que cuenta es si llegan datos
  vivo: () => performance.now() - t < 700,
  async prueba() { const ok = await this.pide(); for (let i = 0; i < 15 && !this.vivo(); i++) await new Promise(s => setTimeout(s, 100)); return this.vivo() ? 'si' : ok ? 'nada' : 'no'; },
  volante(sens = 1) { const m = Math.abs(dir); return m < NADA ? 0 : Math.sign(dir) * Math.min(1, Math.pow((m - NADA) / (TOPE / sens - NADA), 1.15)); }
};
