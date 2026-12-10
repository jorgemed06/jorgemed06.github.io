// ==========================================================
//  INICIO: portada + transición con scroll + puertas
// ==========================================================
import * as THREE from 'three';
import { crearPersonaje } from './personaje.js';
import { crearPuerta, ANCHO, ALTO } from './puertas.js';
import { crearEscritorio } from './escritorio.js';

const SECCIONES = [
  { id: 'sobre-mi', nombre: 'Sobre mí' },
  { id: 'proyectos', nombre: 'Proyectos' },
  { id: 'conocimientos', nombre: 'Conocimientos' },
  { id: 'contacto', nombre: 'Contacto' },
];

const escenario = document.querySelector('.escenario');
const fija = document.querySelector('.escena-fija');
const lienzo = document.querySelector('#escena');
const orbe = document.querySelector('.luz');
const capaPortada = document.querySelector('.capa-portada');
const textosIluminados = [...document.querySelectorAll('.iluminado')];
const pista = document.querySelector('.pista-puertas');
const destello = document.querySelector('.destello');
const capaPuertas = document.querySelector('.puertas-ui');
const reducirMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esTactil = matchMedia('(pointer: coarse)').matches;

const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suavizar = (t) => t * t * (3 - 2 * t);
const entradaSalida = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const rebote = (t) => { const c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

// ---------- Renderizador, escena y cámara ----------
const renderizador = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
// Resolución adaptable: empieza en 1.5 como máximo y baja sola si la compu no da abasto
const RESOLUCION_MAX = Math.min(window.devicePixelRatio, 1.5);
let resolucion = RESOLUCION_MAX;
renderizador.setPixelRatio(resolucion);
renderizador.outputColorSpace = THREE.SRGBColorSpace;
renderizador.toneMapping = THREE.ACESFilmicToneMapping;
renderizador.toneMappingExposure = 1.05;
renderizador.shadowMap.enabled = !esTactil;
renderizador.shadowMap.type = THREE.PCFShadowMap;
renderizador.shadowMap.autoUpdate = false; // las sombras se recalculan solo cuando hace falta

const escena = new THREE.Scene();
const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
escena.fog = new THREE.Fog('#0a2257', 45, 220); // las puertas lejanas se funden con el fondo

// ---------- Personaje ----------
const personaje = crearPersonaje();
personaje.grupo.rotation.order = 'YXZ';
escena.add(personaje.grupo);

// ---------- Luces ----------
const hemisferio = new THREE.HemisphereLight('#F3E3D4', '#0B2E74', 0.55);
escena.add(hemisferio);
const luzCursor = new THREE.PointLight('#ffe6cf', 34, 0, 2);
luzCursor.castShadow = !esTactil;
luzCursor.shadow.mapSize.set(1024, 1024);
luzCursor.shadow.bias = -0.002;
escena.add(luzCursor);
const contraluzAzul = new THREE.DirectionalLight('#7f9ee8', 1.6);
contraluzAzul.position.set(-4, 3, -4);
escena.add(contraluzAzul);
const contraluzCafe = new THREE.DirectionalLight('#e0a882', 1.1);
contraluzCafe.position.set(4, 2, -3);
escena.add(contraluzCafe);
const relleno = new THREE.DirectionalLight('#F3E3D4', 0.35);
relleno.position.set(0, 1, 6);
escena.add(relleno);

// ---------- Puertas (3D) y sus botones (HTML, accesibles con teclado) ----------
const puertas = SECCIONES.map((s, i) => {
  const p = crearPuerta();
  p.id = s.id;
  escena.add(p.grupo);
  const boton = document.createElement('button');
  boton.className = 'puerta-boton';
  boton.type = 'button';
  boton.innerHTML = `<span class="puerta-etiqueta"><small>0${i + 1}</small>${s.nombre}</span>`;
  boton.setAttribute('aria-label', `Entrar a ${s.nombre}`);
  const activar = (v) => () => { p.hover = v && estado === 'libre'; orbe.classList.toggle('grande', puertas.some((q) => q.hover)); };
  boton.addEventListener('pointerenter', activar(true));
  boton.addEventListener('pointerleave', activar(false));
  boton.addEventListener('focus', activar(true));
  boton.addEventListener('blur', activar(false));
  boton.addEventListener('click', () => irA(s.id));
  capaPuertas.appendChild(boton);
  p.boton = boton;
  return p;
});

// ---------- Escritorio con computadora antigua ----------
const escritorio = crearEscritorio();
escena.add(escritorio.grupo);
const PISO = -3.47;

// Sombras suaves en el piso (personaje y escritorio)
const texSombra = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,4,16,0.55)'); gr.addColorStop(1, 'rgba(0,4,16,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
function crearSombra(w, d) {
  const malla = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, depthWrite: false, fog: false }));
  malla.rotation.x = -Math.PI / 2;
  escena.add(malla);
  return malla;
}
const sombraPersonaje = crearSombra(3.2, 2.0);
const sombraEscritorio = crearSombra(6.5, 3.4);

// Burbuja de pensamiento (? y !) sobre la cabeza
function texturaBurbuja(signo) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#F3E3D4'; g.beginPath(); g.arc(64, 58, 50, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(44, 96); g.lineTo(34, 124); g.lineTo(66, 104); g.fill();
  g.fillStyle = '#0B2E74'; g.font = '700 72px Syne, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(signo, 64, 62);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const burbuja = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false }));
burbuja.visible = false;
escena.add(burbuja);
let texPregunta = null, texIdea = null;

// ---------- Partículas de la estela al volar ----------
const N_PART = 160;
const posPart = new Float32Array(N_PART * 3);
const colPart = new Float32Array(N_PART * 4); // RGBA (alfa = vida)
const vidaPart = new Float32Array(N_PART);
const velPart = Array.from({ length: N_PART }, () => new THREE.Vector3());
const geoPart = new THREE.BufferGeometry();
geoPart.setAttribute('position', new THREE.BufferAttribute(posPart, 3));
geoPart.setAttribute('color', new THREE.BufferAttribute(colPart, 4));
const puntoTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.4, 'rgba(255,240,220,0.6)'); gr.addColorStop(1, 'rgba(255,240,220,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const particulas = new THREE.Points(geoPart, new THREE.PointsMaterial({
  size: 0.45, map: puntoTex, vertexColors: true, transparent: true, premultipliedAlpha: true,
  depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
}));
particulas.frustumCulled = false;
escena.add(particulas);
let siguientePart = 0;
const colorPart = new THREE.Color('#F3E3D4');
function emitir(pos, n) {
  for (let k = 0; k < n; k++) {
    const i = siguientePart; siguientePart = (siguientePart + 1) % N_PART;
    posPart.set([pos.x + (Math.random() - 0.5) * 0.6, pos.y + (Math.random() - 0.5) * 0.6, pos.z + (Math.random() - 0.5) * 0.6], i * 3);
    velPart[i].set((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8 - 0.4, (Math.random() - 0.5) * 0.8);
    vidaPart[i] = 1;
  }
  particulasVivas = N_PART;
}
let particulasVivas = 0;
function actualizarParticulas(dt) {
  if (particulasVivas <= 0) return;
  particulasVivas = 0;
  for (let i = 0; i < N_PART; i++) {
    if (vidaPart[i] <= 0) { colPart.set([0, 0, 0, 0], i * 4); continue; }
    vidaPart[i] = Math.max(0, vidaPart[i] - dt * 1.3);
    particulasVivas++;
    posPart[i * 3] += velPart[i].x * dt; posPart[i * 3 + 1] += velPart[i].y * dt; posPart[i * 3 + 2] += velPart[i].z * dt;
    const v = vidaPart[i] * vidaPart[i];
    colPart.set([colorPart.r, colorPart.g, colorPart.b, v], i * 4);
  }
  geoPart.attributes.position.needsUpdate = true;
  geoPart.attributes.color.needsUpdate = true;
}

// ---------- Distribución y encuadres según la pantalla ----------
let ancho = 1, alto = 1, vertical = false, rectPortada = { left: 0, top: 0, width: 1, height: 1 };
const camPortada = { pos: new THREE.Vector3(), mira: new THREE.Vector3() };
const camPuertas = { pos: new THREE.Vector3(), mira: new THREE.Vector3() };

function encuadrar(min, max, destino) {
  const cx = (min.x + max.x) / 2, cy = (min.y + max.y) / 2;
  const t = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
  const dist = Math.max((max.y - min.y) / 2, (max.x - min.x) / 2 / camara.aspect) / t;
  destino.pos.set(cx, cy + 0.6, dist);
  destino.mira.set(cx, cy, 0);
}

const camTemporal = new THREE.PerspectiveCamera();
// Punto 3D a una profundidad z que se ve en la posición (x, y) de la pantalla (-1 a 1)
function puntoEnPantalla(x, y, z, cam) {
  const p = new THREE.Vector3(x, y, 0.5).unproject(cam);
  const dir = p.sub(cam.position).normalize();
  const t = (z - cam.position.z) / dir.z;
  return cam.position.clone().addScaledVector(dir, t);
}

function distribuir() {
  maxScrollCache = Math.max(1, escenario.offsetHeight - innerHeight);
  ancho = fija.clientWidth;
  alto = fija.clientHeight;
  renderizador.setSize(ancho, alto, false);
  camara.aspect = ancho / alto;
  camara.updateProjectionMatrix();
  vertical = camara.aspect < 0.9;
  rectPortada = fija.getBoundingClientRect();

  // Encuadre de la vista de puertas (el personaje queda en primer plano)
  if (vertical) {
    camPortada.pos.set(0, 0.85, 15); camPortada.mira.set(0, 0.85, 0);
    encuadrar(new THREE.Vector2(-4.6, -4.6), new THREE.Vector2(4.6, 12.5), camPuertas);
  } else {
    camPortada.pos.set(0, 0.75, 8.2); camPortada.mira.set(0, 0.85, 0);
    encuadrar(new THREE.Vector2(-3.6, -4.6), new THREE.Vector2(19, 7.5), camPuertas);
  }
  camTemporal.copy(camara);
  camTemporal.position.copy(camPuertas.pos);
  camTemporal.lookAt(camPuertas.mira);
  camTemporal.updateMatrixWorld();

  // Puertas al fondo: se calcula la profundidad para que midan lo que queremos en pantalla
  const tan = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
  const altoPantalla = vertical ? 0.28 : 0.44;            // alto de cada puerta (en unidades de pantalla, 2 = todo)
  const zPuertas = camPuertas.pos.z - (ALTO + 0.4) / (altoPantalla * tan);
  const lugares = vertical
    ? [[-0.42, 0.5], [0.42, 0.5], [-0.42, 0.08], [0.42, 0.08]]
    : [[-0.08, 0.02], [0.19, 0.02], [0.46, 0.02], [0.73, 0.02]];
  puertas.forEach((p, i) => p.base.copy(puntoEnPantalla(lugares[i][0], lugares[i][1], zPuertas, camTemporal)));

  // Escritorio en el piso, a la derecha del personaje
  const pe = vertical ? puntoEnPantalla(0.62, -0.7, -9, camTemporal) : puntoEnPantalla(0.08, -0.75, -2.5, camTemporal);
  escritorio.grupo.position.set(pe.x, PISO, pe.z);
  escritorio.grupo.rotation.y = vertical ? -0.5 : -0.28;
  sombraEscritorio.position.set(pe.x, PISO + 0.01, pe.z);
  sombraEscritorio.rotation.z = escritorio.grupo.rotation.y;

  if (estado === 'libre') personaje.grupo.position.set(0, 0, 0);
}
new ResizeObserver(distribuir).observe(fija);

// ---------- Scroll ----------
let maxScrollCache = 1;
const maxScroll = () => maxScrollCache;
const progresoScroll = () => { const m = maxScroll(); return m > 0 ? limitar(scrollY / m) : 0; };
let progreso = progresoScroll();

// ---------- Posición de la luz (mouse) ----------
const plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2.6);
const rayo = new THREE.Raycaster();
const puntero = new THREE.Vector2(0.35, 0.25);
const objetivo = new THREE.Vector3(1.5, 2, 2.6);
const luz = new THREE.Vector3(3, 3.5, 2.6);
let ultimoMovimiento = -Infinity, punteroDentro = false;
function moverPuntero(e) {
  const r = rectPortada;
  puntero.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ultimoMovimiento = performance.now();
  punteroDentro = true;
}
fija.addEventListener('pointermove', moverPuntero);
fija.addEventListener('pointerdown', moverPuntero);
fija.addEventListener('pointerleave', () => { punteroDentro = false; });

// ---------- Estados del personaje ----------
// libre -> vuelta (se pierde) -> perdido (mira a los lados) -> volando -> abriendo -> entrando -> seccion
let estado = 'libre', pendiente = null;
const viaje = { puerta: null, t: 0, ruta: null, desde: new THREE.Vector3(), control: new THREE.Vector3(), hasta: new THREE.Vector3(), duracion: 1.6 };
const pose = { yaw: 0, pitch: 0, brazoDer: 0, brazoIzq: 0, codoDer: 0, codoIzq: 0, piernaDer: 0, piernaIzq: 0, cabeza: 0, escala: 1 };
const meta = { ...pose };

function irA(id) {
  if (estado !== 'libre') return;
  const puerta = puertas.find((p) => p.id === id);
  if (!puerta) return;
  if (reducirMovimiento) { abrirSeccion(id); return; }
  if (progreso < 0.97) { // primero bajamos hasta las puertas
    pendiente = id;
    window.scrollTo({ top: maxScroll(), behavior: 'smooth' });
    return;
  }
  volar(puerta);
}

function volar(puerta) {
  estado = 'vuelta';
  texPregunta ??= texturaBurbuja('?');
  texIdea ??= texturaBurbuja('!');
  burbuja.material.map = texPregunta; burbuja.material.needsUpdate = true;
  document.body.classList.add('bloqueado');
  puertas.forEach((p) => { p.hover = p === puerta; });
  orbe.classList.remove('grande');
  viaje.puerta = puerta;
  viaje.t = 0;
  // Ruta de "perdido": despega, da un rizo en el aire y se queda flotando
  const w = vertical ? 0.42 : 1;
  const P = (x, y, z) => new THREE.Vector3(x * w, y, z);
  viaje.ruta = new THREE.CatmullRomCurve3([
    personaje.grupo.position.clone(),
    P(0.8, 2.0, 1.4), P(3.6, 3.9, 2.8), P(6.4, 2.2, 3.6),
    P(5.0, -0.1, 4.2), P(2.4, 1.0, 4.0), P(3.0, 2.6, 3.4),
  ], false, 'centripetal');
  viaje.duracion = 2.6;
}

function irHaciaLaPuerta() {
  const puerta = viaje.puerta;
  estado = 'volando';
  viaje.t = 0;
  viaje.desde.copy(personaje.grupo.position);
  viaje.hasta.set(puerta.base.x, puerta.base.y + 3.47, puerta.base.z + 1.15);
  viaje.control.lerpVectors(viaje.desde, viaje.hasta, 0.5).add(new THREE.Vector3(0, vertical ? 2 : 6, 2));
  viaje.duracion = 1.6 + Math.min(40, viaje.desde.distanceTo(viaje.hasta)) * 0.025;
}

const bezier = (a, c, b, t, out) => out.set(0, 0, 0)
  .addScaledVector(a, (1 - t) * (1 - t)).addScaledVector(c, 2 * (1 - t) * t).addScaledVector(b, t * t);
const bezierDerivada = (a, c, b, t, out) => out.set(0, 0, 0)
  .addScaledVector(c.clone().sub(a), 2 * (1 - t)).addScaledVector(b.clone().sub(c), 2 * t);

function actualizarViaje(dt, t) {
  const g = personaje.grupo;
  const puerta = viaje.puerta;
  viaje.t += dt;

  // Pose de superhéroe orientada según la dirección del vuelo
  const poseVuelo = (vel, fuerza) => {
    if (Math.hypot(vel.x, vel.z) > 0.5) meta.yaw = Math.atan2(vel.x, vel.z);
    meta.pitch = Math.min(1.25, Math.acos(limitar(vel.y / (vel.length() || 1), -1, 1))) * fuerza * 0.9;
    meta.brazoDer = -2.75 * fuerza; meta.codoDer = 0.15;
    meta.brazoIzq = 0.6 * fuerza; meta.codoIzq = -0.5 * fuerza;
    meta.piernaDer = 0.3 * fuerza; meta.piernaIzq = -0.45 * fuerza;
    meta.cabeza = -0.55 * fuerza;
    g.position.y += Math.sin(t * 9) * 0.06 * fuerza;
    emitir(personaje.cuerpo.localToWorld(new THREE.Vector3(0, -2.8, -0.2)), 3);
  };

  if (estado === 'vuelta') {
    // Despega y da un rizo, como si no supiera a dónde ir
    const u = limitar(viaje.t / viaje.duracion);
    const k = entradaSalida(u);
    g.position.copy(viaje.ruta.getPointAt(k));
    const vel = viaje.ruta.getTangentAt(Math.min(k, 0.999));
    poseVuelo(vel, Math.min(1, Math.sin(Math.PI * u) * 1.6));
    if (u >= 1) { estado = 'perdido'; viaje.t = 0; viaje.desde.copy(g.position); }
  } else if (estado === 'perdido') {
    // Flota mirando a los lados, se rasca la cabeza... y de pronto ¡la encuentra!
    const u = viaje.t;
    g.position.copy(viaje.desde);
    g.position.y += Math.sin(t * 2.6) * 0.15;
    const encontro = u > 1.45;
    Object.assign(meta, {
      yaw: encontro ? Math.atan2(viaje.puerta.base.x - g.position.x, viaje.puerta.base.z - g.position.z) : Math.sin(u * 3.2) * 0.85,
      pitch: 0, brazoIzq: 0.15, codoIzq: 0, piernaDer: 0.15, piernaIzq: -0.1,
      brazoDer: encontro ? -2.9 : -2.5, codoDer: encontro ? 0 : 2.1, cabeza: encontro ? -0.2 : 0.1,
    });
    burbuja.visible = true;
    if (encontro && burbuja.material.map !== texIdea) { burbuja.material.map = texIdea; burbuja.material.needsUpdate = true; }
    const pop = rebote(limitar(u / 0.35)) * (encontro ? 1 + Math.max(0, 0.3 - (u - 1.45)) : 1);
    const cabezaMundo = personaje.cabeza.getWorldPosition(new THREE.Vector3());
    burbuja.position.copy(cabezaMundo).add(new THREE.Vector3(1.0, 1.2, 0.5));
    burbuja.scale.setScalar(1.3 * pop);
    if (u > 1.9) { burbuja.visible = false; irHaciaLaPuerta(); }
  } else if (estado === 'volando') {
    const u = limitar(viaje.t / viaje.duracion);
    const k = entradaSalida(u);
    bezier(viaje.desde, viaje.control, viaje.hasta, k, g.position);
    poseVuelo(bezierDerivada(viaje.desde, viaje.control, viaje.hasta, k, new THREE.Vector3()), Math.sin(Math.PI * u));
    if (u >= 1) { estado = 'abriendo'; viaje.t = 0; }
  } else if (estado === 'abriendo') {
    // Se da la vuelta hacia la puerta y la puerta se abre
    Object.assign(meta, { yaw: Math.PI, pitch: 0, brazoDer: 0, brazoIzq: 0, codoDer: 0, codoIzq: 0, piernaDer: 0, piernaIzq: 0, cabeza: -0.1 });
    if (viaje.t > 0.35) puerta.apertura = limitar((viaje.t - 0.35) / 0.9);
    if (viaje.t > 1.35) { estado = 'entrando'; viaje.t = 0; }
  } else if (estado === 'entrando') {
    // Camina hacia la luz
    const u = limitar(viaje.t / 1.1);
    g.position.z = viaje.hasta.z - u * 1.9;
    g.position.y = viaje.hasta.y + Math.abs(Math.sin(u * Math.PI * 3)) * 0.08;
    meta.escala = 1 - u * 0.3;
    const paso = Math.sin(u * Math.PI * 4) * 0.45;
    meta.piernaDer = paso; meta.piernaIzq = -paso; meta.brazoDer = -paso * 0.7; meta.brazoIzq = paso * 0.7;
    destello.style.opacity = limitar((u - 0.35) / 0.55).toFixed(3);
    if (u >= 1) abrirSeccion(puerta.id);
  }
}

// ---------- Secciones (por ahora en blanco) ----------
function reiniciarPersonaje() {
  estado = 'libre';
  personaje.grupo.position.set(0, 0, 0);
  Object.assign(meta, { yaw: 0, pitch: 0, brazoDer: 0, brazoIzq: 0, codoDer: 0, codoIzq: 0, piernaDer: 0, piernaIzq: 0, cabeza: 0, escala: 1 });
  Object.assign(pose, meta);
  puertas.forEach((p) => { p.apertura = 0; p.hover = false; p.brillo = 0; });
  burbuja.visible = false;
}

function abrirSeccion(id) {
  const seccion = document.getElementById(id);
  if (!seccion) return;
  document.querySelectorAll('.seccion.abierta').forEach((s) => s.classList.remove('abierta'));
  seccion.classList.add('abierta');
  seccion.setAttribute('aria-hidden', 'false');
  document.body.classList.add('en-seccion');
  document.body.classList.remove('bloqueado');
  estado = 'seccion';
  if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
  setTimeout(() => {
    reiniciarPersonaje(); estado = 'seccion';
    destello.style.opacity = '0';
    seccion.querySelector('.volver')?.focus({ preventScroll: true });
  }, 60);
}

function cerrarSeccion() {
  document.querySelectorAll('.seccion.abierta').forEach((s) => {
    s.classList.remove('abierta');
    s.setAttribute('aria-hidden', 'true');
  });
  document.body.classList.remove('en-seccion');
  reiniciarPersonaje();
  window.scrollTo(0, maxScroll());
}

document.querySelectorAll('.volver').forEach((b) => b.addEventListener('click', () => {
  history.pushState(null, '', '#puertas');
  cerrarSeccion();
}));
addEventListener('popstate', () => {
  const id = location.hash.slice(1);
  if (SECCIONES.some((s) => s.id === id)) { reiniciarPersonaje(); abrirSeccion(id); }
  else if (document.body.classList.contains('en-seccion')) cerrarSeccion();
});
document.querySelectorAll('[data-ir]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  if (document.body.classList.contains('en-seccion')) cerrarSeccion();
  irA(a.dataset.ir);
}));
document.querySelector('.logo').addEventListener('click', (e) => {
  e.preventDefault();
  if (document.body.classList.contains('en-seccion')) { history.pushState(null, '', '#inicio'); cerrarSeccion(); }
  window.scrollTo({ top: 0, behavior: reducirMovimiento ? 'auto' : 'smooth' });
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('en-seccion')) document.querySelector('.seccion.abierta .volver')?.click();
});

// ---------- Animación ----------
const reloj = new THREE.Timer();
const tmp = new THREE.Vector3();
const centroCabeza = new THREE.Vector3();
const proyectada = new THREE.Vector3();
const esquina = new THREE.Vector3();
let giro = 0, inclinacion = 0, proximoParpadeo = 2.5, parpadeo = 0, atenuar = 1;
let cuadro = 0, textosVisibles = true, ultimaLuz = [0, 0];
const resplandor = document.querySelector('.resplandor');
const puntos = document.querySelector('.puntos');

function aPantalla(v) {
  proyectada.copy(v).project(camara);
  return [(proyectada.x * 0.5 + 0.5) * ancho, (-proyectada.y * 0.5 + 0.5) * alto];
}

function animar() {
  requestAnimationFrame(animar);
  reloj.update();
  const dt = Math.min(reloj.getDelta(), 0.05);
  const t = reloj.getElapsed();
  if (estado === 'seccion') return; // la sección tapa la escena: no dibujamos
  ajustarResolucion(reloj.getDelta() || dt);
  cuadro++;

  // Lecturas del DOM al inicio del cuadro (evita recalcular el diseño varias veces)
  const rectsTexto = textosVisibles ? textosIluminados.map((el) => el.getBoundingClientRect()) : null;

  // 1) Progreso del scroll (suavizado)
  progreso += (progresoScroll() - progreso) * (1 - Math.exp(-dt * 7));
  const e = entradaSalida(limitar((progreso - 0.06) / 0.86));
  if (pendiente && progreso > 0.97) { const id = pendiente; pendiente = null; volar(puertas.find((p) => p.id === id)); }

  // Cámara: de la portada a la vista de las puertas
  camara.position.lerpVectors(camPortada.pos, camPuertas.pos, e);
  tmp.lerpVectors(camPortada.mira, camPuertas.mira, e);
  camara.lookAt(tmp);

  // Textos de la portada se desvanecen hacia los lados
  const salida = limitar(progreso / 0.3);
  textosVisibles = salida < 1;
  ponerEstilo(capaPortada, 'opacity', (1 - suavizar(salida)).toFixed(3));
  ponerEstilo(capaPortada, '--salida', `${(salida * 140).toFixed(0)}px`);
  ponerEstilo(capaPortada, 'visibility', salida >= 1 ? 'hidden' : 'visible');
  ponerEstilo(pista, 'opacity', limitar((progreso - 0.88) / 0.1).toFixed(2));

  // Luces: más luz general en la vista de puertas
  hemisferio.intensity = 0.55 + e * 0.4;
  relleno.intensity = 0.35 + e * 0.9;
  atenuar += ((estado === 'libre' ? 1 : 0.2) - atenuar) * (1 - Math.exp(-dt * 4));
  luzCursor.intensity = (34 + e * 40) * atenuar;

  // 2) Luz del mouse (o paseando sola)
  const inactivo = !punteroDentro || performance.now() - ultimoMovimiento > 4000;
  if (inactivo) {
    const v = reducirMovimiento ? 0 : t;
    puntero.set(Math.sin(v * 0.45) * 0.62, 0.28 + Math.sin(v * 0.9) * 0.22);
  }
  rayo.setFromCamera(puntero, camara);
  rayo.ray.intersectPlane(plano, objetivo);
  luz.lerp(objetivo, 1 - Math.exp(-dt * (inactivo ? 2.5 : 9)));
  luzCursor.position.copy(luz);

  // 3) Personaje
  if (estado !== 'libre') actualizarViaje(dt, t);
  const k = 1 - Math.exp(-dt * 7);
  for (const clave in pose) pose[clave] += (meta[clave] - pose[clave]) * k;
  const g = personaje.grupo;
  g.rotation.y = pose.yaw;
  g.rotation.x = pose.pitch;
  g.scale.setScalar(pose.escala);
  const [bIzq, bDer] = personaje.brazos;
  bDer.hombro.rotation.x = pose.brazoDer; bDer.codo.rotation.x = -Math.abs(pose.codoDer);
  bIzq.hombro.rotation.x = pose.brazoIzq; bIzq.codo.rotation.x = -Math.abs(pose.codoIzq);
  const [pIzq, pDer] = personaje.piernas;
  pDer.cadera.rotation.x = pose.piernaDer; pIzq.cadera.rotation.x = pose.piernaIzq;

  // La cabeza mira la luz (cuando está libre)
  personaje.cabeza.getWorldPosition(centroCabeza);
  tmp.copy(luz).sub(centroCabeza);
  const libre = estado === 'libre';
  const giroDeseado = libre ? limitar(Math.atan2(tmp.x, tmp.z), -0.8, 0.8) : estado === 'perdido' && viaje.t < 1.45 ? Math.sin(viaje.t * 4.5) * 0.6 : 0;
  const inclDeseada = libre ? limitar(-Math.atan2(tmp.y, Math.hypot(tmp.x, tmp.z)), -0.42, 0.38) : pose.cabeza;
  const suave = 1 - Math.exp(-dt * 5);
  giro += (giroDeseado - giro) * suave;
  inclinacion += (inclDeseada - inclinacion) * suave;
  personaje.pivote.rotation.set(inclinacion, giro, -giro * 0.12);
  personaje.cuerpo.rotation.y = giro * 0.22;
  personaje.ojos.forEach((ojo) => {
    ojo.lookAt(luz);
    ojo.rotation.x = limitar(ojo.rotation.x, -0.22, 0.3);
    ojo.rotation.y = limitar(ojo.rotation.y, -0.4, 0.4);
    ojo.rotation.z = 0;
  });

  // Respiración, parpadeo y entrada inicial
  const respira = reducirMovimiento ? 0 : Math.sin(t * 1.6);
  personaje.cuerpo.scale.set(1 + respira * 0.004, 1 + respira * 0.006, 1);
  if (t > proximoParpadeo) { parpadeo = 1; proximoParpadeo = t + 2.5 + Math.random() * 3; }
  parpadeo = Math.max(0, parpadeo - dt * 7);
  personaje.parpados.forEach((p) => { p.rotation.x = p.userData.abierto + Math.sin(parpadeo * Math.PI) * 1.85; });
  const entrada = Math.min(1, t / 1.6);
  personaje.pivote.position.y = 1.0 + respira * 0.008;
  if (libre) g.position.y = Math.pow(1 - entrada, 3) * -2.2 + (reducirMovimiento ? 0 : Math.sin(t * 1.3) * 0.05 * e);

  // 4) Puertas: aparecen una tras otra al final del scroll
  puertas.forEach((p, i) => {
    const a = limitar((progreso - 0.5 - i * 0.06) / 0.26); // la última termina antes del final del scroll
    p.grupo.position.copy(p.base);
    p.grupo.position.y += (1 - rebote(a)) * -3 + (reducirMovimiento ? 0 : Math.sin(t * 1.1 + i) * 0.06);
    p.grupo.scale.setScalar(a > 0.001 ? 0.5 + 0.5 * Math.min(1, rebote(a)) : 0.0001);
    p.actualizar(dt);
    // Botón HTML encima de la puerta
    p.grupo.updateMatrixWorld();
    const [x1, y1] = aPantalla(p.grupo.localToWorld(esquina.set(-ANCHO / 2 - 0.35, -0.2, 0)));
    const [x2, y2] = aPantalla(p.grupo.localToWorld(esquina.set(ANCHO / 2 + 0.35, ALTO + 0.4, 0)));
    if (a > 0.001 || p.boton.style.opacity !== '0') {
      ponerEstilo(p.boton, 'transform', `translate3d(${x1.toFixed(0)}px, ${y2.toFixed(0)}px, 0)`);
      ponerEstilo(p.boton, 'width', `${Math.round(x2 - x1)}px`);   // solo cambia si de verdad cambió
      ponerEstilo(p.boton, 'height', `${Math.round(y1 - y2)}px`);
      ponerEstilo(p.boton, 'opacity', a.toFixed(2));
    }
    p.boton.classList.toggle('activa', p.brillo > 0.5);
    p.boton.disabled = a < 0.95 || estado !== 'libre';
    p.boton.tabIndex = a < 0.95 ? -1 : 0;
  });
  actualizarParticulas(dt);
  const ae = limitar((progreso - 0.45) / 0.3);
  sombraEscritorio.visible = ae > 0.001;
  escritorio.grupo.scale.setScalar(Math.max(0.001, rebote(ae)));
  sombraEscritorio.material.opacity = ae;
  if (ae > 0) escritorio.actualizar(dt, t);
  const alturaVuelo = Math.max(0, g.position.y);
  sombraPersonaje.position.set(g.position.x, PISO + 0.01, g.position.z);
  sombraPersonaje.material.opacity = e * limitar(1 - alturaVuelo / 4) * (estado === 'entrando' || estado === 'abriendo' ? 0 : 1);
  sombraPersonaje.visible = e > 0.05;

  // Sombras: cada cuadro en la portada (se notan), cada 3 cuadros en la vista de puertas
  if (renderizador.shadowMap.enabled && (e < 0.5 || estado !== 'libre' || cuadro % 3 === 0)) renderizador.shadowMap.needsUpdate = true;
  renderizador.render(escena, camara);

  // 5) Orbe, resplandor y puntos: se mueven con transform (no repintan toda la pantalla)
  const [px, py] = aPantalla(luz);
  const mover = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
  orbe.style.transform = `${mover} translate(-50%, -50%)`;
  resplandor.style.transform = `${mover} translate(-50%, -50%)`;
  puntos.style.transform = `${mover} translate(-50%, -50%)`;
  const ox = ((px - 320) % 28 + 28) % 28, oy = ((py - 320) % 28 + 28) % 28;
  puntos.style.backgroundPosition = `${(-ox).toFixed(1)}px ${(-oy).toFixed(1)}px`; // la cuadrícula queda quieta
  if (rectsTexto && (Math.abs(px - ultimaLuz[0]) > 0.5 || Math.abs(py - ultimaLuz[1]) > 0.5 || progreso < 0.999 && salida > 0)) {
    ultimaLuz = [px, py];
    textosIluminados.forEach((el, i) => {
      const r = rectsTexto[i];
      el.style.setProperty('--tx', `${(px - (r.left - rectPortada.left)).toFixed(0)}px`);
      el.style.setProperty('--ty', `${(py - (r.top - rectPortada.top)).toFixed(0)}px`);
    });
  }
}

// Cambia un estilo solo si el valor es distinto (evita trabajo inútil del navegador)
function ponerEstilo(el, prop, valor) {
  const cache = el._estilos ??= {};
  if (cache[prop] === valor) return;
  cache[prop] = valor;
  if (prop.startsWith('--')) el.style.setProperty(prop, valor); else el.style[prop] = valor;
}

// Si los cuadros tardan mucho, baja la resolución; si sobra potencia, la sube de nuevo
let sumaTiempos = 0, nCuadros = 0, cuadrosBuenos = 0;
function ajustarResolucion(dt) {
  if (document.hidden || dt > 0.5) return;
  sumaTiempos += dt; nCuadros++;
  if (sumaTiempos < 1) return;
  const promedio = sumaTiempos / nCuadros;
  sumaTiempos = 0; nCuadros = 0;
  if (promedio > 1 / 45 && resolucion > 0.75) {          // menos de ~45 fps
    resolucion = Math.max(0.75, resolucion - 0.25);
    cuadrosBuenos = 0;
  } else if (promedio < 1 / 58 && resolucion < RESOLUCION_MAX && ++cuadrosBuenos > 4) {
    resolucion = Math.min(RESOLUCION_MAX, resolucion + 0.25);
    cuadrosBuenos = 0;
  } else return;
  renderizador.setPixelRatio(resolucion);
  renderizador.setSize(ancho, alto, false);
}

// ---------- Inicio ----------
distribuir();
const inicial = location.hash.slice(1);
if (SECCIONES.some((s) => s.id === inicial)) {
  window.scrollTo(0, maxScroll());
  progreso = 1;
  abrirSeccion(inicial);
}
// Precalentar: con las puertas y el escritorio a tamaño real, compilar los shaders y
// dibujar una vez fuera de pantalla. Así no hay tirones la primera vez que aparecen.
async function precalentar() {
  const objetos = [...puertas.map((p) => p.grupo), escritorio.grupo];
  objetos.forEach((o) => o.scale.setScalar(1));
  puertas.forEach((p) => p.grupo.position.copy(p.base));
  burbuja.visible = true;
  burbuja.material.map = texturaBurbuja('!'); // textura temporal solo para compilar
  camTemporal.updateMatrixWorld();
  try { await renderizador.compileAsync(escena, camTemporal); } catch { renderizador.compile(escena, camTemporal); }
  const destino = new THREE.WebGLRenderTarget(64, 64);
  renderizador.setRenderTarget(destino);
  // dos pasadas: con la luz cerca del personaje y con la luz junto a las puertas
  [new THREE.Vector3(1.5, 2, 2.6), puertas[1].base.clone().add(new THREE.Vector3(0, 3, 2))].forEach((pos) => {
    luzCursor.position.copy(pos);
    [camTemporal, camara].forEach((cam) => {
      if (cam === camara) { camara.position.copy(camPuertas.pos); camara.lookAt(camPuertas.mira); }
      renderizador.shadowMap.needsUpdate = true;
      renderizador.render(escena, cam);
    });
  });
  // También con el personaje volando cerca de la cámara (otra variante de sombra)
  personaje.grupo.position.set(3, 3, 3.4);
  renderizador.shadowMap.needsUpdate = true;
  renderizador.render(escena, camara);
  personaje.grupo.position.set(0, 0, 0);
  renderizador.setRenderTarget(null);
  destino.dispose();
  burbuja.visible = false;
}
if (new URLSearchParams(location.search).has('debug')) window.__debug = { renderizador, escena };
precalentar().finally(() => {
  animar();
  fija.classList.add('lista');
});
