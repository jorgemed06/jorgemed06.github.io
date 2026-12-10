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
