// ==========================================================
//  SETUP PRO: escritorio, monitor curvo, monitor vertical, PC con
//  ventiladores RGB, teclado retroiluminado, silla gamer y neón.
//  Coordenadas: el origen (x, z) es el centro del asiento; "y" es la
//  altura real del mundo (el piso está en y = PISO). El avatar sentado
//  mira hacia -z (hacia los monitores).
// ==========================================================
import * as THREE from 'three';
import { COLORES } from './personaje.js';

export const PISO = -3.47;
export const SENTADO_Y = -0.61;          // altura del avatar cuando está sentado
const MESA = PISO + 1.82;                // superficie del escritorio
const ASIENTO = PISO + 1.1;              // superficie del asiento

const m = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...extra });
const brillo = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
function caja(w, h, d, material, x, y, z, padre) {
  const malla = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  malla.position.set(x, y, z);
  padre?.add(malla);
  return malla;
}

// ---------- Pantallas animadas ----------
const CODIGO = [
  'import { Portafolio } from "./jorge";',
  '',
  'const dev = new Desarrollador({',
  '  nombre: "Jorge Medina",',
  '  pasion: "crear soluciones",',
  '});',
  '',
  'async function construir(idea) {',
  '  const plan = await dev.analizar(idea);',
  '  const app = dev.programar(plan);',
  '  await app.probar();',
  '  return app.desplegar();   // 🚀',
  '}',
  '',
  'construir("tu próximo proyecto");',
];
function pantallaCodigo() {
  const W = 1024, H = 420;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1; // la pantalla curva se ve desde adentro
  let linea = 0, letra = 0, pausa = 0, acumulado = 0, barra = 0;
  const color = (l) => (/^\s*\/\//.test(l) ? '#6f7fa8' : /^(import|const|async|await|return)|\b(await|return|new)\b/.test(l) ? '#c49a82' : COLORES.beige);
  function dibujar(t) {
    g.fillStyle = '#060f2a'; g.fillRect(0, 0, W, H);
    // barra lateral de archivos
    g.fillStyle = '#081639'; g.fillRect(0, 0, 170, H);
    g.font = '600 15px Inter, sans-serif';
    ['📁 portafolio', '  index.html', '  portada.js', '  puertas.js', '  setup.js', '📁 proyectos', '  servidor.py', '  app.php'].forEach((f, i) => {
      g.fillStyle = i === 4 ? '#F3E3D4' : 'rgba(243,227,212,0.55)'; g.fillText(f, 14, 40 + i * 28);
    });
    // pestañas
    g.fillStyle = '#0B2E74'; g.fillRect(170, 0, 170, 34);
    g.fillStyle = COLORES.beige; g.font = '600 14px Inter, sans-serif'; g.fillText('setup.js', 196, 22);
    // código
    g.font = '600 17px "Courier New", monospace';
    const visibles = CODIGO.slice(0, linea + 1).map((l, i) => (i === linea ? l.slice(0, letra) : l));
    visibles.forEach((l, i) => {
      g.fillStyle = 'rgba(243,227,212,0.25)'; g.fillText(String(i + 1).padStart(2, ' '), 186, 64 + i * 23);
      g.fillStyle = color(l); g.fillText(l, 222, 64 + i * 23);
    });
    if (Math.floor(t * 2.4) % 2 === 0) {
      g.fillStyle = COLORES.beige;
      g.fillRect(222 + g.measureText(visibles[visibles.length - 1] || '').width + 2, 64 + (visibles.length - 1) * 23 - 15, 9, 18);
    }
    // panel derecho: compilación / despliegue
    g.fillStyle = '#081639'; g.fillRect(W - 230, 0, 230, H);
    g.fillStyle = '#c49a82'; g.font = '700 14px Inter, sans-serif'; g.fillText('BUILD', W - 210, 36);
    g.fillStyle = 'rgba(243,227,212,0.15)'; g.fillRect(W - 210, 50, 190, 10);
    g.fillStyle = '#916855'; g.fillRect(W - 210, 50, 190 * barra, 10);
    g.fillStyle = barra >= 1 ? '#9ee6b8' : 'rgba(243,227,212,0.7)'; g.font = '600 14px Inter, sans-serif';
    g.fillText(barra >= 1 ? '✓ Desplegado' : `Compilando… ${Math.round(barra * 100)}%`, W - 210, 86);
    // mini gráfico
    g.strokeStyle = '#9fb5ff'; g.lineWidth = 2; g.beginPath();
    for (let x = 0; x <= 190; x += 6) {
      const y = 200 - (Math.sin((x + t * 60) * 0.05) * 0.5 + 0.5) * 70 - Math.sin(x * 0.13) * 10;
      x ? g.lineTo(W - 210 + x, y) : g.moveTo(W - 210 + x, y);
    }
    g.stroke();
    g.fillStyle = 'rgba(243,227,212,0.55)'; g.font = '500 13px Inter, sans-serif'; g.fillText('CPU · tráfico', W - 210, 236);
    ['✓ 42 pruebas', '✓ lint', '✓ deploy'].forEach((s, i) => { g.fillStyle = '#9ee6b8'; g.fillText(s, W - 210, 290 + i * 26); });
    tex.needsUpdate = true;
  }
  return {
    tex,
    actualizar(dt, t) {
      acumulado += dt;
      if (acumulado < 0.07) return false;
      acumulado = 0;
      let tecleando = false;
      barra = Math.min(1, barra + 0.012);
      if (pausa > 0) pausa -= 0.07;
      else if (letra < CODIGO[linea].length) { letra++; tecleando = true; }
      else if (linea < CODIGO.length - 1) { linea++; letra = 0; pausa = 0.2 + Math.random() * 0.3; }
      else { pausa = 3; linea = 0; letra = 0; barra = 0; }
      dibujar(t);
      return tecleando;
    },
  };
}

function pantallaLogs() {
  const W = 256, H = 450;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const MENSAJES = ['git commit -m "feat: puertas"', '✓ build listo', 'GET /api 200 12ms', 'POST /contacto 201', '✓ tests 42/42', 'deploy → gh-pages', 'GET /proyectos 200', '✓ lighthouse 98'];
  const lineas = [];
  let acumulado = 0, i = 0;
  return {
    tex,
    actualizar(dt) {
      acumulado += dt;
      if (acumulado < 0.6) return;
      acumulado = 0;
      lineas.push(MENSAJES[i++ % MENSAJES.length]);
      if (lineas.length > 15) lineas.shift();
      g.fillStyle = '#050d24'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#0B2E74'; g.fillRect(0, 0, W, 30);
      g.fillStyle = COLORES.beige; g.font = '700 13px Inter, sans-serif'; g.fillText('terminal', 12, 20);
      g.font = '600 12px "Courier New", monospace';
      lineas.forEach((l, k) => { g.fillStyle = l.startsWith('✓') ? '#9ee6b8' : l.startsWith('git') ? '#c49a82' : 'rgba(243,227,212,0.8)'; g.fillText(l, 10, 52 + k * 26); });
      tex.needsUpdate = true;
    },
  };
}

// Letrero de neón "</> JM"
function texturaNeon() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  g.font = '700 96px Syne, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = '#c49a82'; g.shadowBlur = 28; g.fillStyle = '#ffe2c8';
  g.fillText('</> JM', 256, 84); g.fillText('</> JM', 256, 84);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function crearSetup() {
  const grupo = new THREE.Group();
  const metal = m('#141a2c', { roughness: 0.35, metalness: 0.6 });
  const negro = m('#0c1222', { roughness: 0.3, metalness: 0.2 });

  // Alfombra bajo la silla
  const alfombra = new THREE.Mesh(new THREE.CircleGeometry(2.6, 48), m('#0a1a44', { roughness: 0.95 }));
  alfombra.rotation.x = -Math.PI / 2; alfombra.position.set(0, PISO + 0.01, -0.4);
  grupo.add(alfombra);
  const aro = new THREE.Mesh(new THREE.RingGeometry(2.45, 2.6, 48), m(COLORES.cafe, { roughness: 0.9 }));
  aro.rotation.x = -Math.PI / 2; aro.position.set(0, PISO + 0.015, -0.4);
  grupo.add(aro);

  // ---------- Escritorio ----------
  const zMesa = -1.55;
  caja(7.4, 0.14, 2.3, m('#4a3329', { roughness: 0.45 }), 0, MESA - 0.07, zMesa, grupo);          // tablero de madera
  caja(7.4, 0.04, 0.04, brillo('#c49a82'), 0, MESA - 0.16, zMesa + 1.13, grupo);                // tira LED frontal
  [-3.3, 3.3].forEach((x) => {                                                                  // patas en "T"
    caja(0.16, MESA - PISO - 0.14, 0.16, metal, x, (MESA + PISO) / 2 - 0.07, zMesa, grupo);
    caja(0.2, 0.08, 2.0, metal, x, PISO + 0.04, zMesa, grupo);
  });
  caja(4.6, 0.02, 1.4, m(COLORES.azul, { roughness: 0.9 }), 0.1, MESA + 0.01, -0.95, grupo);   // mousepad grande

  // Teclado mecánico retroiluminado
  const teclado = caja(2.0, 0.1, 0.66, negro, -0.25, MESA + 0.06, -0.85, grupo);
  const teclas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.06, 0.1),
    m('#d8cbbb', { emissive: '#c49a82', emissiveIntensity: 0.45, roughness: 0.5 }), 5 * 16);
  const mt = new THREE.Matrix4();
  let n = 0;
  for (let f = 0; f < 5; f++) for (let k = 0; k < 16; k++) {
    mt.makeTranslation(-1.1 + k * 0.122, MESA + 0.14, -1.09 + f * 0.12);
    teclas.setMatrixAt(n++, mt);
  }
  grupo.add(teclas);
  // Mouse con luz
  const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), negro);
  mouse.scale.set(0.75, 0.45, 1.15); mouse.position.set(1.3, MESA + 0.06, -0.85);
  grupo.add(mouse);
  caja(0.03, 0.02, 0.18, brillo('#9fb5ff'), 1.3, MESA + 0.12, -0.85, grupo);

  // ---------- Monitor curvo ultrawide ----------
  const codigo = pantallaCodigo();
  const R = 6, ARCO = 0.82, ALTO_MON = 2.05, yMon = MESA + 2.6, zMon = -2.35; // alto: la cabeza no lo tapa
  const pantallaCurva = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, ALTO_MON, 40, 1, true, Math.PI - ARCO / 2, ARCO),
    new THREE.MeshBasicMaterial({ map: codigo.tex, side: THREE.BackSide, toneMapped: false })
  );
  pantallaCurva.position.set(0, yMon, zMon + R);
  grupo.add(pantallaCurva);
  const marco = new THREE.Mesh(
    new THREE.CylinderGeometry(R + 0.06, R + 0.06, ALTO_MON + 0.14, 40, 1, true, Math.PI - ARCO / 2 - 0.012, ARCO + 0.024),
    new THREE.MeshStandardMaterial({ color: '#0c1222', side: THREE.DoubleSide, roughness: 0.35 })
  );
  marco.position.copy(pantallaCurva.position);
  grupo.add(marco);
  caja(0.3, yMon - MESA - 0.5, 0.25, metal, 0, MESA + (yMon - MESA - 0.5) / 2, zMon - 0.25, grupo); // brazo
  caja(1.4, 0.06, 0.8, metal, 0, MESA + 0.03, zMon - 0.2, grupo);                                  // base
  caja(1.6, 0.06, 0.12, brillo('#fff1e0'), 0, yMon + ALTO_MON / 2 + 0.12, zMon - 0.05, grupo);      // barra de luz

  // ---------- Monitor vertical (logs) ----------
  const logs = pantallaLogs();
  const vertical = new THREE.Group();
  caja(1.3, 2.25, 0.08, negro, 0, 0, -0.05, vertical);
  const vidrio = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.13), new THREE.MeshBasicMaterial({ map: logs.tex, toneMapped: false }));
  vertical.add(vidrio);
  caja(0.2, 1.3, 0.12, metal, 0, -1.6, -0.15, vertical);
  vertical.position.set(-3.05, MESA + 2.25, -1.85);
  vertical.rotation.y = 0.55;
  grupo.add(vertical);

  // ---------- PC con panel de vidrio y ventiladores RGB ----------
  const pc = new THREE.Group();
  caja(0.95, 2.0, 1.9, negro, 0, 0, 0, pc);
  const interior = caja(0.02, 1.8, 1.7, m('#070b16', { roughness: 0.9 }), 0.47, 0, 0, pc);
  interior.material.emissive = new THREE.Color('#0B2E74'); interior.material.emissiveIntensity = 0.6;
  const ventiladores = [];
  [[0.5, -0.45], [-0.15, -0.45], [-0.75, 0.35]].forEach(([y, z], i) => {
    const v = new THREE.Group();
    const anillo = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.035, 8, 32), brillo(['#c49a82', '#9fb5ff', '#F3E3D4'][i]));
    const aspas = new THREE.Mesh(new THREE.CircleGeometry(0.24, 6), m('#1a2238', { roughness: 0.6 }));
    v.add(anillo, aspas);
    v.rotation.y = Math.PI / 2;
    v.position.set(0.46, y, z);
    pc.add(v); ventiladores.push(v);
  });
  caja(0.04, 0.12, 1.1, brillo('#c49a82'), 0.47, 0.15, 0.35, pc); // tarjeta de video
  pc.position.set(3.05, MESA + 1.0, -1.75);
  pc.rotation.y = -0.35;
  grupo.add(pc);

  // Taza, planta y audífonos
  const taza = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.34, 20), m(COLORES.beige, { roughness: 0.3 }));
  taza.position.set(1.95, MESA + 0.17, -0.7); grupo.add(taza);
  const maceta = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.45, 20), m(COLORES.cafe, { roughness: 0.7 }));
  maceta.position.set(-2.1, MESA + 0.22, -2.2); grupo.add(maceta);
  const hojas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), m('#4f7a55', { roughness: 0.7 }), 12);
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4, r = 0.1 + (i % 4) * 0.07;
    mt.compose(new THREE.Vector3(-2.1 + Math.cos(a) * r, MESA + 0.6 + (i % 5) * 0.12, -2.2 + Math.sin(a) * r),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(a, a * 0.5, 0)), new THREE.Vector3(0.17, 0.07, 0.28));
    hojas.setMatrixAt(i, mt);
  }
  grupo.add(hojas);
  const diadema = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 10, 24, Math.PI), negro);
  diadema.position.set(-1.75, MESA + 0.36, -0.75); diadema.rotation.set(0, 0.4, 0); grupo.add(diadema);
  [-1, 1].forEach((l) => {
    const copa = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 16), negro);
    copa.position.set(-1.75 + l * 0.26 * Math.cos(0.4), MESA + 0.12, -0.75 - l * 0.26 * Math.sin(0.4) * -1);
    copa.rotation.z = Math.PI / 2; grupo.add(copa);
  });

  // Neón en el "muro" detrás del setup + halo
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.82), new THREE.MeshBasicMaterial({ map: texturaNeon(), transparent: true, toneMapped: false, depthWrite: false }));
  neon.position.set(-1.9, yMon + 1.55, zMon - 0.6);
  grupo.add(neon);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaHalo(), color: '#5d7fe0', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.set(9, 4.2, 1);
  halo.position.set(0, yMon, zMon - 0.7);
  grupo.add(halo);

  // ---------- Silla gamer ----------
  const silla = new THREE.Group();
  const tapiz = m(COLORES.azul, { roughness: 0.75 });
  const acento = m(COLORES.cafe, { roughness: 0.7 });
  caja(1.45, 0.26, 1.45, tapiz, 0, ASIENTO - 0.13, 0, silla);
  caja(1.45, 0.06, 1.45, acento, 0, ASIENTO - 0.29, 0, silla);
  const respaldo = new THREE.Group();
  caja(1.45, 1.75, 0.24, tapiz, 0, 0.88, 0, respaldo);
  caja(0.5, 1.5, 0.05, acento, 0, 0.85, 0.13, respaldo); // franja café
  respaldo.position.set(0, ASIENTO, 0.75);
  respaldo.rotation.x = -0.12;
  silla.add(respaldo);
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, ASIENTO - PISO - 0.55, 12), metal);
  piston.position.y = (ASIENTO + PISO) / 2 - 0.1; silla.add(piston);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const pata = caja(0.12, 0.08, 0.9, metal, Math.sin(a) * 0.42, PISO + 0.22, Math.cos(a) * 0.42, silla);
    pata.rotation.y = a;
    const rueda = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), negro);
    rueda.position.set(Math.sin(a) * 0.85, PISO + 0.1, Math.cos(a) * 0.85); silla.add(rueda);
  }
  grupo.add(silla);

  // Una sola luz (la cantidad de luces no debe cambiar: evita recompilar shaders)
  const luzMonitores = new THREE.PointLight('#a9bcff', 9, 9, 2);
  luzMonitores.position.set(0, MESA + 1.6, -1.0);
  grupo.add(luzMonitores);

  return {
    grupo, silla,
    mirada: new THREE.Vector3(0, yMon - 0.2, zMon),   // hacia dónde mira el avatar al trabajar (local)
    actualizar(dt, t) {
      const tecleando = codigo.actualizar(dt, t);
      logs.actualizar(dt);
      ventiladores.forEach((v, i) => { v.rotation.x += dt * (6 + i * 2); });
      luzMonitores.intensity = 9 + Math.sin(t * 3) * 0.4;
      return tecleando;
    },
  };
}

function texturaHalo() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
