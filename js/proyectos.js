// ==========================================================
//  SECCIÓN "PROYECTOS"
//   - Una terminal interactiva por proyecto
//   - Una escena 3D bajo cada terminal (todas con UN solo renderizador)
// ==========================================================
import * as THREE from 'three';
import { crearPersonaje, COLORES } from './personaje.js';
import { mat, caja, sombra, alcanzar } from './vista3d.js';

const seccion = document.getElementById('proyectos');
const reducirMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const limitar = THREE.MathUtils.clamp;

// ==========================================================
//  1) DATOS DE CADA PROYECTO PARA LA TERMINAL
// ==========================================================
const PROYECTOS = {
  servidor: {
    repo: 'https://github.com/AnthonyMNJ/Servidor-de-Descarga',
    live: { url: 'https://github.com/AnthonyMNJ/Servidor-de-Descarga/blob/main/Video%20Proyecto.mp4', texto: 'Abriendo el video explicativo del proyecto…' },
    info: [
      'Proyecto de Sistemas Operativos (UEES).',
      'Simula un servidor con capacidad limitada al que llegan muchos clientes a la vez,',
      'y compara qué pasa CON y SIN sincronización entre hilos.',
    ],
    stack: ['Python 3', 'threading (Thread, Lock, Event)', 'http.server (interfaz web)', 'HTML · CSS · JavaScript'],
    archivos: ['web.py', 'simulacion.py', 'Basico.py', 'Complejo.py', 'cola_espera.py', 'interfaz.py', 'index.py', 'Video Proyecto.mp4'],
    equipo: ['Anthony Martínez', 'Jorge Medina'],
    run: [
      '$ python web.py --capacidad 3 --clientes 6',
      'Servidor listo en http://127.0.0.1:8000',
      '[C1] ✔ conectado · descargando ubuntu.iso',
      '[C2] ✔ conectado · descargando dataset.csv',
      '[C3] ✔ conectado · descargando video_4k.mp4',
      '[C4] ⏳ servidor lleno → espera en la cola',
      '[C5] ⏳ servidor lleno → espera en la cola',
      '[C6] ⏳ servidor lleno → espera en la cola',
      '[C1] ✔ terminó (100 MB) → cede su lugar a C4',
      '[C2] ✔ terminó (100 MB) → cede su lugar a C5',
      '[C3] ✔ terminó (100 MB) → cede su lugar a C6',
      'Resultado: 6/6 descargas · 600 MB · sin condiciones de carrera ✔',
    ],
  },
  laravel: {
    repo: 'https://github.com/jorgemed06/Clase-24-09-2026',
    live: null,
    info: [
      'Aplicación web con inicio de sesión para administrar personas',
      'y sus intereses, con panel de control y listado de usuarios.',
    ],
    stack: ['PHP 8.2', 'Laravel 12', 'Laravel Fortify (autenticación)', 'Eloquent ORM', 'Blade', 'SQLite'],
    archivos: ['app/Http/Controllers/', 'app/Models/Persona.php', 'app/Models/Interes.php', 'database/migrations/', 'resources/views/', 'routes/web.php'],
    equipo: ['Jorge Medina'],
    run: [
      '$ php artisan migrate',
      '  INFO  Running migrations.',
      '  create_personas_table ............. DONE',
      '  create_intereses_table ............ DONE',
      '  create_interes_persona_table ...... DONE',
      '$ php artisan serve',
      '  INFO  Server running on [http://127.0.0.1:8000].',
      '  GET  /login ....................... 200',
      '  POST /login ....................... 302',
      '  GET  /dashboard ................... 200',
      '  POST /personas .................... 302 ✔ persona creada',
    ],
  },
  android: {
    repo: 'https://github.com/jorgemed06/Parcial2-AndroidStudio',
    live: null,
    info: [
      'App Android nativa para registrar personas (nombre, apellido y cédula)',
      'y consultarlas sin conexión: todo se guarda en el propio teléfono.',
    ],
    stack: ['Java', 'Android Studio', 'SQLite (SQLiteOpenHelper)', 'XML (interfaces)'],
    archivos: ['MainActivity.java', 'listado.java', 'DynamicTable.java', 'FeedReaderContract.java', 'FeedReaderDbHelper.java', 'res/layout/'],
    equipo: ['Jorge Medina'],
    run: [
      '$ ./gradlew installDebug',
      '> Task :app:compileDebugJavaWithJavac',
      '> Task :app:packageDebug',
      '> Task :app:installDebug',
      'Installing APK \'app-debug.apk\' on \'Pixel_7_API_34\'',
      'BUILD SUCCESSFUL in 14s',
      'db.insert("persona", { nombre: "Jorge", apellido: "Medina" }) → id 1 ✔',
      'Registro de Personas abierto en el emulador ✔',
    ],
  },
  prolog: {
    repo: 'https://github.com/jorgemed06/Lenguajes-de-Programacion',
    live: null,
    info: [
      'Base de conocimiento de un juego de rol en programación lógica:',
      'personajes, misiones, inventarios y armas como hechos y reglas,',
      'consultados con variables.',
    ],
    stack: ['Prolog', 'Programación lógica', 'Git (ramas y pull requests)'],
    archivos: ['1 Parcial/Clase 08-09-2026 - Actividad 2/Actividad 2 Prolog.pl', 'Clase 09-03-2026 - Actividad 1/'],
    equipo: ['Jorge Medina'],
    run: [
      "?- personaje('Jorge', Nivel, Vida).",
      'Nivel = 9, Vida = 200.',
      '?- mision(Id, Nombre, Dif, XP), Dif > 4.',
      "Id = m2, Nombre = 'Cueva del Dragon', Dif = 5, XP = 120 ;",
      "Id = m3, Nombre = 'Torre Arcana', Dif = 7, XP = 200.",
      "?- tiene('Jorge', arma(N, Danio, Elemento)).",
      "N = 'Hacha de Veneno', Danio = 10, Elemento = veneno.",
      '?- requiere(m3, Objeto).',
      'Objeto = grimorio ; Objeto = pocion.',
    ],
  },
};

// ==========================================================
//  2) TERMINAL INTERACTIVA
// ==========================================================
const COMANDOS = {
  help: 'muestra esta ayuda',
  github: 'abre el repositorio',
  live: 'demostración / video (si existe)',
  info: 'de qué trata el proyecto',
  stack: 'lenguajes y herramientas',
  ls: 'archivos principales',
  run: 'simula una ejecución',
  equipo: 'quién lo hizo',
  clear: 'limpia la terminal',
};

function crearTerminal(el) {
  const id = el.dataset.proyecto;
  const datos = PROYECTOS[id];
  const salida = el.querySelector('.term-salida');
  const entrada = el.querySelector('.term-entrada');
  const historial = [];
  let posHist = 0, ocupado = false;

  const escribir = (texto, clase = '') => {
    const linea = document.createElement('p');
    linea.className = clase;
    linea.textContent = texto;
    salida.appendChild(linea);
    salida.scrollTop = salida.scrollHeight;
    return linea;
  };
  const lista = (items, prefijo = '  • ') => items.forEach((i) => escribir(prefijo + i));
  const pausa = (ms) => new Promise((r) => setTimeout(r, reducirMovimiento ? 0 : ms));

  function bienvenida() {
    salida.innerHTML = '';
    escribir(`Bienvenido a la terminal de "${el.dataset.titulo}".`, 'acento');
    escribir("Escribe 'github' para visitar el repositorio.", 'acento');
    if (datos.live) escribir("Escribe 'live' para ver el video del proyecto.", 'acento');
    escribir("Escribe 'run' para simular una ejecución.", 'acento');
    escribir("Escribe 'help' para ver más comandos.", 'acento');
  }

  async function ejecutar(textoCompleto) {
    const texto = textoCompleto.trim();
    escribir(`$ ${texto}`, 'eco');
    if (!texto) return;
    historial.push(texto); posHist = historial.length;
    const [cmd, ...args] = texto.toLowerCase().split(/\s+/);
    switch (cmd) {
      case 'help': case 'ayuda':
        escribir('Comandos disponibles:');
        Object.entries(COMANDOS).forEach(([c, d]) => escribir(`  ${c.padEnd(8, ' ')} ${d}`));
        break;
      case 'github': case 'repo':
        escribir(`Abriendo ${datos.repo.replace('https://', '')} …`, 'ok');
        window.open(datos.repo, '_blank', 'noopener');
        break;
      case 'live': case 'demo': case 'video':
        if (datos.live) { escribir(datos.live.texto, 'ok'); window.open(datos.live.url, '_blank', 'noopener'); }
        else escribir("Este proyecto no tiene demo en línea todavía. Prueba 'run' o 'github'.", 'aviso');
        break;
      case 'info': case 'about': lista(datos.info, '  '); break;
      case 'stack': case 'tech': lista(datos.stack); break;
      case 'ls': case 'dir': lista(datos.archivos, '  '); break;
      case 'equipo': case 'team': case 'autor':
        escribir(datos.equipo.length > 1 ? 'Proyecto en equipo:' : 'Proyecto individual:');
        lista(datos.equipo);
        break;
      case 'run': case 'start':
        ocupado = true; entrada.disabled = true;
        for (const l of datos.run) { await pausa(l.startsWith('$') || l.startsWith('?-') ? 420 : 240); escribir(l, l.startsWith('$') || l.startsWith('?-') ? 'eco' : ''); }
        ocupado = false; entrada.disabled = false; entrada.focus({ preventScroll: true });
        break;
      case 'clear': case 'cls': bienvenida(); break;
      case 'whoami': escribir('visitante — ¡gracias por pasar por mi portafolio! 👋'); break;
      case 'hola': case 'hello': case 'hi': escribir('¡Hola! Soy Jorge. Escribe help para empezar.'); break;
      case 'sudo': escribir('Buen intento 😄 pero aquí el único superusuario soy yo.', 'aviso'); break;
      case 'exit': case 'quit': escribir('No te vayas todavía… ¡prueba run!', 'aviso'); break;
      case 'echo': escribir(textoCompleto.trim().slice(5)); break;
      default:
        escribir(`comando no encontrado: ${cmd}. Escribe 'help' para ver los comandos.`, 'error');
    }
  }

  el.querySelector('.term-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (ocupado) return;
    const v = entrada.value;
    entrada.value = '';
    ejecutar(v);
  });
  entrada.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && historial.length) { e.preventDefault(); posHist = Math.max(0, posHist - 1); entrada.value = historial[posHist]; }
    else if (e.key === 'ArrowDown' && historial.length) { e.preventDefault(); posHist = Math.min(historial.length, posHist + 1); entrada.value = historial[posHist] ?? ''; }
    else if (e.key === 'Tab') { // autocompletar
      const v = entrada.value.trim().toLowerCase();
      const opcion = Object.keys(COMANDOS).find((c) => v && c.startsWith(v));
      if (opcion) { e.preventDefault(); entrada.value = opcion; }
    }
  });
  // Clic en cualquier parte de la terminal = escribir
  el.addEventListener('click', (e) => { if (!e.target.closest('a, button')) entrada.focus({ preventScroll: true }); });
  // Atajos: los chips de comandos sugeridos
  el.querySelectorAll('[data-comando]').forEach((b) => b.addEventListener('click', () => { if (!ocupado) ejecutar(b.dataset.comando); }));
  bienvenida();
}
seccion.querySelectorAll('.terminal').forEach(crearTerminal);

// ==========================================================
//  3) ESCENAS 3D (un solo canvas fijo; cada escena se dibuja en su recuadro)
// ==========================================================
function vestir(p, { camisa, pantalon, pelo, piel }) {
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

function textoSprite(texto, { color = COLORES.azul, fondo = COLORES.beige, ancho = 512, alto = 96, fuente = '600 34px "Courier New", monospace' } = {}) {
  const c = document.createElement('canvas'); c.width = ancho; c.height = alto;
  const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  s.dibujar = (txt) => {
    g.clearRect(0, 0, ancho, alto);
    g.font = fuente;
    const w = Math.min(ancho - 8, g.measureText(txt).width + 40);
    g.fillStyle = fondo; g.beginPath(); g.roundRect((ancho - w) / 2, 8, w, alto - 16, (alto - 16) / 2); g.fill();
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, ancho / 2, alto / 2 + 2);
    t.needsUpdate = true;
  };
  s.dibujar(texto);
  return s;
}

function lucesBase(escena, intensidad = 1) {
  escena.add(new THREE.HemisphereLight('#F3E3D4', '#0B2E74', 0.8 * intensidad));
  const llave = new THREE.DirectionalLight('#ffe8d2', 1.6 * intensidad);
  llave.position.set(3, 5, 6);
  escena.add(llave);
  const contra = new THREE.DirectionalLight('#7f9ee8', 1.3);
  contra.position.set(-5, 3, -4);
  escena.add(contra);
}

// Encuadra una caja del mundo (min/max) en la cámara, según el aspecto del recuadro
function encuadrarCaja(camara, min, max, desdeArriba = 0.25) {
  const cx = (min.x + max.x) / 2, cy = (min.y + max.y) / 2;
  const tan = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
  const d = Math.max((max.y - min.y) / 2 / tan, (max.x - min.x) / 2 / (tan * camara.aspect));
  camara.position.set(cx + d * 0.18, cy + d * desdeArriba, d + (max.z ?? 0));
  camara.lookAt(cx, cy, 0);
}

// ---------- Escena A: liderando un equipo ----------
function escenaEquipo(e) {
  const { escena } = e;
  lucesBase(escena);
  const S = 0.55; // escala de los personajes

  // Pizarra con el plan del sprint
  const c = document.createElement('canvas'); c.width = 640; c.height = 400;
  const g = c.getContext('2d');
  g.fillStyle = '#fbf7f1'; g.fillRect(0, 0, 640, 400);
  g.fillStyle = COLORES.azul; g.font = '700 30px Syne, sans-serif'; g.fillText('Sprint · Servidor', 28, 50);
  g.strokeStyle = COLORES.azul; g.lineWidth = 4; g.strokeRect(40, 150, 150, 90);
  g.font = '600 22px Inter, sans-serif'; g.fillText('Servidor', 66, 190); g.font = '500 17px Inter, sans-serif'; g.fillText('cap. 3', 86, 218);
  ['C1', 'C2', 'C3', 'C4'].forEach((t, i) => {
    const y = 90 + i * 70;
    g.strokeStyle = COLORES.cafe; g.beginPath(); g.moveTo(190, 195); g.lineTo(330, y + 22); g.stroke();
    g.fillStyle = i < 3 ? COLORES.azul : COLORES.cafe; g.beginPath(); g.roundRect(330, y, 80, 44, 10); g.fill();
    g.fillStyle = '#fff'; g.font = '700 20px Inter, sans-serif'; g.fillText(t, 352, y + 29);
  });
  [['Lock ✔', 450, 110, '#f6d78b'], ['Event ✔', 470, 210, '#f3c3b0'], ['Cola ✔', 450, 300, '#cfe3c6']].forEach(([t, x, y, col], i) => {
    g.save(); g.translate(x, y); g.rotate((i - 1) * 0.06);
    g.fillStyle = col; g.fillRect(0, 0, 130, 70); g.fillStyle = '#3a2a20'; g.font = '700 22px Inter, sans-serif'; g.fillText(t, 18, 44); g.restore();
  });
  const texPizarra = new THREE.CanvasTexture(c); texPizarra.colorSpace = THREE.SRGBColorSpace;
  const pizarra = new THREE.Group();
  pizarra.add(caja(3.36, 2.16, 0.08, mat('#cfd3dc', { roughness: 0.4 }), 0, 0, -0.05));
  const cara = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), new THREE.MeshStandardMaterial({ map: texPizarra, roughness: 0.5 }));
  pizarra.add(cara);
  [-1.3, 1.3].forEach((x) => pizarra.add(caja(0.08, 1.4, 0.08, mat('#9aa0ad'), x, -1.7, -0.1)));
  pizarra.position.set(1.15, 2.4, -2.4);
  pizarra.rotation.y = -0.22;
  escena.add(pizarra);

  // Líder (yo)
  const lider = crearPersonaje();
  lider.grupo.scale.setScalar(S);
  lider.grupo.scale.setScalar(S * 1.12);
  lider.grupo.position.set(-2.05, 3.47 * S * 1.12, -0.2);
  escena.add(lider.grupo);
  escena.add(sombra(1.7, 1.1, -2.05, 0.01, -0.2));

  // Equipo: tres desarrolladores sentados con laptops, de espaldas
  const looks = [
    { camisa: '#2f4f8f', pantalon: '#3b3b48', pelo: '#0d0a08', piel: '#c88b66' },
    { camisa: '#c9b8a6', pantalon: '#24304d', pelo: '#6b4428', piel: '#e2b69a' },
    { camisa: '#4f7a55', pantalon: '#5a4336', pelo: '#2a1a12', piel: '#a8704d' },
  ];
  const mesa = caja(4.6, 0.1, 1.1, mat('#7a5646', { roughness: 0.5 }), 1.1, 1.05, 0.55);
  escena.add(mesa);
  [[-0.9, 0.2], [3.1, 0.2], [-0.9, 0.9], [3.1, 0.9]].forEach(([x, z]) => escena.add(caja(0.08, 1.0, 0.08, mat('#5e4034'), x, 0.5, z)));
  escena.add(sombra(5.4, 1.8, 1.1, 0.005, 0.8));
  const devs = looks.map((look, i) => {
    const d = vestir(crearPersonaje(), look);
    d.grupo.scale.setScalar(S * 0.8);
    d.grupo.rotation.y = Math.PI;
    d.grupo.position.set(-0.1 + i * 1.4, 1.05 + 0.88 * S * 0.8, 1.45);
    d.piernas.forEach((p) => { p.cadera.rotation.x = -1.5; });
    escena.add(d.grupo);
    // laptop
    const laptop = new THREE.Group();
    laptop.add(caja(0.8, 0.04, 0.55, mat('#1a2238'), 0, 0, 0));
    const tapa = new THREE.Group();
    tapa.add(caja(0.8, 0.52, 0.03, mat('#1a2238'), 0, 0.26, 0));
    const brillo = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.44), new THREE.MeshBasicMaterial({ color: '#9fb5ff', toneMapped: false }));
    brillo.position.set(0, 0.26, -0.02); brillo.rotation.y = Math.PI;
    tapa.add(brillo);
    tapa.position.z = -0.27; tapa.rotation.x = 0.25;
    laptop.add(tapa);
    laptop.position.set(d.grupo.position.x, 1.12, 0.6);
    escena.add(laptop);
    return d;
  });
  const visto = textoSprite('✓ listo', { fuente: '700 34px Inter, sans-serif', ancho: 256, alto: 80 });
  visto.scale.set(0.9, 0.28, 1);
  escena.add(visto);

  e.encuadrar = () => encuadrarCaja(e.camara, new THREE.Vector3(-3.6, -0.3), new THREE.Vector3(3.6, 3.9), 0.32);
  const [bIzq, bDer] = lider.brazos;
  let proximoVisto = 2, quien = 0, vistoT = 9;
  e.actualizar = (dt, t) => {
    const mov = reducirMovimiento ? 0 : 1;
    // Ciclo de 9 s: señala la pizarra -> se gira al equipo -> explica con las manos
    const fase = (t % 9);
    const mirarPizarra = fase < 3.5;
    const rapido = 1 - Math.exp(-dt * 6);
    const metaGiro = mirarPizarra ? 0.75 : 0.25;
    lider.grupo.rotation.y += (metaGiro - lider.grupo.rotation.y) * rapido;
    const objetivos = mirarPizarra
      ? { dz: 1.25, dx: -0.45, iz: 0.15, ix: 0 }                                     // brazo izquierdo señalando
      : fase < 6.5
        ? { dz: 0.55, dx: -1.0, iz: -0.55, ix: -0.9 }                                 // manos abiertas hacia el equipo
        : { dz: 0.35 + Math.sin(t * 4) * 0.15 * mov, dx: -0.8, iz: -0.35 - Math.sin(t * 4 + 1) * 0.15 * mov, ix: -0.8 };
    bDer.hombro.rotation.z += (objetivos.dz - bDer.hombro.rotation.z) * rapido;
    bDer.hombro.rotation.x += (objetivos.dx - bDer.hombro.rotation.x) * rapido;
    bDer.codo.rotation.x += ((mirarPizarra ? -0.1 : -0.7) - bDer.codo.rotation.x) * rapido;
    bIzq.hombro.rotation.z += (objetivos.iz - bIzq.hombro.rotation.z) * rapido;
    bIzq.hombro.rotation.x += (objetivos.ix - bIzq.hombro.rotation.x) * rapido;
    bIzq.codo.rotation.x += ((mirarPizarra ? 0 : -0.8) - bIzq.codo.rotation.x) * rapido;
    lider.pivote.rotation.y += ((mirarPizarra ? 0.55 : 0.1) - lider.pivote.rotation.y) * rapido;
    lider.pivote.rotation.x = -0.05 + Math.sin(t * 2) * 0.03 * mov;
    lider.cuerpo.scale.y = 1 + Math.sin(t * 1.6) * 0.006 * mov;

    // Equipo: teclean y asienten
    devs.forEach((d, i) => {
      const [a, b] = d.brazos;
      a.hombro.rotation.set(-0.75 + Math.sin(t * 13 + i) * 0.04 * mov, 0, -0.15);
      b.hombro.rotation.set(-0.75 + Math.sin(t * 15 + i * 2) * 0.04 * mov, 0, 0.15);
      a.codo.rotation.x = b.codo.rotation.x = -0.9;
      const asiente = !mirarPizarra && fase < 6.5 ? Math.max(0, Math.sin(t * 5 + i)) * 0.18 : 0;
      d.pivote.rotation.set(-0.1 + asiente * mov, 0, 0);
    });

    // "✓ listo" aparece sobre un integrante cada pocos segundos
    if (t > proximoVisto) { quien = (quien + 1) % devs.length; vistoT = 0; proximoVisto = t + 3; }
    vistoT += dt;
    const pop = vistoT < 1.6 ? Math.min(1, vistoT * 5) * (vistoT > 1.3 ? (1.6 - vistoT) / 0.3 : 1) : 0;
    visto.visible = pop > 0.01;
    visto.position.copy(devs[quien].grupo.position).add(new THREE.Vector3(0, 1.45 + pop * 0.15, 0));
    visto.material.opacity = pop;
  };
}

// ---------- Escena B: sosteniendo la terminal ----------
function escenaSosteniendo(e) {
  const { escena, camara } = e;
  lucesBase(escena);
  const yo = crearPersonaje();
  escena.add(yo.grupo);
  const [bIzq, bDer] = yo.brazos;
  const terminal = e.el.closest('.proyecto').querySelector('.terminal');
  const gota = textoSprite('💧', { fondo: 'rgba(0,0,0,0)', ancho: 96, alto: 96, fuente: '64px sans-serif' });
  gota.scale.setScalar(0.38);
  yo.cabeza.add(gota);

  // El borde superior del recuadro coincide con la base de la terminal: ahí van las manos
  const ALTO_MANOS = 2.06;
  e.encuadrar = (aspecto) => {
    camara.fov = 30;
    const tan = Math.tan(THREE.MathUtils.degToRad(15));
    const altoVisible = 4.6; // de las manos hacia abajo
    const d = Math.max(altoVisible / 2 / tan, 3.2 / (tan * aspecto));
    camara.position.set(0, ALTO_MANOS - tan * d, d);
    camara.lookAt(0, ALTO_MANOS - tan * d, 0);   // cámara recta: el borde superior = ALTO_MANOS
    e.pxPorUnidad = () => e.el.clientHeight / (2 * d * tan);
  };
  const objetivo = new THREE.Vector3();
  const polo = [new THREE.Vector3(-1, -0.3, -0.4), new THREE.Vector3(1, -0.3, -0.4)];
  let gotaT = 0;
  e.actualizar = (dt, t) => {
    const mov = reducirMovimiento ? 0 : 1;
    // El "peso" de la terminal: se balancea y a veces hace fuerza
    const esfuerzo = Math.max(0, Math.sin(t * 0.9)) ** 6;
    const bob = (Math.sin(t * 2.2) * 0.05 - esfuerzo * 0.08) * mov;
    yo.grupo.position.y = bob - 0.12;
    yo.grupo.rotation.z = Math.sin(t * 1.3) * 0.025 * mov;
    // hombros encogidos para alcanzar
    bIzq.hombro.position.y = bDer.hombro.position.y = 0.2;
    yo.cuerpo.updateMatrixWorld();
    [bIzq, bDer].forEach((b, i) => {
      objetivo.set((i ? 1 : -1) * 1.08, ALTO_MANOS - 0.06 + bob * 0.4, 0.2);
      yo.cuerpo.worldToLocal(objetivo);
      alcanzar(b, objetivo, polo[i]);
    });
    yo.pivote.rotation.set(Math.sin(t * 0.5) > 0.3 ? -0.35 : 0.05, Math.sin(t * 0.7) * 0.25 * mov, Math.sin(t * 1.3) * 0.05 * mov);
    gotaT = esfuerzo > 0.4 ? Math.min(1, gotaT + dt * 3) : Math.max(0, gotaT - dt * 2);
    gota.visible = gotaT > 0.02;
    gota.material.opacity = gotaT;
    gota.position.set(0.62, 0.35 - (1 - gotaT) * 0.15, 0.35);
    // la terminal se mueve con las manos
    if (e.pxPorUnidad) terminal.style.transform = `translateY(${(-bob * 0.4 * e.pxPorUnidad()).toFixed(1)}px)`;
  };
}

// ---------- Escena C: celular gigante (app Android) ----------
function escenaCelular(e) {
  const { escena } = e;
  lucesBase(escena);
  const yo = crearPersonaje();
  escena.add(yo.grupo);
  const [bIzq, bDer] = yo.brazos;

  // Celular
  const W = 300, H = 600;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const texPantalla = new THREE.CanvasTexture(c); texPantalla.colorSpace = THREE.SRGBColorSpace;
  const celular = new THREE.Group();
  celular.add(caja(1.5, 2.95, 0.14, mat('#0c1222', { roughness: 0.3 }), 0, 0, 0));
  const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 2.72), new THREE.MeshBasicMaterial({ map: texPantalla, toneMapped: false }));
  pantalla.position.z = 0.075;
  celular.add(pantalla);
  celular.scale.setScalar(0.82);
  celular.position.set(1.3, 0.35, 1.3);
  celular.rotation.set(-0.12, -0.38, 0.06);
  escena.add(celular);

  // Base de datos flotante (SQLite)
  const bd = new THREE.Group();
  [0, 0.32, 0.64].forEach((y) => {
    const disco = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 32), mat(COLORES.azul, { roughness: 0.4 }));
    disco.position.y = y; bd.add(disco);
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 8, 32), mat(COLORES.beige));
    aro.rotation.x = Math.PI / 2; aro.position.y = y + 0.14; bd.add(aro);
  });
  bd.position.set(-2.35, 0.3, 0.4);
  escena.add(bd);
  const mas1 = textoSprite('+1 SQLite', { fuente: '700 30px Inter, sans-serif', ancho: 256, alto: 72, color: COLORES.beige, fondo: COLORES.cafe });
  mas1.scale.set(1.0, 0.28, 1);
  escena.add(mas1);

  const nombres = [['Ana', 'Pérez'], ['Luis', 'Mora'], ['Sofía', 'Vera'], ['Diego', 'Ríos'], ['Carla', 'León']];
  const estado = { paso: 0, registros: [], escrito: '', boton: false };
  function dibujar() {
    g.fillStyle = '#f6efe7'; g.fillRect(0, 0, W, H);
    g.fillStyle = COLORES.azul; g.fillRect(0, 0, W, 64);
    g.fillStyle = COLORES.beige; g.font = '700 20px Inter, sans-serif'; g.fillText('Registro de Personas', 18, 41);
    const [n, a] = nombres[estado.registros.length % nombres.length];
    [['Nombre', estado.paso >= 1 ? n : ''], ['Apellido', estado.paso >= 2 ? a : '']].forEach(([lab, val], i) => {
      const y = 86 + i * 62;
      g.fillStyle = '#fff'; g.strokeStyle = estado.paso === i + 1 ? COLORES.azul : '#d8cbbb'; g.lineWidth = 2;
      g.beginPath(); g.roundRect(18, y, W - 36, 48, 10); g.fill(); g.stroke();
      g.fillStyle = '#8a8a99'; g.font = '500 12px Inter, sans-serif'; g.fillText(lab, 30, y + 17);
      g.fillStyle = '#2a2f45'; g.font = '600 17px Inter, sans-serif'; g.fillText(val, 30, y + 38);
    });
    g.fillStyle = estado.boton ? COLORES.cafe : COLORES.azul;
    g.beginPath(); g.roundRect(18, 222, W - 36, 46, 23); g.fill();
    g.fillStyle = COLORES.beige; g.font = '700 17px Inter, sans-serif'; g.textAlign = 'center'; g.fillText('Guardar', W / 2, 251); g.textAlign = 'left';
    g.fillStyle = COLORES.azul; g.font = '700 15px Inter, sans-serif'; g.fillText('Listado', 18, 304);
    estado.registros.slice(-6).forEach(([rn, ra], i) => {
      const y = 316 + i * 42;
      g.fillStyle = i % 2 ? '#efe5da' : '#fff'; g.fillRect(18, y, W - 36, 40);
      g.fillStyle = '#2a2f45'; g.font = '500 15px Inter, sans-serif'; g.fillText(`${rn} ${ra}`, 30, y + 26);
      g.fillStyle = '#8a8a99'; g.fillText(`#${estado.registros.indexOf(estado.registros.slice(-6)[i]) + 1}`, W - 62, y + 26);
    });
    texPantalla.needsUpdate = true;
  }
  dibujar();
  // puntos del celular donde toca el dedo (coordenadas locales del celular)
  const aLocal = (px, py) => new THREE.Vector3((px / W - 0.5) * 1.36, (0.5 - py / H) * 2.72, 0.1);
  const TOQUES = [aLocal(150, 110), aLocal(150, 172), aLocal(150, 245)];

  e.encuadrar = () => encuadrarCaja(e.camara, new THREE.Vector3(-3.3, -2.5), new THREE.Vector3(3.3, 2.8), 0.1);
  const objetivo = new THREE.Vector3();
  const poloIzq = new THREE.Vector3(-1, -0.5, -0.6), poloDer = new THREE.Vector3(1, -0.6, -0.5);
  let reloj = 0, pulso = 0, masT = 9;
  e.actualizar = (dt, t) => {
    const mov = reducirMovimiento ? 0 : 1;
    reloj += dt;
    if (reloj > 1.3) { // siguiente toque
      reloj = 0;
      estado.boton = false;
      if (estado.paso < 3) estado.paso++;
      else {
        estado.registros.push(nombres[estado.registros.length % nombres.length]);
        if (estado.registros.length > 12) estado.registros = [];
        estado.paso = 0; estado.boton = true; pulso = 1; masT = 0;
      }
      dibujar();
    }
    celular.position.y = 0.35 + Math.sin(t * 1.5) * 0.04 * mov;
    celular.updateMatrixWorld();
    yo.cuerpo.updateMatrixWorld();
    // mano izquierda sostiene el celular por el costado
    objetivo.set(0.8, -0.55, 0.05).applyMatrix4(celular.matrixWorld);
    yo.cuerpo.worldToLocal(objetivo);
    alcanzar(bDer, objetivo, poloDer); // (bDer queda del lado del celular)
    // mano derecha toca la pantalla: se acerca y presiona
    const destino = TOQUES[Math.min(estado.paso, 2)];
    const presion = Math.max(0, Math.sin(Math.min(1, reloj / 0.5) * Math.PI));
    objetivo.copy(destino).add(new THREE.Vector3(0, -0.15, 0.32 - presion * 0.26)).applyMatrix4(celular.matrixWorld);
    yo.cuerpo.worldToLocal(objetivo);
    alcanzar(bIzq, objetivo, poloIzq);
    yo.pivote.rotation.set(0.28, 0.45, -0.05);
    yo.ojos.forEach((o) => o.rotation.set(0.15, 0.3, 0));
    yo.cuerpo.scale.y = 1 + Math.sin(t * 1.6) * 0.006 * mov;
    // la base de datos "late" al guardar
    pulso = Math.max(0, pulso - dt * 2);
    bd.scale.setScalar(1 + pulso * 0.15);
    bd.rotation.y += dt * 0.6 * mov;
    masT += dt;
    mas1.visible = masT < 1.2;
    mas1.position.set(-2.35, 1.5 + masT * 0.6, 0.4);
    mas1.material.opacity = Math.max(0, 1 - masT / 1.2);
  };
}

// ---------- Escena D: mago Prolog contra un slime ----------
function escenaMago(e) {
  const { escena } = e;
  lucesBase(escena, 0.9);
  const yo = crearPersonaje();
  yo.grupo.rotation.y = 0.55;
  escena.add(yo.grupo);
  escena.add(sombra(2.2, 1.4, 0, -3.46, 0));

  // Sombrero de mago
  const sombrero = new THREE.Group();
  const azulMago = mat(COLORES.azul, { roughness: 0.6 });
  const ala = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.02, 0.07, 40), azulMago);
  const cono = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.5, 40), azulMago);
  cono.position.set(0.08, 0.78, -0.05); cono.rotation.z = -0.22;
  const cinta = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.62, 0.14, 40), mat(COLORES.cafe));
  cinta.position.y = 0.1;
  sombrero.add(ala, cono, cinta);
  for (let i = 0; i < 6; i++) {
    const estrella = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: COLORES.beige }));
    const a = i * 1.1;
    estrella.position.set(Math.cos(a) * 0.38, 0.35 + i * 0.16, Math.sin(a) * 0.38 + 0.1);
    sombrero.add(estrella);
  }
  sombrero.position.set(0, 0.62, -0.02);
  sombrero.rotation.x = -0.12;
  yo.cabeza.add(sombrero);

  // Báculo con orbe de luz
  const baculo = new THREE.Group();
  const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 12), mat('#6a4a3a', { roughness: 0.7 }));
  baculo.add(palo);
  const orbe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff3e2', toneMapped: false }));
  orbe.position.y = 2.25;
  baculo.add(orbe);
  const luzOrbe = new THREE.PointLight('#ffe2c4', 4, 6, 2);
  luzOrbe.position.y = 2.25;
  baculo.add(luzOrbe);
  escena.add(baculo);

  // Slime
  const slime = new THREE.Group();
  const cuerpoSlime = new THREE.Mesh(new THREE.SphereGeometry(0.8, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ color: '#4c7ad1', roughness: 0.15, transmission: 0.2, thickness: 0.5, clearcoat: 1 }));
  slime.add(cuerpoSlime);
  [-0.25, 0.25].forEach((x) => {
    const ojo = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    ojo.position.set(x, 0.42, 0.62); slime.add(ojo);
    const pupila = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: '#0c1222' }));
    pupila.position.set(x - 0.03, 0.42, 0.7); slime.add(pupila);
  });
  slime.position.set(3.4, -3.46, 0.6);
  slime.rotation.y = -0.7;
  escena.add(slime);
  escena.add(sombra(2.0, 1.2, 3.4, -3.45, 0.6));

  // Hechizo (bola de luz) y textos flotantes
  const hechizo = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffe2c4', toneMapped: false }));
  escena.add(hechizo);
  const dano = textoSprite('-10 veneno', { fuente: '700 34px Inter, sans-serif', ancho: 320, alto: 80, color: '#fff', fondo: '#b4584a' });
  dano.scale.set(1.3, 0.32, 1);
  escena.add(dano);
  const CONSULTAS = [
    ["?- tiene('Jorge', arma(N, D, E)).", "N = 'Hacha de Veneno', D = 10."],
    ["?- personaje('Jorge', Nivel, _).", 'Nivel = 9.'],
    ['?- mision(m3, Nombre, _, XP).', "Nombre = 'Torre Arcana', XP = 200."],
  ];
  const consulta = textoSprite(CONSULTAS[0][0], { ancho: 1024, alto: 110, fuente: '700 44px "Courier New", monospace' });
  consulta.scale.set(6.6, 0.71, 1);
  consulta.position.set(1.1, 3.2, 0);
  escena.add(consulta);

  e.encuadrar = () => encuadrarCaja(e.camara, new THREE.Vector3(-2.6, -3.9), new THREE.Vector3(5.0, 3.7), 0.1);
  const [bIzq] = yo.brazos;
  const objetivo = new THREE.Vector3();
  const polo = new THREE.Vector3(-1, -0.4, -0.6);
  let indice = 0, mostrada = -1;
  e.actualizar = (dt, t) => {
    const mov = reducirMovimiento ? 0 : 1;
    const ciclo = t % 4.2;                 // 0-1.2 prepara · 1.2-1.9 lanza · luego impacto
    const lanza = ciclo > 1.0 && ciclo < 1.5 ? Math.sin(((ciclo - 1.0) / 0.5) * Math.PI) : 0;
    // Báculo: se levanta al preparar el hechizo
    const sube = ciclo < 1.0 ? Math.sin((ciclo / 1.0) * Math.PI / 2) : Math.max(0, 1 - (ciclo - 1.0) / 0.8);
    baculo.position.set(-1.15 + lanza * 0.3, -1.0 + sube * 0.45, 0.75 + lanza * 0.25);
    baculo.rotation.z = -0.12 - lanza * 0.5;
    baculo.rotation.x = 0.1;
    baculo.updateMatrixWorld();
    yo.cuerpo.updateMatrixWorld();
    objetivo.set(0, 0.25, 0).applyMatrix4(baculo.matrixWorld);
    yo.cuerpo.worldToLocal(objetivo);
    alcanzar(bIzq, objetivo, polo);
    const [, bDer] = yo.brazos;
    bDer.hombro.rotation.set(-0.3 - lanza * 0.6, 0, 0.35 + lanza * 0.4);
    bDer.codo.rotation.x = -0.6;
    yo.pivote.rotation.set(0.05, 0.35, 0);
    orbe.scale.setScalar(1 + sube * 0.5 + Math.sin(t * 8) * 0.08 * mov);
    luzOrbe.intensity = 3 + sube * 6;
    // Proyectil
    const vuelo = limitar((ciclo - 1.25) / 0.7, 0, 1);
    hechizo.visible = vuelo > 0 && vuelo < 1;
    if (hechizo.visible) {
      const desde = orbe.getWorldPosition(new THREE.Vector3());
      const hasta = slime.position.clone().add(new THREE.Vector3(0, 0.5, 0));
      hechizo.position.lerpVectors(desde, hasta, vuelo);
      hechizo.position.y += Math.sin(vuelo * Math.PI) * 0.8;
    }
    // Slime: rebota; se aplasta al recibir el golpe
    const golpe = limitar(1 - Math.abs(ciclo - 2.0) / 0.35, 0, 1);
    const salto = Math.abs(Math.sin(t * 3.2)) * (1 - golpe);
    slime.position.y = -3.46 + salto * 0.35 * mov;
    slime.scale.set(1 + golpe * 0.35 + (1 - salto) * 0.08, 1 - golpe * 0.4 + salto * 0.1, 1 + golpe * 0.35);
    cuerpoSlime.material.emissive.setRGB(golpe * 0.6, golpe * 0.2, golpe * 0.1);
    const subir = limitar((ciclo - 1.95) / 1.2, 0, 1);
    dano.visible = subir > 0 && subir < 1;
    dano.position.set(3.4, -1.9 + subir * 0.9, 0.8);
    dano.material.opacity = 1 - subir;
    // Consulta y respuesta de Prolog alternan
    const linea = ciclo < 2.0 ? 0 : 1;
    if (ciclo < dt) indice = (indice + 1) % CONSULTAS.length;
    const clave = indice * 2 + linea;
    if (clave !== mostrada) { consulta.dibujar(CONSULTAS[indice][linea]); mostrada = clave; }
    yo.cuerpo.scale.y = 1 + Math.sin(t * 1.6) * 0.006 * mov;
  };
}

const CONSTRUCTORES = { equipo: escenaEquipo, sosteniendo: escenaSosteniendo, celular: escenaCelular, mago: escenaMago };

// ---------- Renderizador compartido ----------
const lienzo = seccion.querySelector('.pr-lienzo');
let renderizador = null;
const escenas = [];
const reloj = new THREE.Timer();

const pendientes = [...seccion.querySelectorAll('.pr-escena')];
function prepararRenderizador() {
  if (renderizador) return;
  renderizador = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  renderizador.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderizador.outputColorSpace = THREE.SRGBColorSpace;
  renderizador.toneMapping = THREE.ACESFilmicToneMapping;
  renderizador.setClearColor(0x000000, 0);
  requestAnimationFrame(bucle);
}
// Construye UNA escena (así el trabajo se reparte y la página no se traba)
function construirUna() {
  const el = pendientes.shift();
  if (!el) return false;
  const e = { el, escena: new THREE.Scene(), camara: new THREE.PerspectiveCamera(30, 1.6, 0.1, 100), aspecto: 0, actualizar() {}, encuadrar() {} };
  CONSTRUCTORES[el.dataset.escena](e);
  e.encuadrar(1.6);
  renderizador.compile(e.escena, e.camara);
  escenas.push(e);
  return true;
}
function iniciarTodo() { prepararRenderizador(); while (construirUna()); }
const enTiempoLibre = window.requestIdleCallback || ((f) => setTimeout(() => f({ timeRemaining: () => 50 }), 3500));
function iniciarPocoAPoco(plazo) {
  prepararRenderizador();
  if (plazo.timeRemaining() > 10) construirUna();
  if (pendientes.length) enTiempoLibre(iniciarPocoAPoco, { timeout: 12000 });
}

let anchoPrevio = 0, altoPrevio = 0;
function bucle() {
  requestAnimationFrame(bucle);
  reloj.update();
  if (!seccion.classList.contains('abierta')) return;
  const dt = Math.min(reloj.getDelta(), 0.05), t = reloj.getElapsed();
  const W = lienzo.clientWidth, H = lienzo.clientHeight;
  if (W !== anchoPrevio || H !== altoPrevio) { renderizador.setSize(W, H, false); anchoPrevio = W; altoPrevio = H; }
  renderizador.setScissorTest(false);
  renderizador.clear();
  renderizador.setScissorTest(true);
  for (const e of escenas) {
    const r = e.el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > H || r.width < 2 || r.height < 2) continue;
    const aspecto = r.width / r.height;
    if (Math.abs(aspecto - e.aspecto) > 0.001) {
      e.camara.aspect = aspecto; e.aspecto = aspecto;
      e.encuadrar(aspecto);
      e.camara.updateProjectionMatrix();
    }
    e.actualizar(dt, t);
    const y = H - r.bottom;
    renderizador.setViewport(r.left, y, r.width, r.height);
    renderizador.setScissor(r.left, y, r.width, r.height);
    renderizador.render(e.escena, e.camara);
  }
}

// Se crean en tiempo libre o al abrir la sección
new MutationObserver(() => {
  if (seccion.classList.contains('abierta')) { iniciarTodo(); seccion.scrollTop = 0; }
}).observe(seccion, { attributes: true, attributeFilter: ['class'] });
if (seccion.classList.contains('abierta')) iniciarTodo();
else enTiempoLibre(iniciarPocoAPoco, { timeout: 12000 });

// Tarjetas que aparecen al hacer scroll
const revelar = new IntersectionObserver((entradas) => {
  entradas.forEach((en) => { if (en.isIntersecting) en.target.classList.add('visible'); });
}, { root: seccion, threshold: 0.12 });
seccion.querySelectorAll('.revelar').forEach((el) => revelar.observe(el));
