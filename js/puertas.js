// ==========================================================
//  PUERTAS 3D: marco, hoja con bisagra, luz interior y halo
// ==========================================================
import * as THREE from 'three';
import { COLORES } from './personaje.js';

export const ANCHO = 3.0;   // ancho del hueco de la puerta
export const ALTO = 5.9;    // alto del hueco de la puerta

// Textura de la hoja: azul con molduras en relieve
function texturaHoja() {
  const W = 256, H = 512;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const r = document.createElement('canvas'); r.width = W; r.height = H;
  const g = c.getContext('2d'), b = r.getContext('2d');
  g.fillStyle = COLORES.azul; g.fillRect(0, 0, W, H);
  b.fillStyle = '#808080'; b.fillRect(0, 0, W, H);
  // vetas sutiles
  for (let y = 0; y < H; y += 3) {
    g.fillStyle = `rgba(255,255,255,${0.012 + Math.random() * 0.02})`;
    g.fillRect(0, y, W, 1);
  }
  const moldura = (x, y, w, h) => {
    g.strokeStyle = 'rgba(243,227,212,0.55)'; g.lineWidth = 4; g.strokeRect(x, y, w, h);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3; g.strokeRect(x + 8, y + 8, w - 16, h - 16);
    g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(x + 8, y + 8, w - 16, h - 16);
    b.fillStyle = '#b0b0b0'; b.fillRect(x, y, w, h);
    b.fillStyle = '#6a6a6a'; b.fillRect(x + 8, y + 8, w - 16, h - 16);
  };
  moldura(34, 36, W - 68, 196);
  moldura(34, 268, W - 68, 208);
  const mapa = new THREE.CanvasTexture(c);
  mapa.colorSpace = THREE.SRGBColorSpace;
  return { mapa, relieve: new THREE.CanvasTexture(r) };
}

// Halo de luz (degradado radial) para el resplandor alrededor de la puerta
function texturaHalo() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255,240,222,1)');
  grad.addColorStop(0.35, 'rgba(243,227,212,0.55)');
  grad.addColorStop(0.7, 'rgba(145,104,85,0.15)');
  grad.addColorStop(1, 'rgba(145,104,85,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let hoja = null, halo = null;

export function crearPuerta() {
  hoja ??= texturaHoja();
  halo ??= texturaHalo();
  const grupo = new THREE.Group();

  // Marco
  const marcoMat = new THREE.MeshStandardMaterial({
    color: '#e6d2bf', roughness: 0.55, emissive: COLORES.beige, emissiveIntensity: 0,
  });
  const g = 0.32; // grosor del marco
  const lateral = new THREE.BoxGeometry(g, ALTO + g, 0.55);
  [-1, 1].forEach((lado) => {
    const poste = new THREE.Mesh(lateral, marcoMat);
    poste.position.set(lado * (ANCHO / 2 + g / 2), (ALTO + g) / 2, 0);
    poste.castShadow = poste.receiveShadow = true;
    grupo.add(poste);
  });
  const dintel = new THREE.Mesh(new THREE.BoxGeometry(ANCHO + g * 2 + 0.3, g + 0.06, 0.62), marcoMat);
  dintel.position.set(0, ALTO + g / 2, 0);
  dintel.castShadow = dintel.receiveShadow = true;
  grupo.add(dintel);

  // Plataforma flotante
  const plataforma = new THREE.Mesh(
    new THREE.BoxGeometry(ANCHO + 1.8, 0.36, 2.4),
    new THREE.MeshStandardMaterial({ color: COLORES.cafe, roughness: 0.7 })
  );
  plataforma.position.set(0, -0.18, 0.55);
  plataforma.receiveShadow = true;
  grupo.add(plataforma);
  const borde = new THREE.Mesh( // filo de luz bajo la plataforma
    new THREE.BoxGeometry(ANCHO + 1.6, 0.04, 2.2),
    new THREE.MeshBasicMaterial({ color: COLORES.beige, transparent: true, opacity: 0.35, toneMapped: false })
  );
  borde.position.set(0, -0.38, 0.55);
  grupo.add(borde);

  // Luz del interior (se ve por las rendijas y al abrir)
  const interiorMat = new THREE.MeshBasicMaterial({ color: '#fff4e6', transparent: true, opacity: 0.25, toneMapped: false });
  const interior = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO, ALTO), interiorMat);
  interior.position.set(0, ALTO / 2, -0.12);
  grupo.add(interior);

  // Halo detrás de la puerta
  const haloMat = new THREE.SpriteMaterial({ map: halo, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const resplandor = new THREE.Sprite(haloMat);
  resplandor.scale.set(ANCHO * 3.2, ALTO * 1.9, 1);
  resplandor.position.set(0, ALTO / 2, -0.4);
  grupo.add(resplandor);

  // Hoja de la puerta sobre la bisagra (lado izquierdo)
  const bisagra = new THREE.Group();
  bisagra.position.set(-ANCHO / 2, 0, 0);
  const hojaMat = new THREE.MeshStandardMaterial({ map: hoja.mapa, bumpMap: hoja.relieve, bumpScale: 2, roughness: 0.5 });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(ANCHO - 0.07, ALTO - 0.05, 0.14), hojaMat);
  panel.position.set(ANCHO / 2, ALTO / 2, 0);
  panel.castShadow = panel.receiveShadow = true;
  bisagra.add(panel);
  const pomo = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 24, 16),
    new THREE.MeshStandardMaterial({ color: '#d9b48f', metalness: 0.75, roughness: 0.28 })
  );
  pomo.position.set(ANCHO - 0.35, ALTO * 0.48, 0.16);
  bisagra.add(pomo);
  grupo.add(bisagra);

  // Luz que sale de la puerta hacia afuera
  const luz = new THREE.PointLight('#ffe9d2', 0, 9, 2);
  luz.position.set(0, ALTO * 0.55, 1.8);
  grupo.add(luz);

  const puerta = {
    grupo, bisagra,
    base: new THREE.Vector3(),
    hover: false,
    brillo: 0,      // 0 apagada, 1 iluminada (mouse encima)
    apertura: 0,    // 0 cerrada, 1 abierta
    actualizar(dt) {
      this.brillo += ((this.hover ? 1 : 0) - this.brillo) * (1 - Math.exp(-dt * 8));
      const b = this.brillo, a = this.apertura;
      const abre = a < 0.5 ? 4 * a * a * a : 1 - Math.pow(-2 * a + 2, 3) / 2;
      bisagra.rotation.y = -(b * 0.16 * (1 - a) + abre * 1.95);
      marcoMat.emissiveIntensity = 0.03 + b * 0.45 + a * 0.4;
      interiorMat.opacity = Math.min(1, 0.25 + b * 0.55 + a);
      haloMat.opacity = Math.min(1, b * 0.6 + a * 0.9);
      luz.intensity = b * 14 * (1 - a) + a * 40;
      luz.position.z = 1.8 - a * 2.6;
      resplandor.scale.set(ANCHO * (3.2 + a * 1.2), ALTO * (1.9 + a * 0.4), 1);
    },
  };
  return puerta;
}
