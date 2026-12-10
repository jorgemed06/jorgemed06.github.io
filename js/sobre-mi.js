// ==========================================================
//  SECCIÓN "SOBRE MÍ": dos escenas 3D
//   1) Mi avatar de espaldas trabajando, con mi cara en la pantalla
//   2) Mi avatar de bebé intentando usar una computadora antigua
// ==========================================================
import * as THREE from 'three';
import { crearPersonaje, COLORES } from './personaje.js';
import { crearComputadora } from './escritorio.js';

const seccion = document.getElementById('sobre-mi');
const reducirMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const m = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });

function caja(w, h, d, material, x, y, z) {
  const malla = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  malla.position.set(x, y, z);
  return malla;
}

// Sombra suave (textura) para apoyar objetos en el piso o la mesa
const texSombra = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,4,16,0.6)'); gr.addColorStop(1, 'rgba(0,4,16,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
function sombra(w, d, x, y, z) {
  const s = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, depthWrite: false }));
  s.rotation.x = -Math.PI / 2;
  s.position.set(x, y, z);
  return s;
}

// Cada animación tiene su propio canvas, escena y cámara
function crearVista(lienzo, configurar) {
  const renderizador = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  renderizador.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderizador.outputColorSpace = THREE.SRGBColorSpace;
  renderizador.toneMapping = THREE.ACESFilmicToneMapping;
  renderizador.toneMappingExposure = 1.05;
  const vista = {
    lienzo, renderizador,
    escena: new THREE.Scene(),
    camara: new THREE.PerspectiveCamera(32, 1, 0.1, 100),
    visible: false,
    actualizar: () => {},
    encuadrar: () => {},
  };
  configurar(vista);
  const ajustar = () => {
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    if (!w || !h) return;
    renderizador.setSize(w, h, false);
    vista.camara.aspect = w / h;
    vista.encuadrar(vista.camara.aspect);
    vista.camara.updateProjectionMatrix();
  };
  new ResizeObserver(ajustar).observe(lienzo);
  new IntersectionObserver(([e]) => { vista.visible = e.isIntersecting; }, { root: seccion }).observe(lienzo);
  renderizador.compile(vista.escena, vista.camara); // shaders listos antes de mostrarse
  return vista;
}

// ----------------------------------------------------------
//  ESCENA 1: trabajando de espaldas
// ----------------------------------------------------------
const CODIGO = [
  '// mision.js',
  'const jorge = {',
  '  rol: "Desarrollador de Software",',
  '  stack: ["Python","PHP","Java","C++"],',
  '  pasion: "crear soluciones",',
  '};',
  '',
  'function resolver(problema) {',
  '  const idea = pensar(problema);',
  '  return construir(idea);',
  '}',
  '',
  'while (aprendiendo) {',
  '  jorge.mejorar();',
  '}',
];

function pantallaConFoto() {
  // Fondo de la pantalla: interfaz + mi foto (se dibuja una sola vez)
  const W = 1200, H = 600;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const textura = new THREE.CanvasTexture(c);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 4;

  const fondo = () => {
    const gr = g.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, '#081a45'); gr.addColorStop(1, COLORES.azul);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(243,227,212,0.05)';
    for (let x = 0; x < W; x += 28) for (let y = 0; y < H; y += 28) g.fillRect(x, y, 2, 2);
    // barra superior tipo sistema
    g.fillStyle = 'rgba(3,13,38,0.6)'; g.fillRect(0, 0, W, 34);
    ['#916855', '#c49a82', '#F3E3D4'].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(24 + i * 22, 17, 7, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = 'rgba(243,227,212,0.7)'; g.font = '600 16px Inter, sans-serif'; g.fillText('jorge@portafolio — sobre-mi', 510, 23);
    // panel del código (izquierda) y panel de información (derecha)
    g.fillStyle = 'rgba(3,13,38,0.45)';
    g.fillRect(20, 56, 340, 520); g.fillRect(W - 300, 56, 280, 520);
  };
  fondo();
  textura.needsUpdate = true;

  const foto = new Image();
  foto.onload = () => {
    // Foto al centro con borde redondeado
    const fh = 528, fw = fh * foto.width / foto.height, fx = 630 - fw / 2, fy = 50; // foto grande, casi toda la altura
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 30;
    g.beginPath(); g.roundRect(fx, fy, fw, fh, 26); g.fillStyle = '#000'; g.fill();
    g.restore();
    g.save(); g.beginPath(); g.roundRect(fx, fy, fw, fh, 26); g.clip();
    g.drawImage(foto, fx, fy, fw, fh);
    g.restore();
    g.lineWidth = 4; g.strokeStyle = COLORES.beige; g.beginPath(); g.roundRect(fx, fy, fw, fh, 26); g.stroke();
    // etiqueta con nombre
    g.fillStyle = 'rgba(3,13,38,0.75)'; g.beginPath(); g.roundRect(fx + 16, fy + fh - 58, 200, 42, 21); g.fill();
    g.fillStyle = '#7dff9a'; g.beginPath(); g.arc(fx + 40, fy + fh - 37, 6, 0, Math.PI * 2); g.fill();
    g.fillStyle = COLORES.beige; g.font = '600 19px Inter, sans-serif'; g.fillText('Jorge Medina', fx + 56, fy + fh - 30);
    // panel derecho
    const px = W - 282;
    g.fillStyle = '#c49a82'; g.font = '600 15px Inter, sans-serif'; g.fillText('PERFIL', px, 96);
    g.fillStyle = COLORES.beige; g.font = '700 26px Syne, sans-serif'; g.fillText('Desarrollador', px, 136); g.fillText('de Software', px, 168);
    const fila = (y, etiqueta, ancho) => {
      g.fillStyle = 'rgba(243,227,212,0.55)'; g.font = '500 15px Inter, sans-serif'; g.fillText(etiqueta, px, y);
      g.fillStyle = 'rgba(243,227,212,0.12)'; g.fillRect(px, y + 12, 244, 8);
      g.fillStyle = '#916855'; g.fillRect(px, y + 12, 244 * ancho, 8);
    };
    fila(240, 'Web', 0.8); fila(296, 'Backend', 0.75); fila(352, 'Bases de datos', 0.7); fila(408, 'Móvil', 0.6);
    g.fillStyle = 'rgba(243,227,212,0.55)'; g.font = '500 15px Inter, sans-serif';
    g.fillText('UEES · Ingeniería en', px, 486); g.fillText('Ciencias Computacionales', px, 508);
    textura.needsUpdate = true;
  };
  foto.src = 'img/jorge-pantalla.jpg';

  // Código que se escribe solo (capa transparente encima del panel izquierdo)
  const cc = document.createElement('canvas'); cc.width = 340; cc.height = 520;
  const gc = cc.getContext('2d');
  const texCodigo = new THREE.CanvasTexture(cc);
  texCodigo.colorSpace = THREE.SRGBColorSpace;
  let linea = 0, letra = 0, pausa = 0;
  const colorDe = (l) => (l.startsWith('//') ? 'rgba(243,227,212,0.45)' : /^(const|function|while|return)/.test(l.trim()) ? '#c49a82' : COLORES.beige);
  function dibujarCodigo(t) {
    gc.clearRect(0, 0, 340, 520);
    gc.font = '600 13.5px "Courier New", monospace';
    const visibles = CODIGO.slice(0, linea + 1).map((l, i) => (i === linea ? l.slice(0, letra) : l));
    visibles.forEach((l, i) => {
      gc.fillStyle = 'rgba(243,227,212,0.25)'; gc.fillText(String(i + 1).padStart(2, ' '), 10, 36 + i * 30);
      gc.fillStyle = colorDe(l); gc.fillText(l, 36, 36 + i * 30);
    });
    if (Math.floor(t * 2.4) % 2 === 0) {
      const ultima = visibles[visibles.length - 1] || '';
      gc.fillStyle = COLORES.beige;
      gc.fillRect(36 + gc.measureText(ultima).width + 2, 36 + (visibles.length - 1) * 30 - 13, 8, 16);
    }
    texCodigo.needsUpdate = true;
  }
  let acumulado = 0;
  function escribir(dt, t) {
    acumulado += dt;
    if (acumulado < 0.055) return false;
    acumulado = 0;
    let tecleando = false;
    if (pausa > 0) pausa -= 0.055;
    else if (letra < CODIGO[linea].length) { letra++; tecleando = true; }
    else if (linea < CODIGO.length - 1) { linea++; letra = 0; pausa = 0.25 + Math.random() * 0.4; }
    else { pausa = 3.5; linea = 0; letra = 0; }
    dibujarCodigo(t);
    return tecleando;
  }
  dibujarCodigo(0);
  return { textura, texCodigo, escribir };
}

function escenaTrabajo(v) {
  const { escena, camara } = v;
  escena.add(new THREE.HemisphereLight('#F3E3D4', '#0B2E74', 0.55));
  const luzPantalla = new THREE.PointLight('#cfd9ff', 26, 0, 2); // la pantalla ilumina al avatar
  luzPantalla.position.set(0, 3.3, -1.6);
  escena.add(luzPantalla);
  const relleno = new THREE.DirectionalLight('#F3E3D4', 1.0); // da brillo al pelo visto desde atrás
  relleno.position.set(2, 3, 7);
  escena.add(relleno);
  const calida = new THREE.DirectionalLight('#e0a882', 1.1);
  calida.position.set(-6, 2, 2);
  escena.add(calida);

  // Escritorio
  const MESA = -0.86;
  escena.add(caja(10, 0.18, 4.4, m('#5e4034', { roughness: 0.5 }), 0, MESA - 0.09, -1.3));
  escena.add(caja(10, 0.05, 0.06, m(COLORES.cafe, { roughness: 0.5 }), 0, MESA - 0.02, 0.92));

  // Monitor ultrawide con mi foto
  const pantalla = pantallaConFoto();
  const ANCHO = 6.6, ALTO = 3.3, yMon = MESA + 4.95; // pantalla grande, por encima de la cabeza
  escena.add(caja(ANCHO + 0.22, ALTO + 0.22, 0.16, m('#0c1222', { roughness: 0.35 }), 0, yMon, -3.1));
  const vidrio = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO, ALTO), new THREE.MeshBasicMaterial({ map: pantalla.textura, toneMapped: false }));
  vidrio.position.set(0, yMon, -3.01);
  escena.add(vidrio);
  const capaCodigo = new THREE.Mesh(
    new THREE.PlaneGeometry(ANCHO * 340 / 1200, ALTO * 520 / 600),
    new THREE.MeshBasicMaterial({ map: pantalla.texCodigo, transparent: true, toneMapped: false })
  );
  capaCodigo.position.set(-ANCHO / 2 + ANCHO * (20 + 170) / 1200, yMon + ALTO / 2 - ALTO * (56 + 260) / 600, -3.0);
  escena.add(capaCodigo);
  escena.add(caja(0.42, 3.4, 0.2, m('#0c1222'), 0, MESA + 1.7, -3.25));      // brazo del monitor
  escena.add(caja(2.0, 0.07, 1.0, m('#0c1222'), 0, MESA + 0.035, -3.05));   // base
  const halo = new THREE.Mesh( // resplandor de la pantalla sobre la mesa
    new THREE.PlaneGeometry(ANCHO + 1.5, 2.2),
    new THREE.MeshBasicMaterial({ map: texSombra, color: '#9fb5ff', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.set(0, MESA + 0.01, -2.2);
  escena.add(halo);

  // Teclado (izquierda) y mouse (derecha)
  const tecladoMat = m('#18223a', { roughness: 0.4 });
  const teclado = caja(2.3, 0.08, 0.8, tecladoMat, -1.15, MESA + 0.04, -0.55);
  teclado.rotation.y = 0.12;
  escena.add(teclado);
  const teclas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.05, 0.12), m('#d8cbbb', { roughness: 0.5 }), 5 * 15);
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.12, 0));
  let n = 0;
  for (let f = 0; f < 5; f++) for (let k = 0; k < 15; k++) {
    const p = new THREE.Vector3(-1.0 + k * 0.142, 0.07, -0.3 + f * 0.145).applyQuaternion(q).add(new THREE.Vector3(-1.15, MESA, -0.55));
    mt.compose(p, q, new THREE.Vector3(1, 1, 1));
    teclas.setMatrixAt(n++, mt);
  }
  escena.add(teclas);
  const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), m('#18223a', { roughness: 0.35 }));
  mouse.scale.set(0.75, 0.42, 1.15);
  mouse.position.set(1.35, MESA + 0.06, -0.45);
  escena.add(mouse);
  escena.add(caja(1.3, 0.02, 1.0, m('#2a2f45', { roughness: 0.9 }), 1.35, MESA + 0.01, -0.5)); // mousepad

  // Taza y planta
  const taza = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.42, 24), m(COLORES.beige, { roughness: 0.3 }));
  taza.position.set(3.1, MESA + 0.21, -1.0);
  escena.add(taza);
  const maceta = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.55, 24), m(COLORES.cafe, { roughness: 0.7 }));
  maceta.position.set(-3.9, MESA + 0.27, -1.7);
  escena.add(maceta);
  const hojas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), m('#4f7a55', { roughness: 0.7 }), 14);
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, r = 0.12 + (i % 4) * 0.08;
    mt.compose(new THREE.Vector3(-3.9 + Math.cos(a) * r, MESA + 0.7 + (i % 5) * 0.14, -1.7 + Math.sin(a) * r),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(a, a * 0.5, 0)), new THREE.Vector3(0.2, 0.08, 0.32));
    hojas.setMatrixAt(i, mt);
  }
  escena.add(hojas);

  // Avatar sentado de espaldas
  const yo = crearPersonaje();
  yo.grupo.rotation.y = Math.PI;
  yo.grupo.position.set(0, 0.2, 1.35);
  escena.add(yo.grupo);
  yo.piernas.forEach((p) => { p.cadera.rotation.x = -1.5; });
  const [brazoMouse, brazoTeclado] = yo.brazos; // visto desde atrás: el primero queda a la derecha
  escena.add(sombra(2.6, 1.4, 0, MESA + 0.012, 0.55));

  camara.fov = 20;
  v.encuadrar = (aspecto) => {
    // aleja la cámara lo necesario para que el monitor entre a lo ancho
    const tan = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
    // lente "teleobjetivo": desde lejos la pantalla se ve grande y la cabeza proporcionada
    const margen = aspecto < 1.1 ? -1.05 : 0.45; // en pantallas angostas se recortan los paneles laterales para agrandar la foto
    const lejos = Math.max(9, (ANCHO / 2 + margen) / (tan * aspecto) - 3.1);
    camara.position.set(0.3, 2.75, lejos);
    camara.lookAt(0, yMon - 0.75, -3.1);
  };

  let intensidad = 0;
  v.actualizar = (dt, t) => {
    const tecleando = pantalla.escribir(dt, t);
    intensidad += ((tecleando ? 1 : 0.15) - intensidad) * (1 - Math.exp(-dt * 6));
    const mov = reducirMovimiento ? 0 : 1;
    // Mano izquierda tecleando
    brazoTeclado.hombro.rotation.set(-0.78 + Math.sin(t * 15) * 0.035 * intensidad * mov, 0, 0.34);
    brazoTeclado.codo.rotation.x = -0.95 + Math.sin(t * 19) * 0.09 * intensidad * mov;
    // Mano derecha en el mouse
    const deslizar = Math.sin(t * 0.8) * 0.05 * mov;
    brazoMouse.hombro.rotation.set(-0.72 + deslizar, 0, -0.18 + deslizar * 0.6);
    brazoMouse.codo.rotation.x = -0.95;
    mouse.position.x = 1.35 - deslizar * 1.6;
    mouse.position.z = -0.45 + deslizar * 0.8;
    // Cabeza: mira la pantalla, recorriéndola
    yo.pivote.rotation.set(-0.14 + Math.sin(t * 0.7) * 0.03 * mov, Math.sin(t * 0.35) * 0.16 * mov, 0);
    const respira = Math.sin(t * 1.6) * mov;
    yo.cuerpo.scale.set(1 + respira * 0.004, 1 + respira * 0.006, 1);
    luzPantalla.intensity = 26 + Math.sin(t * 7) * 0.6 * mov;
  };
}

// ----------------------------------------------------------
//  ESCENA 2: yo de bebé con una computadora antigua
// ----------------------------------------------------------
function cuboLetra(letra, color, tam) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 8; g.strokeRect(8, 8, 112, 112);
  g.fillStyle = COLORES.beige; g.font = '700 70px Syne, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(letra, 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.BoxGeometry(tam, tam, tam), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }));
}

function escenaBebe(v) {
  const { escena, camara } = v;
  escena.add(new THREE.HemisphereLight('#F3E3D4', '#0B2E74', 0.85));
  const sol = new THREE.DirectionalLight('#ffe8d2', 1.6);
  sol.position.set(4, 6, 5);
  escena.add(sol);
  const contra = new THREE.DirectionalLight('#7f9ee8', 1.1);
  contra.position.set(-5, 3, -4);
  escena.add(contra);

  // Alfombra redonda
  const alfombra = new THREE.Mesh(new THREE.CircleGeometry(2.7, 64), m('#c9b29e', { roughness: 0.95 }));
  alfombra.rotation.x = -Math.PI / 2;
  escena.add(alfombra);
  const borde = new THREE.Mesh(new THREE.RingGeometry(2.45, 2.62, 64), m(COLORES.cafe, { roughness: 0.95 }));
  borde.rotation.x = -Math.PI / 2;
  borde.position.y = 0.005;
  escena.add(borde);

  // Mesita baja con la computadora antigua
  const MESA = 0.86;
  const madera = m('#7a5646', { roughness: 0.55 });
  escena.add(caja(1.9, 0.12, 2.6, madera, -1.75, MESA - 0.06, 0.35));
  [[-2.5, -0.75], [-2.5, 1.45], [-1.0, -0.75], [-1.0, 1.45]].forEach(([x, z]) => {
    const pata = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, MESA - 0.12, 10), madera);
    pata.position.set(x, (MESA - 0.12) / 2, z);
    escena.add(pata);
  });
  escena.add(sombra(2.8, 3.4, -1.75, 0.01, 0.35));
  const pc = crearComputadora({ modo: 'bebe' });
  pc.grupo.scale.setScalar(0.85);
  pc.grupo.rotation.y = Math.PI / 2; // la pantalla mira hacia el bebé
  pc.grupo.position.set(-2.3, MESA, -0.05);
  escena.add(pc.grupo);

  // Bebé: mi mismo avatar con proporciones de bebé
  const bebe = crearPersonaje();
  bebe.grupo.traverse((o) => { if (o.name === 'cinturon' || o.name === 'hebilla') o.visible = false; });
  bebe.cuerpo.scale.set(0.64, 0.46, 0.64);   // cuerpo pequeño...
  bebe.pivote.scale.setScalar(1.05);          // ...y cabeza grande
  bebe.pivote.position.y = 0.52;
  bebe.grupo.scale.setScalar(0.78);
  bebe.grupo.rotation.y = -Math.PI / 2; // mira hacia la computadora
  const BASE_Y = 0.97;
  bebe.grupo.position.set(-0.55, BASE_Y, 0.38);
  escena.add(bebe.grupo);
  // cojín
  const cojin = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.22, 32), m(COLORES.azul, { roughness: 0.8 }));
  cojin.scale.z = 0.85;
  cojin.position.set(-0.5, 0.11, 0.38);
  escena.add(cojin);
  escena.add(sombra(2.0, 1.8, -0.5, 0.012, 0.38));

  // Cubos de juguete
  [['J', COLORES.azul, 0.4, [0.75, 0.2, 1.45], 0.3], ['M', COLORES.cafe, 0.36, [1.2, 0.18, 0.75], -0.4], ['</>', '#c49a82', 0.32, [0.35, 0.16, 1.95], 0.9]]
    .forEach(([l, col, tam, [x, y, z], giro]) => {
      const cubo = cuboLetra(l, col, tam);
      cubo.position.set(x, y, z);
      cubo.rotation.y = giro;
      escena.add(cubo);
    });

  v.encuadrar = (aspecto) => {
    const lejos = aspecto < 1 ? 1 + (1 - aspecto) * 0.9 : 1;
    camara.position.set(3.6 * lejos, 3.0 * lejos, 6.4 * lejos);
    camara.lookAt(-0.9, 0.85, 0.35);
  };

  const [bIzq, bDer] = bebe.brazos;
  let ultimoGolpe = [0, 0], proximaMirada = 4, mirando = 0, proximoParpadeo = 2, parpadeo = 0;
  v.actualizar = (dt, t) => {
    pc.actualizar(dt, t);
    const mov = reducirMovimiento ? 0 : 1;
    // Cada cierto tiempo deja de teclear y mira a la cámara con una sonrisa
    if (t > proximaMirada) { mirando = 1.8; proximaMirada = t + 5 + Math.random() * 3; }
    mirando = Math.max(0, mirando - dt);
    const golpeando = mirando <= 0 && mov;

    // Brazos: golpes alternados sobre el teclado
    const fase = t * 8.5;
    [bIzq, bDer].forEach((b, i) => {
      const s = Math.sin(fase + i * Math.PI);
      const arriba = golpeando ? Math.max(0, s) : 0.15;
      b.hombro.rotation.set(-1.15 - arriba * 0.55, 0, (i ? -1 : 1) * 0.1);
      b.codo.rotation.x = -0.35 - arriba * 0.3;
      // al bajar la mano, "teclea"
      const abajo = s < -0.6;
      if (golpeando && abajo && !ultimoGolpe[i]) pc.teclear(1 + Math.floor(Math.random() * 3));
      ultimoGolpe[i] = abajo;
    });

    // Cabeza: mira la pantalla o voltea hacia la cámara
    const mirarCamara = mirando > 0 ? Math.min(1, mirando * 2, (1.8 - mirando) * 3) : 0;
    bebe.pivote.rotation.set(
      -0.08 + (golpeando ? Math.sin(fase * 2) * 0.04 : 0),
      mirarCamara * 0.95,
      mirarCamara * -0.12
    );
    // Rebote de emoción y pataditas
    bebe.grupo.position.y = BASE_Y + (golpeando ? Math.abs(Math.sin(fase)) * 0.03 : Math.abs(Math.sin(t * 6)) * 0.02 * mirarCamara);
    bebe.piernas.forEach((p, i) => { p.cadera.rotation.x = -1.45 + Math.sin(t * 5 + i * 2) * 0.1 * mov; });
    // Parpadeo
    if (t > proximoParpadeo) { parpadeo = 1; proximoParpadeo = t + 2 + Math.random() * 3; }
    parpadeo = Math.max(0, parpadeo - dt * 7);
    const cierre = Math.sin(parpadeo * Math.PI);
    bebe.parpados.forEach((p) => { p.rotation.x = p.userData.abierto + cierre * 1.85; });
    bebe.ojos.forEach((o) => o.rotation.set(mirarCamara * 0.1, mirarCamara * 0.35, 0));
  };
}

// ----------------------------------------------------------
//  Arranque: se crean cuando hay tiempo libre o al abrir la sección
// ----------------------------------------------------------
const vistas = [];
let iniciado = false;
const reloj = new THREE.Timer();

function iniciar() {
  if (iniciado) return;
  iniciado = true;
  vistas.push(crearVista(document.getElementById('sm-trabajo'), escenaTrabajo));
  vistas.push(crearVista(document.getElementById('sm-bebe'), escenaBebe));
  requestAnimationFrame(bucle);
}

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

// Al abrir la sección: crear escenas (si faltan) y volver arriba
new MutationObserver(() => {
  if (seccion.classList.contains('abierta')) { iniciar(); seccion.scrollTop = 0; }
}).observe(seccion, { attributes: true, attributeFilter: ['class'] });
if (seccion.classList.contains('abierta')) iniciar();
(window.requestIdleCallback || ((f) => setTimeout(f, 3000)))(iniciar, { timeout: 8000 });

// Textos que aparecen al hacer scroll
const revelar = new IntersectionObserver((entradas) => {
  entradas.forEach((e) => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { root: seccion, threshold: 0.2 });
seccion.querySelectorAll('.revelar').forEach((el) => revelar.observe(el));
