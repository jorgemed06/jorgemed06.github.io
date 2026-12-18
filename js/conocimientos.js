// ==========================================================
//  SECCIÓN "CONOCIMIENTOS"
//   - Animación: mi avatar recibe clases de AWS Academy, termina el curso
//     y gana la insignia; la insignia vuela a la "vitrina" de la derecha.
//   - Tarjetas con las insignias reales (verificables en Credly).
// ==========================================================
import * as THREE from 'three';
import { crearPersonaje, COLORES } from './personaje.js';
import { mat, caja, sombra, crearVista, iniciarSeccion, alcanzar, vestir } from './vista3d.js';

const seccion = document.getElementById('conocimientos');
const reducirMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const estadoHTML = seccion.querySelector('.cn-estado');
const estadoTexto = seccion.querySelector('.cn-estado-texto');
const ranuras = [...seccion.querySelectorAll('.cn-ranura')];

const PISO = -3.47;
const SENTADO_Y = -0.61;

// Cursos en orden de obtención (1 dic 2026 y 14 dic 2026)
const CURSOS = [
  {
    id: 'data', nombre: 'Data Engineering', horas: 40, imagen: 'img/insignias/aws-data-engineering.png',
    temas: ['Introducción', 'Pipeline de datos', 'Data lake y data warehouse', 'Batch y streaming'],
  },
  {
    id: 'cloud', nombre: 'Cloud Architecting', horas: 60, imagen: 'img/insignias/aws-cloud-architecting.png',
    temas: ['Introducción', 'Arquitectura en la nube', 'Well-Architected Framework', 'Alta disponibilidad'],
  },
];

// Línea de tiempo de cada curso (segundos)
const T = {
  clase: 1.0,       // empieza la clase (antes: portada del curso)
  completado: 8.4,  // "¡Curso completado!"
  vuela: 9.6,       // la insignia sale de la pizarra
  muestra: 11.0,    // la sostiene y la muestra
  guarda: 13.8,     // la insignia vuela a la vitrina
  sienta: 14.7,     // vuelve a sentarse
  total: 16.2,
};

const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suavizar = (x) => x * x * (3 - 2 * x);
const tramo = (u, a, b) => limitar((u - a) / (b - a));
const anguloEntre = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

// ---------------------------------------------------------- pizarra digital
function crearPizarra() {
  const W = 1280, H = 720;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const textura = new THREE.CanvasTexture(c);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 4;

  const beige = COLORES.beige, cafe = '#c49a82', azulClaro = '#6f95ec';
  const caja2d = (x, y, w, h, r, relleno, borde) => {
    g.beginPath(); g.roundRect(x, y, w, h, r);
    if (relleno) { g.fillStyle = relleno; g.fill(); }
    if (borde) { g.strokeStyle = borde; g.lineWidth = 3; g.stroke(); }
  };
  const texto = (t, x, y, fuente, color, alinear = 'center') => {
    g.font = fuente; g.fillStyle = color; g.textAlign = alinear; g.textBaseline = 'middle'; g.fillText(t, x, y);
  };
  const flecha = (x1, y1, x2, y2, color = 'rgba(243,227,212,0.55)') => {
    g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 4;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    const a = Math.atan2(y2 - y1, x2 - x1);
    g.beginPath(); g.moveTo(x2, y2);
    g.lineTo(x2 - 16 * Math.cos(a - 0.45), y2 - 16 * Math.sin(a - 0.45));
    g.lineTo(x2 - 16 * Math.cos(a + 0.45), y2 - 16 * Math.sin(a + 0.45));
    g.fill();
  };
  const punto = (x, y, r, color) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = color; g.fill(); };
  const nube = (x, y, s, color) => {
    g.fillStyle = color; g.beginPath();
    g.arc(x - 40 * s, y + 8 * s, 34 * s, 0, Math.PI * 2);
    g.arc(x, y - 14 * s, 48 * s, 0, Math.PI * 2);
    g.arc(x + 46 * s, y + 6 * s, 36 * s, 0, Math.PI * 2);
    g.fill(); g.fillRect(x - 40 * s, y + 6 * s, 86 * s, 36 * s);
  };
  const servidor = (x, y, etiqueta, color = azulClaro) => {
    caja2d(x - 62, y - 46, 124, 92, 14, 'rgba(111,149,236,0.16)', color);
    for (let i = 0; i < 3; i++) { g.fillStyle = color; g.fillRect(x - 40, y - 28 + i * 20, 52, 6); punto(x + 30, y - 25 + i * 20, 5, i === 0 ? '#9ee6b8' : color); }
    texto(etiqueta, x, y + 70, '600 24px Inter, sans-serif', beige);
  };
  const cilindro = (x, y, w, h, color, etiqueta) => {
    g.fillStyle = 'rgba(196,154,130,0.2)'; g.strokeStyle = color; g.lineWidth = 3;
    g.beginPath(); g.ellipse(x, y + h, w / 2, 14, 0, 0, Math.PI); g.lineTo(x - w / 2, y); g.ellipse(x, y, w / 2, 14, 0, Math.PI, 0, true); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(x, y, w / 2, 14, 0, 0, Math.PI * 2); g.stroke();
    if (etiqueta) texto(etiqueta, x, y + h + 44, '600 24px Inter, sans-serif', beige);
  };

  // Diapositivas de cada curso: (t = tiempo, para animar flujos de datos)
  const diapositivas = {
    data: [
      null,
      (t) => { // pipeline
        const pasos = ['Ingesta', 'Almacenamiento', 'Procesamiento', 'Análisis'];
        const x0 = 180, paso = 306, y = 390;
        g.strokeStyle = 'rgba(243,227,212,0.25)'; g.lineWidth = 4; g.setLineDash([10, 12]);
        g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + paso * 3, y); g.stroke(); g.setLineDash([]);
        for (let i = 0; i < 6; i++) { const k = ((t * 0.35 + i / 6) % 1); punto(x0 + k * paso * 3, y, 9, i % 2 ? cafe : azulClaro); }
        pasos.forEach((p, i) => {
          caja2d(x0 + i * paso - 112, y - 70, 224, 140, 20, '#0d2253', i % 2 ? cafe : azulClaro);
          texto(String(i + 1).padStart(2, '0'), x0 + i * paso, y - 26, '700 30px Syne, sans-serif', i % 2 ? cafe : azulClaro);
          texto(p, x0 + i * paso, y + 22, '600 26px Inter, sans-serif', beige);
        });
      },
      (t) => { // data lake -> warehouse
        g.fillStyle = 'rgba(111,149,236,0.22)'; g.strokeStyle = azulClaro; g.lineWidth = 3;
        g.beginPath(); g.ellipse(350, 420, 220, 90, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        for (let i = 0; i < 3; i++) {
          g.beginPath();
          for (let x = 200; x <= 500; x += 10) g.lineTo(x, 400 + i * 26 + Math.sin(x / 26 + t * 2 + i) * 6);
          g.strokeStyle = 'rgba(243,227,212,0.4)'; g.stroke();
        }
        texto('Data lake', 350, 560, '600 28px Inter, sans-serif', beige);
        texto('datos crudos', 350, 596, '400 22px Inter, sans-serif', 'rgba(243,227,212,0.6)');
        flecha(600, 410, 760, 410);
        texto('ETL', 680, 370, '700 26px Syne, sans-serif', cafe);
        [0, 1, 2].forEach((i) => cilindro(940, 280 + i * 70, 220, 56, cafe));
        texto('Data warehouse', 940, 560, '600 28px Inter, sans-serif', beige);
        texto('datos listos para analizar', 940, 596, '400 22px Inter, sans-serif', 'rgba(243,227,212,0.6)');
      },
      (t) => { // batch y streaming
        texto('Batch', 150, 310, '700 30px Syne, sans-serif', cafe, 'left');
        texto('Streaming', 150, 500, '700 30px Syne, sans-serif', azulClaro, 'left');
        g.fillStyle = 'rgba(243,227,212,0.08)'; g.fillRect(360, 270, 760, 80); g.fillRect(360, 460, 760, 80);
        const kb = (t * 0.25) % 1;
        for (let i = 0; i < 3; i++) caja2d(360 + ((kb + i / 3) % 1) * 680, 282, 80, 56, 10, cafe);
        for (let i = 0; i < 22; i++) punto(370 + ((t * 0.3 + i / 22) % 1) * 740, 500 + Math.sin(i * 1.7) * 18, 7, azulClaro);
        texto('lotes de datos cada cierto tiempo', 740, 390, '400 22px Inter, sans-serif', 'rgba(243,227,212,0.6)');
        texto('eventos en tiempo real', 740, 580, '400 22px Inter, sans-serif', 'rgba(243,227,212,0.6)');
      },
    ],
    cloud: [
      null,
      (t) => { // arquitectura
        texto('Usuarios', 150, 300, '600 24px Inter, sans-serif', beige);
        nube(150, 400, 0.9, 'rgba(243,227,212,0.85)');
        g.setLineDash([12, 10]); caja2d(300, 210, 880, 420, 24, 'rgba(111,149,236,0.06)', azulClaro); g.setLineDash([]);
        texto('VPC', 340, 245, '700 26px Syne, sans-serif', azulClaro, 'left');
        caja2d(330, 280, 400, 320, 16, 'rgba(158,230,184,0.06)', 'rgba(158,230,184,0.5)');
        caja2d(760, 280, 390, 320, 16, 'rgba(196,154,130,0.07)', 'rgba(196,154,130,0.55)');
        texto('Subred pública', 530, 310, '600 20px Inter, sans-serif', 'rgba(158,230,184,0.9)');
        texto('Subred privada', 955, 310, '600 20px Inter, sans-serif', cafe);
        caja2d(420, 370, 220, 70, 35, '#0d2253', '#9ee6b8');
        texto('Balanceador', 530, 405, '600 24px Inter, sans-serif', beige);
        servidor(860, 410, 'EC2'); servidor(1050, 410, 'EC2');
        cilindro(530, 495, 120, 34, cafe, 'Base de datos');
        flecha(215, 400, 410, 400);
        flecha(645, 395, 790, 395);
        const k = (t * 0.6) % 1; punto(215 + k * 190, 400, 8, cafe);
      },
      () => { // Well-Architected: 6 pilares
        const pilares = ['Operaciones', 'Seguridad', 'Fiabilidad', 'Rendimiento', 'Costos', 'Sostenibilidad'];
        g.fillStyle = cafe; g.beginPath(); g.moveTo(170, 300); g.lineTo(640, 205); g.lineTo(1110, 300); g.closePath(); g.fill();
        g.fillStyle = beige; g.fillRect(170, 300, 940, 16); g.fillRect(150, 590, 980, 20);
        pilares.forEach((p, i) => {
          const x = 235 + i * 162;
          g.fillStyle = 'rgba(243,227,212,0.14)'; g.fillRect(x - 34, 320, 68, 268);
          g.fillStyle = i % 2 ? 'rgba(111,149,236,0.5)' : 'rgba(196,154,130,0.5)'; g.fillRect(x - 34, 320, 12, 268);
          g.save(); g.translate(x, 454); g.rotate(-Math.PI / 2);
          texto(p, 0, 0, '600 24px Inter, sans-serif', beige); g.restore();
        });
      },
      (t) => { // alta disponibilidad
        ['Zona A', 'Zona B'].forEach((z, i) => {
          const x = 240 + i * 520;
          g.setLineDash([10, 10]); caja2d(x, 230, 420, 380, 22, 'rgba(111,149,236,0.06)', azulClaro); g.setLineDash([]);
          texto(z, x + 30, 266, '700 26px Syne, sans-serif', azulClaro, 'left');
          servidor(x + 120, 380, 'EC2');
          cilindro(x + 300, 340, 110, 60, cafe, i ? 'Réplica' : 'Principal');
        });
        g.strokeStyle = 'rgba(243,227,212,0.4)'; g.lineWidth = 4; g.setLineDash([8, 10]);
        g.beginPath(); g.moveTo(595, 380); g.lineTo(1005, 380); g.stroke(); g.setLineDash([]);
        punto(595 + ((t * 0.5) % 1) * 410, 380, 9, '#9ee6b8');
        texto('sincronización', 800, 350, '600 22px Inter, sans-serif', 'rgba(243,227,212,0.7)');
      },
    ],
  };

  function dibujar(curso, fase, tema, progreso, t, kCompletado) {
    const fondo = g.createLinearGradient(0, 0, W, H);
    fondo.addColorStop(0, '#0d2257'); fondo.addColorStop(1, '#06122f');
    g.fillStyle = fondo; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(243,227,212,0.05)';
    for (let x = 40; x < W; x += 48) for (let y = 120; y < H - 60; y += 48) g.fillRect(x, y, 3, 3);

    // Encabezado
    texto('AWS ACADEMY', 60, 64, '600 22px Inter, sans-serif', cafe, 'left');
    texto(curso.nombre, 60, 100, '700 30px Syne, sans-serif', beige, 'left');
    if (fase !== 'completado') texto(`Módulo ${tema + 1} / ${curso.temas.length}`, W - 60, 82, '600 24px Inter, sans-serif', 'rgba(243,227,212,0.75)', 'right');
    g.fillStyle = 'rgba(243,227,212,0.12)'; g.fillRect(60, 138, W - 120, 2);

    if (fase === 'completado') {
      const k = suavizar(limitar(kCompletado * 1.6));
      g.save(); g.translate(W / 2, 330);
      g.strokeStyle = '#9ee6b8'; g.lineWidth = 12; g.lineCap = 'round';
      g.beginPath(); g.arc(0, 0, 92, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); g.stroke();
      const kc = limitar((kCompletado - 0.4) * 2.5);
      if (kc > 0) {
        g.beginPath(); g.moveTo(-42, 2);
        const p1 = [-12, 32], p2 = [46, -30];
        if (kc < 0.4) g.lineTo(-42 + (p1[0] + 42) * kc / 0.4, 2 + (p1[1] - 2) * kc / 0.4);
        else { g.lineTo(...p1); const k2 = (kc - 0.4) / 0.6; g.lineTo(p1[0] + (p2[0] - p1[0]) * k2, p1[1] + (p2[1] - p1[1]) * k2); }
        g.stroke();
      }
      g.restore();
      texto('¡Curso completado!', W / 2, 500, '700 64px Syne, sans-serif', beige);
      texto(`${curso.horas} horas · Insignia desbloqueada`, W / 2, 568, '600 28px Inter, sans-serif', cafe);
    } else if (tema === 0) {
      nube(W / 2, 290, 1.4, 'rgba(111,149,236,0.35)');
      texto(curso.nombre, W / 2, 450, '700 82px Syne, sans-serif', beige);
      texto(fase === 'intro' ? 'Bienvenido al curso' : 'Introducción', W / 2, 525, '500 30px Inter, sans-serif', 'rgba(243,227,212,0.7)');
    } else {
      texto(curso.temas[tema], 60, 192, '700 40px Syne, sans-serif', beige, 'left');
      diapositivas[curso.id][tema](t);
    }

    // Barra de progreso del curso
    g.fillStyle = 'rgba(243,227,212,0.12)'; g.fillRect(60, H - 56, W - 260, 12);
    const gr = g.createLinearGradient(60, 0, W - 200, 0); gr.addColorStop(0, COLORES.cafe); gr.addColorStop(1, beige);
    g.fillStyle = gr; g.fillRect(60, H - 56, (W - 260) * progreso, 12);
    texto(`${Math.round(progreso * 100)}%`, W - 60, H - 50, '700 28px Syne, sans-serif', beige, 'right');
    textura.needsUpdate = true;
  }

  // Modelo 3D: pantalla interactiva sobre un soporte con ruedas
  const grupo = new THREE.Group();
  const ANCHO = 4.6, ALTO = ANCHO * H / W;
  const marco = mat('#141a26', { roughness: 0.35, metalness: 0.4 });
  grupo.add(caja(ANCHO + 0.22, ALTO + 0.22, 0.14, marco, 0, 0, -0.08));
  const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO, ALTO), new THREE.MeshBasicMaterial({ map: textura, toneMapped: false }));
  grupo.add(pantalla);
  const metal = mat('#2a3142', { roughness: 0.4, metalness: 0.6 });
  const yPata = (PISO + (-ALTO / 2)) / 2;
  [-1, 1].forEach((l) => {
    grupo.add(caja(0.12, -ALTO / 2 - PISO, 0.12, metal, l * ANCHO * 0.32, yPata - 0.0, -0.12));
    grupo.add(caja(0.14, 0.08, 1.4, metal, l * ANCHO * 0.32, PISO + 0.12, -0.12));
    [-0.6, 0.6].forEach((z) => {
      const rueda = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), mat('#0b0d12'));
      rueda.position.set(l * ANCHO * 0.32, PISO + 0.06, -0.12 + z);
      grupo.add(rueda);
    });
  });
  grupo.add(caja(ANCHO * 0.64 + 0.12, 0.1, 0.1, metal, 0, -ALTO / 2 - 0.35, -0.12));
  // resplandor de la pantalla
  const brillo = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO * 1.5, ALTO * 1.6), new THREE.MeshBasicMaterial({
    map: texturaHalo('rgba(111,149,236,0.55)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  brillo.position.z = -0.2;
  grupo.add(brillo);
  grupo.add(sombra(ANCHO * 1.1, 1.8, 0, PISO + 0.01, -0.1));
  return { grupo, dibujar, ANCHO, ALTO };
}

function texturaHalo(color) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------- pupitre y silla
function crearPupitre() {
  // El avatar mira hacia +Z; el pupitre queda delante. Los costados son paneles
  // de madera que tapan las piernas cuando está sentado.
  const grupo = new THREE.Group();
  const madera = mat('#7a5443', { roughness: 0.55 });
  const maderaClara = mat('#a87b62', { roughness: 0.5 });
  const metal = mat('#1d2433', { roughness: 0.35, metalness: 0.6 });
  const mesa = PISO + 1.95;
  grupo.add(caja(2.5, 0.12, 1.5, maderaClara, 0, mesa, 1.45));
  [-1, 1].forEach((l) => grupo.add(caja(0.1, mesa - PISO, 1.4, madera, l * 1.15, (mesa + PISO) / 2, 1.45)));
  grupo.add(caja(2.3, 1.0, 0.08, madera, 0, mesa - 0.56, 2.15));
  // Laptop
  const laptop = new THREE.Group();
  laptop.position.set(0.05, mesa + 0.07, 1.35);
  laptop.add(caja(1.1, 0.05, 0.75, metal, 0, 0, 0));
  const tapa = new THREE.Group(); tapa.position.set(0, 0.02, 0.36); tapa.rotation.x = -0.32;
  tapa.add(caja(1.1, 0.72, 0.04, metal, 0, 0.36, 0));
  const c = document.createElement('canvas'); c.width = 256; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#0b1530'; g.fillRect(0, 0, 256, 160);
  for (let i = 0; i < 9; i++) { g.fillStyle = i % 3 ? 'rgba(243,227,212,0.6)' : '#c49a82'; g.fillRect(16 + (i % 2) * 18, 14 + i * 15, 60 + ((i * 47) % 120), 6); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.62), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
  pantalla.position.set(0, 0.36, -0.025); pantalla.rotation.y = Math.PI;
  tapa.add(pantalla);
  laptop.add(tapa);
  grupo.add(laptop);
  // Cuaderno y lápiz
  grupo.add(caja(0.6, 0.03, 0.75, mat('#efe2d1', { roughness: 0.9 }), -0.85, mesa + 0.07, 1.3));
  const lapiz = caja(0.04, 0.04, 0.5, mat(COLORES.cafe), -0.7, mesa + 0.1, 1.25);
  lapiz.rotation.y = 0.5; grupo.add(lapiz);
  grupo.add(sombra(3.2, 2.4, 0, PISO + 0.01, 1.1));

  // Silla (se mueve hacia atrás cuando se levanta)
  const silla = new THREE.Group();
  const asiento = PISO + 1.05;
  silla.add(caja(1.35, 0.1, 1.2, madera, 0, asiento, 0));
  silla.add(caja(1.35, 1.1, 0.09, madera, 0, asiento + 0.75, -0.62));
  [[-0.58, -0.5], [0.58, -0.5], [-0.58, 0.5], [0.58, 0.5]].forEach(([x, z]) => silla.add(caja(0.07, asiento - PISO, 0.07, metal, x, (asiento + PISO) / 2, z)));
  silla.add(sombra(1.8, 1.6, 0, PISO + 0.012, 0));
  grupo.add(silla);
  return { grupo, silla, mesa };
}

// ---------------------------------------------------------- insignia 3D
function crearInsignia(texturas) {
  const grupo = new THREE.Group();
  const LADO = 1.75;
  const frente = new THREE.Mesh(new THREE.PlaneGeometry(LADO, LADO), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.05, toneMapped: false }));
  const dorso = new THREE.Mesh(new THREE.PlaneGeometry(LADO, LADO), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.05, toneMapped: false, color: '#b9b2aa' }));
  dorso.rotation.y = Math.PI;
  frente.position.z = 0.012; dorso.position.z = -0.012;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaHalo('rgba(243,227,212,0.85)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  halo.scale.setScalar(LADO * 2.4);
  grupo.add(halo, frente, dorso);
  grupo.visible = false;
  return {
    grupo, halo, LADO,
    usar(i) { frente.material.map = texturas[i]; dorso.material.map = texturas[i]; frente.material.needsUpdate = dorso.material.needsUpdate = true; },
  };
}

// Chispas que salen al obtener la insignia
function crearChispas() {
  const N = 90;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = [];
  const paleta = [new THREE.Color('#F3E3D4'), new THREE.Color('#e0a882'), new THREE.Color('#9fb5ff'), new THREE.Color('#ffd98a')];
  for (let i = 0; i < N; i++) { const c = paleta[i % paleta.length]; col.set([c.r, c.g, c.b], i * 3); vel.push(new THREE.Vector3()); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const material = new THREE.PointsMaterial({ size: 0.13, map: texturaHalo('rgba(255,255,255,1)'), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 });
  const puntos = new THREE.Points(geo, material);
  puntos.frustumCulled = false;
  let vida = 0;
  return {
    puntos,
    lanzar(origen) {
      for (let i = 0; i < N; i++) {
        pos.set([origen.x, origen.y, origen.z], i * 3);
        const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI - Math.PI / 2, v = 2 + Math.random() * 3.2;
        vel[i].set(Math.cos(a) * Math.cos(b) * v, Math.sin(b) * v + 2.2, Math.sin(a) * Math.cos(b) * v * 0.6);
      }
      vida = 1;
    },
    actualizar(dt) {
      if (vida <= 0) { material.opacity = 0; return; }
      vida = Math.max(0, vida - dt / 1.8);
      for (let i = 0; i < N; i++) {
        vel[i].y -= 5.5 * dt; vel[i].multiplyScalar(1 - dt * 0.8);
        pos[i * 3] += vel[i].x * dt; pos[i * 3 + 1] += vel[i].y * dt; pos[i * 3 + 2] += vel[i].z * dt;
      }
      geo.attributes.position.needsUpdate = true;
      material.opacity = Math.min(1, vida * 2.5);
    },
  };
}

// Gafas para la profesora / el profesor
function ponerGafas(p) {
  const montura = new THREE.MeshStandardMaterial({ color: '#1a1412', roughness: 0.3, metalness: 0.3 });
  p.ojos.forEach((ojo) => {
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 8, 32), montura);
    aro.position.copy(ojo.position); aro.position.z += 0.1;
    p.cabeza.add(aro);
  });
  const puente = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8), montura);
  puente.rotation.z = Math.PI / 2;
  puente.position.set(0, p.ojos[0].position.y + 0.02, p.ojos[0].position.z + 0.13);
  p.cabeza.add(puente);
}

// ---------------------------------------------------------- escena
function escenaClase(v) {
  const { escena, camara } = v;
  camara.fov = 30;
  escena.add(new THREE.HemisphereLight('#F3E3D4', '#0B2E74', 0.85));
  const llave = new THREE.DirectionalLight('#ffe8d2', 1.6);
  llave.position.set(4, 6, 7);
  escena.add(llave);
  const contraAzul = new THREE.DirectionalLight('#7f9ee8', 1.5);
  contraAzul.position.set(-6, 3, -3);
  escena.add(contraAzul);
  const contraCafe = new THREE.DirectionalLight('#e0a882', 1.0);
  contraCafe.position.set(6, 2, -4);
  escena.add(contraCafe);

  // Piso: un círculo suave para apoyar la escena
  const piso = new THREE.Mesh(new THREE.CircleGeometry(7.5, 64), new THREE.MeshBasicMaterial({
    map: texturaHalo('rgba(145,104,85,0.45)'), transparent: true, depthWrite: false,
  }));
  piso.rotation.x = -Math.PI / 2; piso.position.set(-0.6, PISO, -0.4);
  escena.add(piso);

  // Pizarra digital (izquierda, mirando hacia la derecha/cámara)
  const pizarra = crearPizarra();
  pizarra.grupo.position.set(-3.9, 0.55, -1.9);
  pizarra.grupo.rotation.y = 0.55;
  escena.add(pizarra.grupo);

  // Profesor(a), al lado derecho de la pizarra
  const profe = vestir(crearPersonaje(), { camisa: '#24467f', pantalon: '#2b3140', pelo: '#77706b', piel: '#c48964' });
  ponerGafas(profe);
  profe.grupo.position.set(-0.9, 0, -2.2);
  profe.grupo.scale.setScalar(1.03);
  escena.add(profe.grupo);
  escena.add(sombra(2.4, 1.6, -0.9, PISO + 0.015, -2.1));
  const puntero = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 1.3, 8), mat('#d9cbb8', { roughness: 0.4 }));
  puntero.position.y = -0.98 - 0.55;
  profe.brazos[0].codo.add(puntero);

  // Yo, sentado en el pupitre (derecha), mirando la pizarra
  const yo = crearPersonaje();
  const pupitre = crearPupitre();
  const lugar = new THREE.Vector3(2.9, 0, -0.4);
  const dePie = lugar.clone().add(new THREE.Vector3(-0.15, 0, 1.4));
  const yawClase = -1.5;
  pupitre.grupo.position.copy(lugar);
  pupitre.grupo.rotation.y = yawClase;
  escena.add(pupitre.grupo, yo.grupo);

  // Insignia + chispas
  const cargador = new THREE.TextureLoader();
  const texturas = CURSOS.map((c) => {
    const t = cargador.load(c.imagen); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  });
  const insignia = crearInsignia(texturas);
  const chispas = crearChispas();
  escena.add(insignia.grupo, chispas.puntos);

  // Encuadre (en celular la cámara se acerca y se centra más en mí)
  let movil = false;
  v.encuadrar = (aspecto) => {
    movil = aspecto < 1;
    const tan = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
    const altoVisible = movil ? 7.0 : 7.6, anchoVisible = movil ? 9.0 : 12.0;
    const lejos = Math.max(altoVisible / 2 / tan, anchoVisible / 2 / (tan * aspecto));
    const centro = movil ? new THREE.Vector3(-0.3, -0.5, -0.4) : new THREE.Vector3(-0.7, -0.45, -0.6);
    camara.position.set(centro.x + 0.9, centro.y + lejos * 0.16, centro.z + lejos);
    camara.lookAt(centro);
  };

  // ------------------------------------------------ estado
  let tc = 0, cursoPrevio = -1, ultimoDibujo = -1, ultimoEstado = '', chispasLanzadas = -1, guardadaEn = -1;
  let proximoParpadeo = 2, parpadeo = 0;
  v.alAbrir = () => {
    tc = reducirMovimiento ? T.muestra + 1.2 : 0;
    cursoPrevio = -1; chispasLanzadas = -1; guardadaEn = -1;
    ranuras.forEach((r) => r.classList.toggle('obtenida', reducirMovimiento));
  };
  if (reducirMovimiento) v.alAbrir();

  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), cabezaMundo = new THREE.Vector3();
  const origenInsignia = new THREE.Vector3(), manoInsignia = new THREE.Vector3(), destinoInsignia = new THREE.Vector3();
  const qA = [new THREE.Quaternion(), new THREE.Quaternion()];
  const poloIzq = new THREE.Vector3(-1, 0.1, -0.3), poloDer = new THREE.Vector3(1, 0.1, -0.3);
  const poloPuntero = new THREE.Vector3(-0.6, -0.8, 0.2);
  const vista = { giro: 0, incl: 0 }, vistaProfe = { giro: 0, incl: 0 };

  function mirar(p, est, objetivo, dt, limGiro = 0.9) {
    p.cabeza.getWorldPosition(cabezaMundo);
    tmp2.copy(objetivo).sub(cabezaMundo);
    const yaw = p.grupo.rotation.y + p.cuerpo.rotation.y;
    const giro = limitar(anguloEntre(0, Math.atan2(tmp2.x, tmp2.z) - yaw, 1), -limGiro, limGiro);
    const incl = limitar(-Math.atan2(tmp2.y, Math.hypot(tmp2.x, tmp2.z)), -0.4, 0.45);
    const k = 1 - Math.exp(-dt * 5);
    est.giro += (giro - est.giro) * k; est.incl += (incl - est.incl) * k;
    p.pivote.rotation.set(est.incl, est.giro, -est.giro * 0.12);
    p.ojos.forEach((o) => o.rotation.set(est.incl * 0.35, est.giro * 0.35, 0));
  }

  // Pose básica con rotaciones; luego (opcional) mezcla con IK hacia la insignia
  function brazosPose(p, bi, bd, ci, cd) {
    const [bIzq, bDer] = p.brazos;
    bIzq.hombro.rotation.set(bi, 0, -0.12); bIzq.codo.rotation.set(-Math.abs(ci), 0, 0);
    bDer.hombro.rotation.set(bd, 0, 0.12); bDer.codo.rotation.set(-Math.abs(cd), 0, 0);
  }

  function actualizarEstadoHTML(texto, progreso, listo) {
    const clave = `${texto}|${progreso.toFixed(2)}|${listo}`;
    if (clave === ultimoEstado) return;
    ultimoEstado = clave;
    if (estadoTexto.textContent !== texto) estadoTexto.textContent = texto;
    estadoHTML.style.setProperty('--p', progreso.toFixed(3));
    estadoHTML.classList.toggle('listo', listo);
  }

  // Punto 3D hacia donde está la ranura de la vitrina (aunque esté fuera del canvas)
  function puntoDeRanura(i, distancia, destino) {
    const r = ranuras[i].getBoundingClientRect(), c = v.lienzo.getBoundingClientRect();
    tmp.set(((r.left + r.width / 2 - c.left) / c.width) * 2 - 1, -(((r.top + r.height * 0.4 - c.top) / c.height) * 2 - 1), 0.5).unproject(camara);
    tmp.sub(camara.position).normalize();
    return destino.copy(camara.position).addScaledVector(tmp, distancia);
  }

  v.actualizar = (dt, t) => {
    const mov = reducirMovimiento ? 0 : 1;
    tc += dt * mov;
    const ciclo = Math.floor(tc / T.total);
    const iCurso = ciclo % CURSOS.length;
    const curso = CURSOS[iCurso];
    const u = tc - ciclo * T.total;
    if (iCurso !== cursoPrevio) { cursoPrevio = iCurso; insignia.usar(iCurso); }

    // ---- fase y progreso de la clase
    const kClase = tramo(u, T.clase, T.completado);
    const tema = u < T.clase ? 0 : Math.min(curso.temas.length - 1, Math.floor(kClase * curso.temas.length));
    const fase = u < T.clase ? 'intro' : u < T.completado ? 'clase' : 'completado';
    const progreso = u < T.clase ? 0 : kClase;
    if (t - ultimoDibujo > 1 / 15 || ultimoDibujo < 0) {
      ultimoDibujo = t;
      pizarra.dibujar(curso, fase, tema, progreso, t, tramo(u, T.completado, T.completado + 1.0));
    }
    if (u < T.completado) actualizarEstadoHTML(`En clase · ${curso.nombre} · Módulo ${tema + 1} de ${curso.temas.length}`, progreso, false);
    else if (u < T.muestra) actualizarEstadoHTML(`¡Curso completado! · ${curso.nombre}`, 1, true);
    else actualizarEstadoHTML(`Insignia obtenida · ${curso.nombre}`, 1, true);

    // ---- yo: sentado -> de pie mostrando la insignia -> sentado
    const kPie = suavizar(tramo(u, T.vuela + 0.2, T.muestra - 0.3)) * (1 - suavizar(tramo(u, T.sienta, T.sienta + 0.9)));
    const kMostrar = suavizar(tramo(u, T.muestra - 0.25, T.muestra + 0.35)) * (1 - suavizar(tramo(u, T.guarda - 0.1, T.guarda + 0.35)));
    // silla hacia atrás al levantarse
    pupitre.silla.position.z = -0.55 * kPie;
    // sentado: en la silla, mirando a la pizarra; de pie: un paso atrás y girado hacia la cámara
    // Orden: baja las piernas (aún en la silla) -> se pone de pie -> camina al lado del pupitre y gira.
    // Al sentarse ocurre al revés, así las piernas nunca atraviesan el pupitre.
    const sentado = 1 - tramo(kPie, 0, 0.3);
    yo.grupo.position.lerpVectors(lugar, dePie, suavizar(tramo(kPie, 0.25, 1)));
    yo.grupo.position.y = SENTADO_Y * sentado;
    const yawPie = Math.atan2(camara.position.x - dePie.x, camara.position.z - dePie.z) * 0.8;
    yo.grupo.rotation.y = anguloEntre(yawClase, yawPie, suavizar(tramo(kPie, 0.2, 1)));
    yo.piernas.forEach((pi, i) => { const paso = tramo(kPie, 0.25, 1); pi.cadera.rotation.x = -1.5 * sentado + (paso > 0 && paso < 1 ? Math.sin(paso * Math.PI * 2) * 0.35 * (i ? 1 : -1) : 0); });
    // escribiendo en la laptop mientras escucha
    const escribe = sentado * (u > T.clase && u < T.completado ? 1 : 0.25) * mov;
    brazosPose(yo,
      -0.75 * sentado + Math.sin(t * 15) * 0.035 * escribe,
      -0.75 * sentado + Math.sin(t * 17 + 1) * 0.035 * escribe,
      0.95 * sentado + Math.sin(t * 19) * 0.08 * escribe,
      0.95 * sentado + Math.sin(t * 21 + 2) * 0.08 * escribe);
    // celebración (antes de que llegue la insignia): puño arriba
    const kFesteja = tramo(u, T.completado + 0.2, T.completado + 0.5) * (1 - tramo(u, T.vuela + 0.1, T.vuela + 0.5)) * mov;
    if (kFesteja > 0) {
      const [, bDer] = yo.brazos;
      bDer.hombro.rotation.x += (-2.6 - bDer.hombro.rotation.x) * kFesteja + Math.sin(t * 12) * 0.08 * kFesteja;
      bDer.codo.rotation.x = -0.5 * kFesteja - 0.95 * sentado * (1 - kFesteja);
    }

    // ---- insignia: sale de la pizarra, llega a mis manos, la muestro y vuela a la vitrina
    yo.grupo.updateMatrixWorld(true);
    pizarra.grupo.localToWorld(origenInsignia.set(0, 0.05, 0.3));
    const rebote = Math.sin(tramo(u, T.muestra, T.muestra + 0.6) * Math.PI) * 0.35;
    yo.cuerpo.localToWorld(manoInsignia.set(0, -0.2 + rebote + Math.sin(t * 2.2) * 0.03 * mov, 1.3));
    insignia.grupo.visible = u > T.vuela && u < T.guarda + 0.9;
    if (insignia.grupo.visible) {
      if (u < T.muestra) {
        const k = suavizar(tramo(u, T.vuela, T.muestra));
        insignia.grupo.position.lerpVectors(origenInsignia, manoInsignia, k);
        insignia.grupo.position.y += Math.sin(k * Math.PI) * 1.4;
        insignia.grupo.scale.setScalar(0.25 + 0.75 * suavizar(tramo(u, T.vuela, T.vuela + 0.5)));
        insignia.grupo.rotation.set(0, yo.grupo.rotation.y + (1 - k) * Math.PI * 4, 0);
      } else if (u < T.guarda) {
        insignia.grupo.position.copy(manoInsignia);
        insignia.grupo.scale.setScalar(1);
        insignia.grupo.rotation.set(0, yo.grupo.rotation.y + Math.sin(t * 1.6) * 0.12 * mov, Math.sin(t * 1.3) * 0.04 * mov);
      } else {
        const k = suavizar(tramo(u, T.guarda, T.guarda + 0.9));
        puntoDeRanura(iCurso, camara.position.distanceTo(manoInsignia), destinoInsignia);
        insignia.grupo.position.lerpVectors(manoInsignia, destinoInsignia, k);
        insignia.grupo.position.y += Math.sin(k * Math.PI) * 0.6;
        insignia.grupo.scale.setScalar(1 - 0.55 * k);
        insignia.grupo.rotation.y = yo.grupo.rotation.y + k * Math.PI * 2;
      }
      const pulso = u > T.muestra && u < T.guarda ? 1 + Math.sin(t * 3) * 0.08 : 0.8;
      insignia.halo.scale.setScalar(insignia.LADO * 2.4 * pulso);
      insignia.halo.material.opacity = u < T.muestra ? 0.6 : 0.9;
    }
    if (u >= T.muestra && chispasLanzadas !== ciclo && mov) { chispasLanzadas = ciclo; chispas.lanzar(manoInsignia); }
    chispas.actualizar(dt);
    if (u >= T.guarda + 0.85 && guardadaEn !== ciclo) {
      guardadaEn = ciclo;
      const r = ranuras[iCurso];
      r.classList.add('obtenida', 'destello');
      setTimeout(() => r.classList.remove('destello'), 900);
    }

    // manos sujetando la insignia (IK mezclada con la pose)
    if (kMostrar > 0) {
      yo.brazos.forEach((b, i) => qA[i].copy(b.hombro.quaternion));
      const codos = yo.brazos.map((b) => b.codo.rotation.x);
      insignia.grupo.updateMatrixWorld(true);
      [[yo.brazos[0], -1, poloIzq], [yo.brazos[1], 1, poloDer]].forEach(([b, lado, polo], i) => {
        tmp.set(lado * insignia.LADO * 0.41, -0.12, 0.03).applyMatrix4(insignia.grupo.matrixWorld);
        yo.cuerpo.worldToLocal(tmp);
        alcanzar(b, tmp, polo);
        b.hombro.quaternion.slerpQuaternions(qA[i], b.hombro.quaternion.clone(), kMostrar);
        b.codo.rotation.x = codos[i] + (b.codo.rotation.x - codos[i]) * kMostrar;
      });
    }

    // mirada: pizarra en clase, laptop de vez en cuando, insignia y luego la cámara
    let objetivo;
    if (u < T.completado) {
      const anota = mov && Math.sin(t * 0.9) > 0.55;
      objetivo = anota ? pupitre.grupo.localToWorld(tmp.set(0, PISO + 2.1, 1.3)) : pizarra.grupo.localToWorld(tmp.set(Math.sin(t * 0.4) * 1.2, 0.2, 0));
    } else if (u < T.vuela) objetivo = profe.cabeza.getWorldPosition(tmp);
    else if (u < T.muestra + 0.6 || u > T.guarda) objetivo = insignia.grupo.visible ? insignia.grupo.position : pizarra.grupo.position;
    else objetivo = camara.position;
    mirar(yo, vista, objetivo, dt);
    const respira = Math.sin(t * 1.6) * mov;
    yo.cuerpo.scale.set(1 + respira * 0.004, 1 + respira * 0.006, 1);

    // ---- profe: señala la pizarra con el puntero, luego aplaude
    const kAplaude = tramo(u, T.muestra - 0.2, T.muestra + 0.3) * (1 - tramo(u, T.guarda, T.guarda + 0.5)) * mov;
    const kSenala = u < T.completado ? (0.5 + 0.5 * Math.sin(t * 0.7)) > 0.35 ? 1 : 0 : 0;
    profe.userData ??= { senala: 0 };
    profe.userData.senala += (kSenala - profe.userData.senala) * (1 - Math.exp(-dt * 4));
    const ks = profe.userData.senala;
    profe.grupo.rotation.y = 0.25 - ks * 0.75 + kAplaude * 0.35;
    profe.grupo.position.y = Math.sin(t * 1.4) * 0.012 * mov;
    brazosPose(profe, 0.05 + Math.sin(t * 1.1) * 0.05 * mov, -0.25 + Math.sin(t * 2.3) * 0.25 * (1 - ks) * mov * (u < T.completado ? 1 : 0), 0.35, 0.6 + Math.sin(t * 2.3) * 0.3 * mov);
    profe.grupo.updateMatrixWorld(true);
    if (ks > 0.01) {
      const b = profe.brazos[0];
      const q0 = b.hombro.quaternion.clone(), c0 = b.codo.rotation.x;
      // punto de la pizarra que va señalando
      pizarra.grupo.localToWorld(tmp.set(-0.6 + Math.sin(t * 0.8) * 1.1, 0.1 + Math.sin(t * 1.3) * 0.45, 0));
      b.hombro.getWorldPosition(tmp2);
      const dir = tmp.clone().sub(tmp2).normalize();
      tmp.addScaledVector(dir, -1.45);
      profe.cuerpo.worldToLocal(tmp);
      alcanzar(b, tmp, poloPuntero);
      b.hombro.quaternion.slerpQuaternions(q0, b.hombro.quaternion.clone(), ks);
      b.codo.rotation.x = c0 + (b.codo.rotation.x - c0) * ks;
    }
    if (kAplaude > 0) {
      const separa = 0.12 + Math.abs(Math.sin(t * 9)) * 0.28;
      profe.brazos.forEach((b, i) => {
        const q0 = b.hombro.quaternion.clone(), c0 = b.codo.rotation.x;
        alcanzar(b, tmp.set((i ? 1 : -1) * separa, -0.25, 0.9), i ? poloDer : poloIzq);
        b.hombro.quaternion.slerpQuaternions(q0, b.hombro.quaternion.clone(), kAplaude);
        b.codo.rotation.x = c0 + (b.codo.rotation.x - c0) * kAplaude;
      });
    }
    puntero.visible = kAplaude < 0.5;
    const miraProfe = u < T.completado ? (ks > 0.5 ? pizarra.grupo.localToWorld(tmp.set(0, 0.2, 0)) : yo.cabeza.getWorldPosition(tmp))
      : u < T.guarda ? yo.cabeza.getWorldPosition(tmp) : camara.position;
    mirar(profe, vistaProfe, miraProfe, dt);

    // ---- parpadeo
    if (t > proximoParpadeo) { parpadeo = 1; proximoParpadeo = t + 2.5 + Math.random() * 3; }
    parpadeo = Math.max(0, parpadeo - dt * 7);
    [yo, profe].forEach((p, i) => p.parpados.forEach((pa) => { pa.rotation.x = pa.userData.abierto + Math.sin(Math.max(0, parpadeo - i * 0.3) * Math.PI) * 1.85; }));
  };

  if (new URLSearchParams(location.search).has('debug')) window.__cn = { v, fijar: (u) => { tc = u; } };
}

iniciarSeccion(seccion, () => [crearVista(document.getElementById('cn-escena'), seccion, escenaClase)]);

// ==========================================================
//  Vitrina -> tarjeta, y efecto 3D en las medallas
// ==========================================================
ranuras.forEach((r) => r.addEventListener('click', () => {
  const tarjeta = document.getElementById(r.dataset.destino);
  tarjeta.scrollIntoView({ behavior: reducirMovimiento ? 'auto' : 'smooth', block: 'center' });
  tarjeta.classList.remove('resaltada'); void tarjeta.offsetWidth; tarjeta.classList.add('resaltada');
}));

if (matchMedia('(hover: hover)').matches && !reducirMovimiento) {
  seccion.querySelectorAll('.cn-medalla').forEach((m) => {
    m.addEventListener('pointermove', (e) => {
      const r = m.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      m.style.setProperty('--ry', `${((x - 0.5) * 22).toFixed(2)}deg`);
      m.style.setProperty('--rx', `${((0.5 - y) * 22).toFixed(2)}deg`);
      m.style.setProperty('--bx', `${(x * 100).toFixed(1)}%`);
      m.style.setProperty('--by', `${(y * 100).toFixed(1)}%`);
    });
    m.addEventListener('pointerleave', () => { ['--rx', '--ry'].forEach((p) => m.style.setProperty(p, '0deg')); });
  });
}
