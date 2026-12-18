// ==========================================================
//  Utilidades compartidas para las escenas 3D de las secciones
// ==========================================================
import * as THREE from 'three';

export const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });

export function caja(w, h, d, material, x, y, z) {
  const malla = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  malla.position.set(x, y, z);
  return malla;
}

// Sombra suave (textura) para apoyar objetos en el piso o la mesa
export const texSombra = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,4,16,0.6)'); gr.addColorStop(1, 'rgba(0,4,16,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
export function sombra(w, d, x, y, z) {
  const s = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, depthWrite: false }));
  s.rotation.x = -Math.PI / 2;
  s.position.set(x, y, z);
  return s;
}

// Un canvas con su propia escena y cámara. Solo se dibuja cuando se ve en pantalla.
export function crearVista(lienzo, raiz, configurar) {
  const renderizador = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  renderizador.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderizador.outputColorSpace = THREE.SRGBColorSpace;
  renderizador.toneMapping = THREE.ACESFilmicToneMapping;
  renderizador.toneMappingExposure = 1.05;
  const vista = {
    lienzo, renderizador,
    escena: new THREE.Scene(),
    camara: new THREE.PerspectiveCamera(32, 1, 0.1, 100),
    visible: false, ancho: 1, alto: 1,
    actualizar: () => {},
    encuadrar: () => {},
  };
  configurar(vista);
  const ajustar = () => {
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    if (!w || !h) return;
    vista.ancho = w; vista.alto = h;
    renderizador.setSize(w, h, false);
    vista.camara.aspect = w / h;
    vista.encuadrar(vista.camara.aspect);
    vista.camara.updateProjectionMatrix();
  };
  new ResizeObserver(ajustar).observe(lienzo);
  new IntersectionObserver(([e]) => { vista.visible = e.isIntersecting; }, { root: raiz }).observe(lienzo);
  renderizador.compile(vista.escena, vista.camara); // shaders listos antes de mostrarse
  return vista;
}

// Arranca las vistas de una sección: se crean en tiempo libre o al abrirla,
// y solo se animan mientras la sección está abierta.
export function iniciarSeccion(seccion, crear) {
  const vistas = [];
  let iniciado = false;
  const reloj = new THREE.Timer();
  function bucle() {
    requestAnimationFrame(bucle);
    reloj.update();
    if (!seccion.classList.contains('abierta')) return;
    const dt = Math.min(reloj.getDelta(), 0.05), t = reloj.getElapsed();
    vistas.forEach((v) => {
      if (!v.visible) return;
      v.actualizar(dt, t);
      v.renderizador.render(v.escena, v.camara);
    });
  }
  function iniciar() {
    if (iniciado) return;
    iniciado = true;
    vistas.push(...crear());
    requestAnimationFrame(bucle);
  }
  new MutationObserver(() => {
    if (seccion.classList.contains('abierta')) { iniciar(); seccion.scrollTop = 0; vistas.forEach((v) => v.alAbrir?.()); }
  }).observe(seccion, { attributes: true, attributeFilter: ['class'] });
  if (seccion.classList.contains('abierta')) iniciar();
  (window.requestIdleCallback || ((f) => setTimeout(f, 3000)))(iniciar, { timeout: 8000 });

  // Elementos que aparecen al hacer scroll
  const revelar = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { root: seccion, threshold: 0.2 });
  seccion.querySelectorAll('.revelar').forEach((el) => revelar.observe(el));
}

// ---------- Cinemática inversa de 2 huesos (hombro -> codo -> mano) ----------
const LARGO_BRAZO = 0.95, LARGO_ANTEBRAZO = 0.98;
const _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
export function alcanzar(brazo, objetivoLocal, polo) {
  // objetivoLocal: posición de la mano en el espacio del cuerpo
  const hombro = brazo.hombro.position;
  const haciaMano = objetivoLocal.clone().sub(hombro);
  const d = Math.min(haciaMano.length(), LARGO_BRAZO + LARGO_ANTEBRAZO - 0.001);
  const dir = haciaMano.normalize();
  const a = LARGO_BRAZO, b = LARGO_ANTEBRAZO;
  const alfa = Math.acos(THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  const gamma = Math.acos(THREE.MathUtils.clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  // dirección del brazo: se separa de la línea hombro-mano hacia el "polo" (donde apunta el codo)
  const p = polo.clone().sub(dir.clone().multiplyScalar(polo.dot(dir))).normalize();
  const brazoDir = dir.clone().multiplyScalar(Math.cos(alfa)).add(p.multiplyScalar(Math.sin(alfa)));
  const codo = hombro.clone().add(brazoDir.clone().multiplyScalar(a));
  const antebrazo = objetivoLocal.clone().sub(codo).normalize();
  // base del hombro: -Y a lo largo del brazo, +Z hacia donde se dobla el antebrazo
  _y.copy(brazoDir).negate();
  _z.copy(antebrazo).sub(brazoDir.clone().multiplyScalar(antebrazo.dot(brazoDir))).normalize();
  _x.crossVectors(_y, _z).normalize();
  _m.makeBasis(_x, _y, _z);
  brazo.hombro.quaternion.setFromRotationMatrix(_m);
  brazo.codo.rotation.set(-(Math.PI - gamma), 0, 0);
}


// Cambia los colores de ropa, pelo y piel de un personaje (para crear otros personajes)
export function vestir(p, { camisa, pantalon, pelo, piel }) {
  p.grupo.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const m = o.material;
    const hex = m.color.getHexString();
    if (camisa && m.map && hex === 'ffffff') { m.map = null; m.color.set(camisa); m.needsUpdate = true; }
    else if (pantalon && hex === 'f3e3d4' && !m.map) m.color.set(pantalon);
    else if (pelo && hex === '231610') m.color.set(pelo);
    else if (piel && (hex === 'd9a07e')) m.color.set(piel);
  });
  return p;
}
