// Uniformes globales, ruido GLSL y material PBR base (farolas horneadas, SSS, viento…)
import * as THREE from './lib/three.js?v=f923162a';
export { THREE };
// Ningún material puede dar brillos infinitos ni valores imposibles: en el espejo del asfalto mojado un solo punto así se emborrona en una mancha que parpadea
THREE.ShaderChunk.opaque_fragment += '\ngl_FragColor=vec4(min(max(gl_FragColor.rgb,vec3(0.)),vec3(48.)),clamp(gl_FragColor.a,0.,1.));';
const v3 = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) });
export const U = {
  uT: { value: 0 }, uNoche: { value: 0 }, uMojado: { value: 0 }, uSolDir: v3(0, 1, 0), uSolCol: v3(1, 1, 1), uFarol: v3(1, .62, .3),
  uLuz: { value: null }, uLuzR: { value: new THREE.Vector4() }, uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uReflOn: { value: 0 }, uVelo: { value: 0 }, uCam: v3(0, 0, 0), uFaros: v3(0, -99, 0), uFarosD: v3(0, 0, 1),
};
// Materiales ligeros: en el móvil siempre y en el ordenador en todas las calidades menos Ultra. Mismo aspecto con una fracción de las cuentas por píxel:
// ruido leído de una textura en vez de calculado, sombra de 4 lecturas en vez de 9 a 17, y luz del cielo de 6 colores en vez de buscarla en el mapa de reflejos.
export const LIGERO = (() => { const q = new URLSearchParams(location.search); if (q.has('pesado')) return false; if (matchMedia('(pointer: coarse)').matches) return true; let c = q.get('cal'); try { c ||= JSON.parse(localStorage.getItem('pique-gt:madrid:4') || '{}').cal; } catch { } return c !== 'ultra'; })();
function ruido() { // R: valor al azar por téxel (para vn); G: nubes de 5 octavas a 8 téxeles por unidad (para fbm). Se repite sin costura
  const N = 512, d = new Uint8Array(N * N * 2), z = azar(71); const ta = [64, 128, 256, 512, 512], re = ta.map(n => Float32Array.from({ length: n * n }, z)); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0, a = .516; for (let o = 0; o < 4; o++) { const n = ta[o], c = N / n, u = x / c, w = y / c, i = u | 0, j = w | 0; let f = u - i, g = w - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const R = re[o], i1 = (i + 1) % n, j1 = (j + 1) % n; s += a * ((R[j * n + i] * (1 - f) + R[j * n + i1] * f) * (1 - g) + (R[j1 * n + i] * (1 - f) + R[j1 * n + i1] * f) * g); a *= .5; } const k = (y * N + x) * 2; d[k] = re[4][y * N + x] * 255; d[k + 1] = s * 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
if (LIGERO) {
  U.uRu = { value: ruido() }; U.uAutoS = { value: null }; U.uAutoM = { value: new THREE.Matrix4().makeScale(0, 0, 0) }; U.uAmb = { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }; const C = THREE.ShaderChunk, cam = (n, a, b) => { if (!C[n].includes(a)) return console.warn('sin trozo', n); C[n] = C[n].replace(a, b); };
  const p = C.shadowmap_pars_fragment, i = p.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), j = p.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', i); if (i > 0 && j > i) C.shadowmap_pars_fragment = '#ifdef USE_SHADOWMAP\nuniform sampler2D uAutoS;uniform mat4 uAutoM;\n#endif\n' + p.slice(0, i) + `#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT )
      vec2 q4=shadowCoord.xy*shadowMapSize-.5,f4=fract(q4),t4=1./shadowMapSize,u4=(floor(q4)+.5)*t4;
      shadow=mix(mix(texture2DCompare(shadowMap,u4,shadowCoord.z),texture2DCompare(shadowMap,u4+vec2(t4.x,0.),shadowCoord.z),f4.x),mix(texture2DCompare(shadowMap,u4+vec2(0.,t4.y),shadowCoord.z),texture2DCompare(shadowMap,u4+t4,shadowCoord.z),f4.x),f4.y);
      vec3 a5=(uAutoM*vec4(shadowCoord.xyz,1.)).xyz;if(a5.x>.01&&a5.x<.99&&a5.y>.01&&a5.y<.99&&a5.z>0.){a5.z=min(a5.z,.9995);vec2 q5=a5.xy*512.-.5,f5=fract(q5),u5=(floor(q5)+.5)/512.;const vec2 t5=vec2(1./512.,0.);
      shadow*=mix(mix(texture2DCompare(uAutoS,u5,a5.z),texture2DCompare(uAutoS,u5+t5,a5.z),f5.x),mix(texture2DCompare(uAutoS,u5+t5.yx,a5.z),texture2DCompare(uAutoS,u5+t5.xx,a5.z),f5.x),f5.y);}
    ` + p.slice(j);
  cam('lights_fragment_begin', '( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]', `( directLight.visible && receiveShadow
    #ifndef DORSO
      && dot( geometryNormal, directLight.direction ) > 0.
    #endif
    ) ? getShadow( directionalShadowMap[ i ]`); // a espaldas del sol no hace falta mirar la sombra; las hojas y las telas sí, que se ven al trasluz
  cam('lights_physical_pars_fragment', '	vec3 singleScattering = vec3( 0.0 );\n	vec3 multiScattering = vec3( 0.0 );\n	vec3 cosineWeightedIrradiance', `if(material.roughness>.6){reflectedLight.indirectDiffuse+=material.diffuseColor*irradiance*RECIPROCAL_PI*.97;reflectedLight.indirectSpecular+=radiance*material.specularColor*.75;return;} // piedra, revoco, asfalto, ropa: el reflejo del cielo es casi nada
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance`);
  cam('envmap_physical_pars_fragment', '#ifdef USE_ENVMAP', '#ifdef USE_ENVMAP\nuniform vec3 uAmb[6];\nvec3 amb6(vec3 n){vec3 q=n*n;return q.x*(n.x>0.?uAmb[0]:uAmb[1])+q.y*(n.y>0.?uAmb[2]:uAmb[3])+q.z*(n.z>0.?uAmb[4]:uAmb[5]);}');
  cam('envmap_physical_pars_fragment', 'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );', 'vec4 envMapColor = vec4( amb6( worldNormal ), 1. );');
  cam('envmap_physical_pars_fragment', 'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );', 'vec4 envMapColor = roughness > .6 ? vec4( amb6( reflectVec ), 1. ) : textureCubeUV( envMap, envMapRotation * reflectVec, roughness );');
} else if (!matchMedia('(pointer: coarse)').matches) { // Ultra en ordenador: la sombra del coche también va aparte (sombras.js), para poder recogerla debajo
  U.uAutoS = { value: null }; U.uAutoM = { value: new THREE.Matrix4().makeScale(0, 0, 0) }; const C = THREE.ShaderChunk, f = 'return mix( 1.0, shadow, shadowIntensity );', p = C.shadowmap_pars_fragment;
  if (p.includes(f)) C.shadowmap_pars_fragment = '#ifdef USE_SHADOWMAP\nuniform sampler2D uAutoS;uniform mat4 uAutoM;\n#endif\n' + p.replace(f, `vec3 a5=(uAutoM*vec4(shadowCoord.xyz,1.)).xyz;if(a5.x>.01&&a5.x<.99&&a5.y>.01&&a5.y<.99&&a5.z>0.){a5.z=min(a5.z-.002,.9995);float s5=0.;for(int y=-1;y<3;y++)for(int x=-1;x<3;x++)s5+=texture2DCompare(uAutoS,(floor(a5.xy*512.-.5)+.5+vec2(x,y))/512.,a5.z)*(x==-1?1.-fract(a5.x*512.-.5):x==2?fract(a5.x*512.-.5):1.)*(y==-1?1.-fract(a5.y*512.-.5):y==2?fract(a5.y*512.-.5):1.);shadow*=s5/9.;}
		` + f);
}
// En el móvil cada imagen va a la gráfica en cuanto está hecha y se suelta la copia de la página: juntas eran unos 400 MB y a los teléfonos justos de memoria los cerraba al cargar
export const TAC = matchMedia('(pointer: coarse)').matches, SUBE = { r: null };
export const vacia = c => { if (!TAC || !c) return; if (c.close) c.close(); else if (c instanceof HTMLCanvasElement) c.width = c.height = 0; };
export const sube = t => { if (TAC && SUBE.r) { SUBE.r.initTexture(t); vacia(t.image); } return t; };
export const RUIDO = /* glsl */`

float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
${LIGERO ? `uniform sampler2D uRu;
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(uRu,(mod(i,512.)+f+.5)/512.).r;}
float fbm(vec2 p){return texture2D(uRu,(p*8.+.5)/512.).g;}` : `float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}`}
`;
const uniforms = 'uniform vec4 uBan;uniform float uBanH;uniform float uVelo,uT,uNoche,uMojado,uReflOn;uniform vec3 uSolDir,uSolCol,uFarol,uCam,uFaros,uFarosD;uniform sampler2D uLuz,uRefl;uniform vec4 uLuzR;uniform mat4 uReflM;varying vec3 vW;\n';
// o: opciones del material; x: {vert, frag (tras map), rug (tras roughness), normal, luz (tras luces), key, uniforms, pars}
export function pbr(o, x = {}) { // las texturas de revoco se proyectan en metros de mundo (muv): los modelos no llevan coordenadas y pesan la mitad
  if (o.map && o.map.userData.mundo) x = { ...x, muv: 1, key: (x.key || 'b') + 'm' };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, ...o });
  return parche(m, x);
}
// iluminación ornamental: focos a pie de fachada. rgb = color, base = cota del suelo (−999: la de la calle), h = altura a la que se apaga
const SINFOCO = { uBan: { value: new THREE.Vector4() }, uBanH: { value: 1 } };
export function foco(m, rgb, base, h) { if (!m.isMeshStandardMaterial) return m; const c = m.clone(); c.onBeforeCompile = (s, r) => { m.onBeforeCompile(s, r); s.uniforms.uBan = { value: new THREE.Vector4(...rgb, base) }; s.uniforms.uBanH = { value: h }; }; c.customProgramCacheKey = m.customProgramCacheKey; c.name = m.name; c.__base = m; c.__fo = [...rgb, base, h]; Object.defineProperty(c, 'emissiveIntensity', { get: () => m.emissiveIntensity, set() { } }); return c; /* las ventanas se encienden con el material original: copiado, se quedaba apagado para siempre */ }
// El mismo material para todos los monumentos: cada vértice dice qué foco le toca y los focos van en una tabla. Con uno por monumento salían 190 lotes y otros tantos cambios de material.
export const NFO = 48, FOT = { uFoT: { value: Array.from({ length: NFO }, () => new THREE.Vector4()) }, uFoH: { value: new Array(NFO).fill(1) } }; const FOI = new Map(), FOM = new Map();
export function numeroFoco(fo) { if (!fo) return 0; const k = fo.join(); let i = FOI.get(k); if (i === undefined) { i = FOI.size + 1; if (i >= NFO) return -1; FOI.set(k, i); FOT.uFoT.value[i].set(fo[0], fo[1], fo[2], fo[3]); FOT.uFoH.value[i] = fo[4]; } return i; }
export function olvidaFocos() { FOI.clear(); FOM.clear(); }
export function conTabla(m, k) {
  const id = m.uuid + k; if (FOM.has(id)) return FOM.get(id); const c = m.clone(), D = 'varying vec4 uBan;varying float uBanH;'; c.onBeforeCompile = (s, r) => { m.onBeforeCompile(s, r); delete s.uniforms.uBan; delete s.uniforms.uBanH; Object.assign(s.uniforms, FOT); const Q = 'uniform vec4 uBan;uniform float uBanH;'; s.vertexShader = s.vertexShader.replace(Q, `attribute float aFo;uniform vec4 uFoT[${NFO}];uniform float uFoH[${NFO}];` + D).replace('#include <begin_vertex>', '#include <begin_vertex>\n{int iF=int(aFo+.5);uBan=uFoT[iF];uBanH=uFoH[iF];}'); s.fragmentShader = s.fragmentShader.replace(Q, D); };
  c.customProgramCacheKey = () => m.customProgramCacheKey() + 'F'; c.name = m.name; Object.defineProperty(c, 'emissiveIntensity', { get: () => m.emissiveIntensity, set() { } }); FOM.set(id, c); return c;
}
// Neones, semáforos y esferas de reloj: un solo material; el color de cada uno sigue mandando desde el original
export function conNeon(m) { const id = 'neon' + m.__tn.value.length, n = m.__tn.value.length, c = new THREE.MeshBasicMaterial({ vertexColors: true }); c.onBeforeCompile = s => { s.uniforms.uNe = m.__tn; s.vertexShader = `attribute float aFo;uniform vec3 uNe[${n}];\n` + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.xyz*=uNe[int(aFo+.5)];'); }; c.customProgramCacheKey = () => id; return c; }
export function parche(m, x = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, SINFOCO, x.uniforms || {});
    s.vertexShader = uniforms + (x.varying || '') + RUIDO + (x.parsV || '') + '\n' + s.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (x.vert || '')).replace('#include <color_vertex>', x.color ? '#ifdef USE_COLOR_ALPHA\nvColor=vec4(1.);\n#else\nvColor=vec3(1.);\n#endif\nvColor*=color;\n#ifdef USE_INSTANCING_COLOR\n' + x.color + '\n#endif' : '#include <color_vertex>')
      .replace('#include <project_vertex>', `vec4 wp_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp_=instanceMatrix*wp_;\n#endif\nvW=(modelMatrix*wp_).xyz;\n#include <project_vertex>`);
    s.fragmentShader = uniforms + (x.varying || '') + RUIDO + (x.pars || '') + '\n' + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + (x.muv ? 'vec3 gW=abs(inverseTransformDirection(cross(dFdx(vViewPosition),dFdy(vViewPosition)),viewMatrix)); // con la posición respecto a la cámara: en coordenadas de kilómetros el redondeo mezclaría dos planos píxel a píxel\nvec2 uvW=(gW.y>gW.x&&gW.y>gW.z?vW.xz:gW.x>gW.z?vW.zy:vW.xy)*.25;\n#define vMapUv uvW\n#define vNormalMapUv uvW\n' : ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (x.frag || ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (x.rug || ''))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (x.normal || ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (x.emis || ''))
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + (x.fis || ''))
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + (x.env || ''))
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{ // farolas y rótulos: mapa de luz cenital horneado al cargar, atenuado con la altura
  vec4 lm=texture2D(uLuz,(vW.xz-uLuzR.xy)*uLuzR.zw); float hh=max(vW.y-lm.g-1.2,0.);
  vec3 Nw=inverseTransformDirection(normal,viewMatrix);
  reflectedLight.indirectDiffuse+=diffuseColor.rgb*(1.-uNoche)*(1.-.55*abs(Nw.y))*(uSolCol*vec3(1.,.90,.76)*.052+vec3(.07,.085,.11)); // luz rebotada en calzada y aceras
  reflectedLight.indirectDiffuse+=diffuseColor.rgb*uNoche*vec3(.115,.088,.072)*(1.-.45*Nw.y); // resplandor de la ciudad: nada queda negro del todo
  if(uNoche>.5&&uBan.r>0.){float ca=uBan.w<-900.?.62+.38*smoothstep(.12,.3,lm.r):1.,hb=max(vW.y-(uBan.w<-900.?lm.g:uBan.w),0.);vec3 Ng=inverseTransformDirection(normalize(mix(normalize(vNormal)*faceDirection,normal,.35)),viewMatrix);float vt=length(Ng.xz);
   float ab=exp(-hb/uBanH),hz=1.+.30*(cos(vW.x*1.31)+cos(vW.z*1.31))*exp(-hb/(uBanH*.55))*vt;                                                 // haces de cada foco, que se funden al subir
   reflectedLight.directDiffuse+=uBan.rgb*ca*max(.80*vt-.42*Ng.y+.06,0.)*(.16+.98*ab)*hz*diffuseColor.rgb;}
  if(uNoche>.5){ // faros del coche: dos haces con foco central y luz ancha, corte de cruce (por encima casi nada) y alcance de unos 70 m. Alumbran calzada, muros, público y fachadas
   vec2 r=vW.xz-uFaros.xz;float al=dot(r,uFarosD.xz);if(al>.3&&al<130.){float la=dot(r,vec2(-uFarosD.z,uFarosD.x)),pt=(vW.y-uFaros.y-.62)/al-uFarosD.y;vec2 tn=vec2(la-.68,la+.68)/al;
   vec2 hz2=exp(-tn*tn*4.5)*1.05+exp(-tn*tn*70.)*1.35;float cor=mix(.045,1.,1.-smoothstep(-.004,.030,pt)),cer=smoothstep(-.42,-.11,pt),at=1./(1.+al*al*.0011);
   float nl=.30+.70*max(-dot(Nw.xz,uFarosD.xz),0.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.93,.98,1.08)*5.2*(hz2.x+hz2.y)*cor*cer*at*nl*smoothstep(.3,2.5,al);}}
  reflectedLight.directDiffuse+=uFarol*lm.r*exp(-hh*.17)*(.78-.20*Nw.y)*diffuseColor.rgb*.9;
}
${x.luz || ''}`);
  };
  if (x.luz && x.luz.includes('directLight')) (m.defines ||= {}).DORSO = 1;
  m.customProgramCacheKey = () => (x.key || 'b'); return m;
}
export function azar(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
