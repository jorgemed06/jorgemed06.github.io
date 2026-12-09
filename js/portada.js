// ==========================================================
//  PORTADA: escena 3D + luz que sigue al mouse
// ==========================================================
import * as THREE from 'three';
import { crearPersonaje } from './personaje.js';

const portada = document.querySelector('.portada');
const lienzo = document.querySelector('#escena');
const orbe = document.querySelector('.luz');
const textosIluminados = [...document.querySelectorAll('.iluminado')];
const reducirMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esTactil = matchMedia('(pointer: coarse)').matches;

// ---------- Renderizador, escena y cámara ----------
const renderizador = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
renderizador.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderizador.outputColorSpace = THREE.SRGBColorSpace;
renderizador.toneMapping = THREE.ACESFilmicToneMapping;
renderizador.toneMappingExposure = 1.05;
renderizador.shadowMap.enabled = !esTactil;
renderizador.shadowMap.type = THREE.PCFShadowMap;

const escena = new THREE.Scene();
const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 50);

// ---------- Personaje ----------
const personaje = crearPersonaje();
escena.add(personaje.grupo);

// ---------- Luces ----------
escena.add(new THREE.HemisphereLight('#F3E3D4', '#0B2E74', 0.55));

const luzCursor = new THREE.PointLight('#ffe6cf', 34, 0, 2);
luzCursor.castShadow = !esTactil;
luzCursor.shadow.mapSize.set(1024, 1024);
luzCursor.shadow.bias = -0.002;
luzCursor.shadow.radius = 6;
escena.add(luzCursor);

const contraluzAzul = new THREE.DirectionalLight('#7f9ee8', 1.6); // borde azul por detrás
contraluzAzul.position.set(-4, 3, -4);
escena.add(contraluzAzul);
const contraluzCafe = new THREE.DirectionalLight('#e0a882', 1.1); // borde cálido del otro lado
contraluzCafe.position.set(4, 2, -3);
escena.add(contraluzCafe);
const relleno = new THREE.DirectionalLight('#F3E3D4', 0.35);
relleno.position.set(0, 1, 6);
escena.add(relleno);

// ---------- Tamaño y encuadre ----------
let ancho = 1, alto = 1, rectsTexto = [];
function ajustar() {
  ancho = portada.clientWidth;
  alto = portada.clientHeight;
  renderizador.setSize(ancho, alto, false);
  camara.aspect = ancho / alto;
  // En pantallas angostas alejamos la cámara para que quepa el personaje
  const vertical = camara.aspect < 0.9;
  camara.position.set(0, vertical ? 0.4 : 0.75, vertical ? 15 : 8.2);
  camara.lookAt(0, vertical ? 0.4 : 0.85, 0);
  camara.updateProjectionMatrix();
  personaje.grupo.position.y = vertical ? -0.45 : 0;
  medirTextos();
}
function medirTextos() {
  const base = portada.getBoundingClientRect();
  rectsTexto = textosIluminados.map((el) => {
    const r = el.getBoundingClientRect();
    return { el, x: r.left - base.left, y: r.top - base.top };
  });
}
new ResizeObserver(ajustar).observe(portada);
document.fonts?.ready.then(medirTextos);

// ---------- Posición de la luz ----------
const plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2.6); // plano z = 2.6, delante del personaje
const rayo = new THREE.Raycaster();
const puntero = new THREE.Vector2(0.35, 0.25);
const objetivo = new THREE.Vector3(1.5, 2, 2.6);
const luz = new THREE.Vector3(3, 3.5, 2.6);
let ultimoMovimiento = -Infinity;
let punteroDentro = false;

function moverPuntero(e) {
  const r = portada.getBoundingClientRect();
  puntero.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ultimoMovimiento = performance.now();
  punteroDentro = true;
}
portada.addEventListener('pointermove', moverPuntero);
portada.addEventListener('pointerdown', moverPuntero);
portada.addEventListener('pointerleave', () => { punteroDentro = false; });

// ---------- Animación ----------
const reloj = new THREE.Timer();
const tmp = new THREE.Vector3();
const centroCabeza = new THREE.Vector3();
const proyectada = new THREE.Vector3();
let giro = 0, inclinacion = 0, proximoParpadeo = 2.5, parpadeo = 0, visible = true;

function animar() {
  requestAnimationFrame(animar);
  reloj.update();
  if (!visible) return;
  const dt = Math.min(reloj.getDelta(), 0.05);
  const t = reloj.getElapsed();

  // 1) ¿Dónde debe estar la luz? Donde está el mouse, o paseando sola si nadie la mueve
  const inactivo = !punteroDentro || performance.now() - ultimoMovimiento > 4000;
  if (inactivo) {
    const v = reducirMovimiento ? 0 : t;
    puntero.set(Math.sin(v * 0.45) * 0.62, 0.28 + Math.sin(v * 0.9) * 0.22);
  }
  rayo.setFromCamera(puntero, camara);
  rayo.ray.intersectPlane(plano, objetivo);
  luz.lerp(objetivo, 1 - Math.exp(-dt * (inactivo ? 2.5 : 9)));
  luzCursor.position.copy(luz);

  // 2) La cabeza gira para mirar la luz (suavizado)
  personaje.cabeza.getWorldPosition(centroCabeza);
  tmp.copy(luz).sub(centroCabeza);
  const giroDeseado = THREE.MathUtils.clamp(Math.atan2(tmp.x, tmp.z), -0.8, 0.8);
  const inclDeseada = THREE.MathUtils.clamp(-Math.atan2(tmp.y, Math.hypot(tmp.x, tmp.z)), -0.42, 0.38);
  const suave = 1 - Math.exp(-dt * 5);
  giro += (giroDeseado - giro) * suave;
  inclinacion += (inclDeseada - inclinacion) * suave;
  personaje.pivote.rotation.set(inclinacion, giro, -giro * 0.12);
  personaje.cuerpo.rotation.y = giro * 0.22;

  // Los ojos terminan de apuntar a la luz
  // (con un límite para que el iris no se esconda bajo el párpado)
  personaje.ojos.forEach((ojo) => {
    ojo.lookAt(luz);
    ojo.rotation.x = THREE.MathUtils.clamp(ojo.rotation.x, -0.22, 0.3);
    ojo.rotation.y = THREE.MathUtils.clamp(ojo.rotation.y, -0.4, 0.4);
    ojo.rotation.z = 0;
  });

  // 3) Respiración y parpadeo
  const respira = reducirMovimiento ? 0 : Math.sin(t * 1.6);
  personaje.cuerpo.scale.set(1 + respira * 0.004, 1 + respira * 0.006, 1);
  personaje.pivote.position.y = 1.0 + respira * 0.008;
  if (t > proximoParpadeo) { parpadeo = 1; proximoParpadeo = t + 2.5 + Math.random() * 3; }
  parpadeo = Math.max(0, parpadeo - dt * 7);
  const cierre = Math.sin(parpadeo * Math.PI);
  personaje.parpados.forEach((p) => { p.rotation.x = p.userData.abierto + cierre * 1.85; });

  // 4) Entrada: el personaje sube al cargar la página
  const entrada = Math.min(1, t / 1.6);
  const desfase = Math.pow(1 - entrada, 3) * -2.2;
  personaje.cuerpo.position.y = desfase;
  personaje.pivote.position.y += desfase;

  renderizador.render(escena, camara);

  // 5) Orbe de luz y resplandor en la página (misma posición que la luz 3D)
  proyectada.copy(luz).project(camara);
  const px = (proyectada.x * 0.5 + 0.5) * ancho;
  const py = (-proyectada.y * 0.5 + 0.5) * alto;
  orbe.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -50%)`;
  portada.style.setProperty('--lx', `${px}px`);
  portada.style.setProperty('--ly', `${py}px`);
  rectsTexto.forEach(({ el, x, y }) => {
    el.style.setProperty('--tx', `${px - x}px`);
    el.style.setProperty('--ty', `${py - y}px`);
  });
}

// No gastar batería cuando la portada no se ve
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(portada);
addEventListener('scroll', medirTextos, { passive: true });

ajustar();
animar();
portada.classList.add('lista');
