// Hilo aparte que fabrica los bucles del motor sin que el menú dé tirones
import { bucle } from './audio.js?v=f923162a'; import { multitud } from './publico.js?v=f923162a';
onmessage = e => { const [id, tipo, rpm, gas] = e.data; if (tipo === 'gente') { const q = multitud(id.slice(6)); return postMessage([id, q], q.map(a => a.buffer)); } const x = bucle(tipo, rpm, gas); postMessage([id, x], [x.buffer]); };
