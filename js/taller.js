// Hilo aparte que fabrica los bucles del motor sin que el menú dé tirones
import { bucle } from './audio.js?v=5cad6d89'; import { multitud } from './publico.js?v=5cad6d89';
onmessage = e => { const [id, tipo, rpm, gas] = e.data; if (tipo === 'gente') { const q = multitud(id.slice(6)); return postMessage([id, q], q.map(a => a.buffer)); } const x = bucle(tipo, rpm, gas); postMessage([id, x], [x.buffer]); };
