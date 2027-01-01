// Fichas de los coches. Los nombres están parodiados a propósito (ver LEEME.md):
// cuando haya licencia, basta con cambiar `marca` y `modelo` aquí.
export const COCHES = {
  corbeta: {
    marca: 'Corbeta', modelo: 'C8 Roja y Gualda', corto: 'Corbeta C8', skin: 'Roja y Gualda', dorsal: '63', color: '#f6c80a', inspira: 'Chevrolet Corvette C8.R',
    motor: 'V8 atmosférico 5.5, cigüeñal plano', cv: 505, kg: 1250, caracter: 'Noble y estable. Tira desde abajo.',
    // física
    m: 1330, a: 1.52, b: 1.20, mu: 1.942, cl: 3.29, cd: 0.70, P: 432e3, equilibrio: 1.10,
    rpmMax: 7800, rpmRal: 1700, par: [[1500, .72], [3500, .92], [5200, 1], [6500, .99], [7400, .93], [7800, .84]],
    marchas: [92, 132, 172, 212, 252, 296], camAlt: 0,
    sonido: { cil: 8, tipo: 'v8' },
  },
  porron: {
    marca: 'Porrón', modelo: 'GT3 Pata Negra', corto: 'Porrón GT3', skin: 'Pata Negra', dorsal: '92', color: '#e8e8e6', inspira: 'Porsche 911 GT3 R',
    motor: 'Bóxer 6 atmosférico 4.2', cv: 565, kg: 1250, caracter: 'Tracciona como nadie. Si levantas, gira.',
    m: 1323, a: 1.46, b: 1.05, mu: 1.954, cl: 3.19, cd: 0.685, P: 435e3, equilibrio: 1.085,
    rpmMax: 9300, rpmRal: 1900, par: [[1500, .6], [4000, .84], [6000, .97], [7600, 1], [8700, .96], [9300, .87]],
    marchas: [94, 134, 174, 214, 255, 297], camAlt: 0,
    sonido: { cil: 6, tipo: 'boxer6' },
  },
  ferralla: {
    marca: 'Ferralla', modelo: '296 Chatarrissima', corto: 'Ferralla 296', skin: 'Chatarrissima', dorsal: '21', color: '#9aa0a6', inspira: 'Ferrari 296 GT3',
    motor: 'V6 biturbo 3.0 a 120°', cv: 600, kg: 1250, caracter: 'La más ágil en curva. Exige manos.',
    m: 1340, a: 1.44, b: 1.16, mu: 1.960, cl: 3.40, cd: 0.735, P: 442e3, equilibrio: 1.075,
    rpmMax: 8000, rpmRal: 1800, par: [[1500, .62], [3000, .95], [4500, 1], [6000, 1], [7200, .95], [8000, .84]],
    marchas: [90, 128, 168, 208, 250, 293], camAlt: 0,
    sonido: { cil: 6, tipo: 'v6t' },
  },
};
export const ORDEN = ['corbeta', 'porron', 'ferralla'];
