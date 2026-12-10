// ==========================================================
//  ESCRITORIO CON COMPUTADORA ANTIGUA (decoración)
// ==========================================================
import * as THREE from 'three';
import { COLORES } from './personaje.js';

const m = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });

function caja(w, h, d, material, x, y, z) {
  const malla = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  malla.position.set(x, y, z);
  malla.castShadow = malla.receiveShadow = true;
  return malla;
}

// Pantalla que escribe texto como una terminal antigua
function crearPantalla() {
  const lienzo = document.createElement('canvas');
  lienzo.width = 320; lienzo.height = 240;
  const g = lienzo.getContext('2d');
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;

  const guion = [
    'JORGE-OS v1.0  (c) 2026',
    '',
    'C:\\> cd portafolio',
    'C:\\PORTAFOLIO> dir',
    '  SOBRE_MI   PROYECTOS',
    '  CONOCIMIENTOS  CONTACTO',
    'C:\\PORTAFOLIO> abrir puerta',
    'Elige una puerta...',
  ];
  let linea = 0, letra = 0, espera = 0, reloj = 0;

  function dibujar(t) {
    g.fillStyle = COLORES.azul; g.fillRect(0, 0, 320, 240);
    const brillo = g.createRadialGradient(160, 120, 20, 160, 120, 220);
    brillo.addColorStop(0, 'rgba(255,255,255,0.10)'); brillo.addColorStop(1, 'rgba(0,0,0,0.35)');
    g.fillStyle = brillo; g.fillRect(0, 0, 320, 240);
    g.font = 'bold 17px "Courier New", monospace';
    g.fillStyle = COLORES.beige;
    g.shadowColor = 'rgba(243,227,212,0.8)'; g.shadowBlur = 6;
    const visibles = guion.slice(0, linea + 1).map((l, i) => (i === linea ? l.slice(0, letra) : l));
    const desde = Math.max(0, visibles.length - 10);
    visibles.slice(desde).forEach((l, i) => g.fillText(l, 14, 28 + i * 21));
    // cursor parpadeante
    if (Math.floor(t * 2.5) % 2 === 0) {
      const ultima = visibles[visibles.length - 1] || '';
      const x = 14 + g.measureText(ultima).width + 2;
      g.fillRect(x, 28 + (Math.min(visibles.length, 10) - 1) * 21 - 14, 10, 17);
    }
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(0,0,0,0.18)'; // líneas de barrido del CRT
    for (let y = 0; y < 240; y += 3) g.fillRect(0, y, 320, 1);
    textura.needsUpdate = true;
  }

  function actualizar(dt, t) {
    reloj += dt;
    if (reloj < 0.06) return;
    reloj = 0;
    if (espera > 0) { espera -= 0.06; }
    else if (letra < guion[linea].length) { letra++; }
    else if (linea < guion.length - 1) { linea++; letra = 0; espera = 0.35; }
    else { espera = 4; linea = 0; letra = 0; } // vuelve a empezar
    dibujar(t);
  }
  dibujar(0);
  return { textura, actualizar };
}

export function crearEscritorio() {
  const grupo = new THREE.Group(); // origen = piso, centro del escritorio
  const madera = m('#7a5646', { roughness: 0.55 });
  const maderaOscura = m('#5e4034', { roughness: 0.6 });
  const plastico = m('#e8dccb', { roughness: 0.45 }); // beige amarillento de PC antigua
  const plasticoOscuro = m('#cdbfab', { roughness: 0.5 });

  // Mesa
  const ALTO_MESA = 2.05;
  grupo.add(caja(4.6, 0.16, 2.0, madera, 0, ALTO_MESA, 0));
  // Cajonera a la derecha y patas a la izquierda
  grupo.add(caja(1.3, ALTO_MESA - 0.08, 1.8, maderaOscura, 1.55, (ALTO_MESA - 0.08) / 2, 0));
  [0.45, 1.05, 1.65].forEach((y) => {
    grupo.add(caja(1.1, 0.48, 0.04, madera, 1.55, y, 0.92));
    grupo.add(caja(0.28, 0.05, 0.06, plastico, 1.55, y + 0.05, 0.96));
  });
  [[-2.15, -0.85], [-2.15, 0.85]].forEach(([x, z]) => grupo.add(caja(0.14, ALTO_MESA - 0.08, 0.14, maderaOscura, x, (ALTO_MESA - 0.08) / 2, z)));

  const sobre = ALTO_MESA + 0.08;

  // CPU horizontal (debajo del monitor)
  const cpu = caja(1.9, 0.42, 1.4, plastico, -0.5, sobre + 0.21, -0.15);
  grupo.add(cpu);
  grupo.add(caja(0.7, 0.05, 0.02, m('#3b3029'), -0.9, sobre + 0.25, 0.56)); // ranura del disquete
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: '#7dff9a', toneMapped: false }));
  led.position.set(0.25, sobre + 0.25, 0.56);
  grupo.add(led);

  // Monitor CRT
  const yMon = sobre + 0.42;
  grupo.add(caja(1.6, 1.35, 1.0, plastico, -0.5, yMon + 0.68, -0.05));          // frente
  const trasero = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 0.8, 4, 1), plasticoOscuro); // parte trasera
  trasero.rotation.set(Math.PI / 2, Math.PI / 4, 0);
  trasero.position.set(-0.5, yMon + 0.66, -0.9);
  trasero.castShadow = true;
  grupo.add(trasero);
  const pantalla = crearPantalla();
  const vidrio = new THREE.Mesh(
    new THREE.PlaneGeometry(1.24, 0.98),
    new THREE.MeshBasicMaterial({ map: pantalla.textura, toneMapped: false })
  );
  vidrio.position.set(-0.5, yMon + 0.72, 0.452);
  grupo.add(vidrio);
  const luzPantalla = new THREE.PointLight('#9fb5ff', 4, 5, 2);
  luzPantalla.position.set(-0.5, yMon + 0.7, 1.2);
  grupo.add(luzPantalla);

  // Teclado y mouse
  const teclado = caja(1.7, 0.09, 0.6, plastico, -0.45, sobre + 0.05, 0.62);
  teclado.rotation.x = 0.06;
  grupo.add(teclado);
  const teclas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.05, 0.1), plasticoOscuro, 4 * 14);
  const mat4 = new THREE.Matrix4();
  let n = 0;
  for (let fila = 0; fila < 4; fila++) {
    for (let col = 0; col < 14; col++) {
      mat4.makeTranslation(-1.2 + col * 0.115 + fila * 0.02, sobre + 0.12, 0.44 + fila * 0.12);
      teclas.setMatrixAt(n++, mat4);
    }
  }
  grupo.add(teclas);
  const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), plastico);
  mouse.scale.set(0.8, 0.45, 1.15);
  mouse.position.set(0.75, sobre + 0.05, 0.6);
  mouse.castShadow = true;
  grupo.add(mouse);

  // Taza de café
  const taza = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.34, 24), m(COLORES.beige, { roughness: 0.3 }));
  taza.position.set(1.6, sobre + 0.17, -0.25);
  taza.castShadow = true;
  grupo.add(taza);
  const cafe = new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), m('#3a2116', { roughness: 0.2 }));
  cafe.rotation.x = -Math.PI / 2;
  cafe.position.set(1.6, sobre + 0.31, -0.25);
  grupo.add(cafe);
  const asa = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 8, 16), m(COLORES.beige, { roughness: 0.3 }));
  asa.position.set(1.78, sobre + 0.17, -0.25);
  grupo.add(asa);

  // Libros apilados
  [['#0B2E74', 0], [COLORES.cafe, 0.13], ['#c9b29b', 0.26]].forEach(([color, y], i) => {
    const libro = caja(0.75, 0.12, 0.55, m(color, { roughness: 0.7 }), 1.35, sobre + 0.06 + y, 0.45);
    libro.rotation.y = 0.12 * (i - 1);
    grupo.add(libro);
  });

  return {
    grupo,
    actualizar(dt, t) {
      pantalla.actualizar(dt, t);
      led.material.color.setHSL(0.36, 1, 0.55 + Math.sin(t * 3) * 0.12);
    },
  };
}
