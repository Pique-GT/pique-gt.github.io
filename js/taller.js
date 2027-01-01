// Hilo aparte que fabrica los bucles del motor sin que el menú dé tirones
import { bucle, arranque } from './audio.js?v=7aadc33f'; import { multitud } from './publico.js?v=7aadc33f';
onmessage = e => { const [id, tipo, rpm, gas] = e.data; if (tipo === 'gente') { const q = multitud(id.slice(6)); return postMessage([id, q], q.map(a => a.buffer)); } const x = tipo === 'arranque' ? arranque(rpm) : bucle(tipo, rpm, gas); postMessage([id, x], [x.buffer]); };
