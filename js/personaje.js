// ==========================================================
//  PERSONAJE 3D DE JORGE (construido con figuras de Three.js)
//  Cabeza, cara, pelo rizado y traje formal.
// ==========================================================
import * as THREE from 'three';

export const COLORES = {
  beige: '#F3E3D4',
  cafe: '#916855',
  azul: '#0B2E74',
  piel: '#d9a07e',
  pielSombra: '#c48a68',
  pelo: '#231610',
  labios: '#b06f5f',
  iris: '#4a2a18',
};

// Generador aleatorio con semilla: el pelo sale igual siempre
function aleatorio(semilla) {
  return function () {
    semilla |= 0; semilla = (semilla + 0x6d2b79f5) | 0;
    let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mat = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...extra });

// ----------------------------------------------------------
//  CABEZA
// ----------------------------------------------------------
function crearCabeza() {
  const cabeza = new THREE.Group();
  const piel = mat(COLORES.piel, { roughness: 0.68 });

  // Cráneo: esfera alargada con la mandíbula más angosta
  const geo = new THREE.SphereGeometry(0.6, 72, 56);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y < 0) {
      const k = Math.pow(-y / 0.6, 1.7);
      x *= 1 - 0.15 * k;
      z *= 1 - 0.08 * k;
    }
    // Frente y mejillas un poco más planas
    if (z > 0) z *= 0.93;
    p.setXYZ(i, x, y * 1.12, z);
  }
  geo.computeVertexNormals();
  const craneo = new THREE.Mesh(geo, piel);
  craneo.castShadow = craneo.receiveShadow = true;
  cabeza.add(craneo);

  // Ayuda para pegar piezas sobre la superficie de la cara
  craneo.updateMatrixWorld(true);
  const rayo = new THREE.Raycaster();
  const sobreCara = (x, y, salir = 0) => {
    rayo.set(new THREE.Vector3(x, y, 3), new THREE.Vector3(0, 0, -1));
    const hit = rayo.intersectObject(craneo)[0];
    const punto = hit.point.clone();
    const normal = hit.face.normal.clone();
    return punto.add(normal.multiplyScalar(salir));
  };

  const lineaSobreCara = (pts, grosor, material, salir = 0.004) => {
    const curva = new THREE.CatmullRomCurve3(pts.map(([x, y]) => sobreCara(x, y, salir)));
    const tubo = new THREE.Mesh(new THREE.TubeGeometry(curva, 32, grosor, 12, false), material);
    // tapas redondeadas en los extremos
    [0, 1].forEach((t) => {
      const tapa = new THREE.Mesh(new THREE.SphereGeometry(grosor, 12, 8), material);
      tapa.position.copy(curva.getPoint(t));
      tubo.add(tapa);
    });
    cabeza.add(tubo);
    return tubo;
  };

  // Orejas
  [-1, 1].forEach((lado) => {
    const oreja = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), piel);
    oreja.scale.set(0.55, 1.05, 0.75);
    oreja.position.set(0.6 * lado, -0.01, -0.03);
    oreja.rotation.y = 0.35 * lado;
    oreja.castShadow = true;
    cabeza.add(oreja);
    const interior = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), mat(COLORES.pielSombra));
    interior.scale.set(0.35, 1, 0.6);
    interior.position.set(0.645 * lado, -0.01, 0.0);
    cabeza.add(interior);
  });

  // Nariz
  const nariz = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 16), piel);
  nariz.scale.set(0.85, 1.15, 0.95);
  nariz.position.copy(sobreCara(0, -0.11, -0.05));
  nariz.castShadow = true;
  cabeza.add(nariz);
  const puente = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.14, 8, 16), piel);
  puente.position.copy(sobreCara(0, 0.0, -0.025));
  puente.rotation.x = -0.25;
  cabeza.add(puente);

  // Ojos (cada ojo es un grupo que gira para mirar la luz)
  const ojos = [];
  const parpados = [];
  [-1, 1].forEach((lado) => {
    const centro = sobreCara(0.205 * lado, 0.05, -0.085);
    const ojo = new THREE.Group();
    ojo.position.copy(centro);

    const blanco = new THREE.Mesh(new THREE.SphereGeometry(0.115, 32, 24), mat('#f6f1ea', { roughness: 0.25 }));
    ojo.add(blanco);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.068, 32, 24), mat(COLORES.iris, { roughness: 0.3 }));
    iris.scale.z = 0.45;
    iris.position.z = 0.088;
    ojo.add(iris);
    const pupila = new THREE.Mesh(new THREE.SphereGeometry(0.036, 24, 16), mat('#0c0605', { roughness: 0.2 }));
    pupila.scale.z = 0.4;
    pupila.position.z = 0.112;
    ojo.add(pupila);
    const brillo = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    brillo.position.set(0.026, 0.03, 0.118);
    ojo.add(brillo);
    cabeza.add(ojo);
    ojos.push(ojo);

    // Párpado superior (se usa para parpadear)
    const parpado = new THREE.Mesh(
      new THREE.SphereGeometry(0.123, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      mat(COLORES.piel, { roughness: 0.55, side: THREE.DoubleSide })
    );
    parpado.position.copy(centro);
    parpado.rotation.x = -0.55;
    parpado.userData.abierto = -0.55;
    cabeza.add(parpado);
    parpados.push(parpado);

    // Ceja gruesa siguiendo la forma de la frente
    const materialCeja = mat(COLORES.pelo, { roughness: 0.8 });
    lineaSobreCara([[0.1 * lado, 0.2], [0.2 * lado, 0.225], [0.31 * lado, 0.205]], 0.026, materialCeja, 0.012);
  });

  // Boca: sonrisa cerrada (un poco más alta del lado izquierdo, como en la foto)
  const materialLabios = mat(COLORES.labios, { roughness: 0.5 });
  lineaSobreCara([[-0.13, -0.255], [-0.06, -0.285], [0, -0.29], [0.06, -0.283], [0.13, -0.25]], 0.014, materialLabios);
  const labioInf = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), mat('#c98670', { roughness: 0.6 }));
  labioInf.scale.set(1.1, 0.32, 0.4);
  labioInf.position.copy(sobreCara(0, -0.325, -0.008));
  cabeza.add(labioInf);

  // Mejillas sutiles
  [-1, 1].forEach((lado) => {
    const mejilla = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12),
      mat('#d68d73', { transparent: true, opacity: 0.35, roughness: 0.7 }));
    mejilla.position.copy(sobreCara(0.32 * lado, -0.15, -0.07));
    mejilla.scale.z = 0.4;
    mejilla.lookAt(mejilla.position.clone().multiplyScalar(2));
    cabeza.add(mejilla);
  });

  cabeza.add(crearPelo());
  return { cabeza, ojos, parpados };
}

// ----------------------------------------------------------
//  PELO RIZADO (cientos de rizos con InstancedMesh)
// ----------------------------------------------------------
function crearPelo() {
  const pelo = new THREE.Group();
  const azar = aleatorio(2006);
  const materialPelo = mat(COLORES.pelo, { roughness: 0.62 });
  const inclinacion = new THREE.Euler(-0.62, 0, 0);

  // Base del pelo (casquete inclinado hacia atrás)
  const casco = new THREE.Mesh(
    new THREE.SphereGeometry(0.625, 56, 32, 0, Math.PI * 2, 0, Math.PI * 0.5),
    materialPelo
  );
  casco.scale.set(1.02, 1.12, 1.02);
  casco.rotation.copy(inclinacion);
  casco.position.set(0, 0.03, -0.02);
  casco.castShadow = true;
  pelo.add(casco);

  const puntos = [];
  const agregar = (x, y, z, r) => puntos.push({ x, y, z, r });

  // Rizos sobre todo el casquete
  for (let i = 0; i < 230; i++) {
    const theta = Math.acos(1 - azar() * (1 - Math.cos(Math.PI * 0.47)));
    const phi = azar() * Math.PI * 2;
    const radio = 0.62 + azar() * 0.09;
    const v = new THREE.Vector3(Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi));
    v.applyEuler(inclinacion);
    const lado = Math.abs(v.x);
    agregar(v.x * radio * 1.03, v.y * radio * 1.12 + 0.03, v.z * radio * 1.03 - 0.02, (0.085 + azar() * 0.075) * (1 - lado * 0.35));
  }
  // Volumen extra arriba (pelo esponjado)
  for (let i = 0; i < 60; i++) {
    const a = azar() * Math.PI * 2, d = Math.sqrt(azar()) * 0.48;
    agregar(Math.cos(a) * d, 0.67 + azar() * 0.1 - d * 0.32, Math.sin(a) * d * 0.9 - 0.04, 0.1 + azar() * 0.07);
  }
  // Flequillo despeinado que cae sobre la frente
  for (let i = 0; i < 26; i++) {
    const x = -0.46 + (i / 25) * 0.92 + (azar() - 0.5) * 0.06;
    const caida = 0.06 + azar() * 0.13 - Math.abs(x) * 0.05;
    const y = 0.55 - caida - (Math.abs(x) < 0.25 ? 0.03 : 0);
    const z = Math.sqrt(Math.max(0, 0.4 - x * x)) * 0.86 + 0.02;
    agregar(x, y, z, 0.065 + azar() * 0.04);
  }
  // Patillas a los lados
  [-1, 1].forEach((lado) => {
    for (let i = 0; i < 5; i++) {
      agregar(lado * (0.57 + azar() * 0.02), 0.26 - i * 0.035, -0.12 + azar() * 0.1, 0.045 + azar() * 0.02);
    }
  });

  // Mezcla de esferas (volumen) y anillos (rizos)
  const esferas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), materialPelo, puntos.length);
  const anillos = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.42, 10, 20), materialPelo, puntos.length);
  esferas.castShadow = anillos.castShadow = true;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pos = new THREE.Vector3();
  let nE = 0, nA = 0;
  puntos.forEach((pt) => {
    pos.set(pt.x, pt.y, pt.z);
    q.setFromEuler(new THREE.Euler(azar() * 6.28, azar() * 6.28, azar() * 6.28));
    if (azar() < 0.55) {
      s.setScalar(pt.r * (0.9 + azar() * 0.2));
      m.compose(pos, q, s);
      esferas.setMatrixAt(nE++, m);
    } else {
      s.setScalar(pt.r * 0.75);
      m.compose(pos, q, s);
      anillos.setMatrixAt(nA++, m);
    }
  });
  esferas.count = nE; anillos.count = nA;
  pelo.add(esferas, anillos);
  return pelo;
}

// ----------------------------------------------------------
//  TRAJE (textura pintada a mano en un canvas)
// ----------------------------------------------------------
function crearTextosTraje(puntos) {
  const T = 1024;
  const lienzo = document.createElement('canvas');
  const relieve = document.createElement('canvas');
  lienzo.width = lienzo.height = relieve.width = relieve.height = T;
  const c = lienzo.getContext('2d');
  const r = relieve.getContext('2d');

  // Coordenadas: x/y del frente del cuerpo -> u/v de la textura
  const radioEn = (y) => {
    for (let i = puntos.length - 1; i > 0; i--) {
      if (puntos[i - 1].y >= y) {
        const a = puntos[i - 1], b = puntos[i];
        const t = (y - b.y) / (a.y - b.y || 1);
        return { r: b.x + (a.x - b.x) * t, v: (i - t) / (puntos.length - 1) };
      }
    }
    return { r: puntos[0].x, v: 0 };
  };
  const uv = (x, y) => {
    const { r: rad, v } = radioEn(y);
    const u = 0.5 + Math.asin(Math.max(-0.99, Math.min(0.99, x / rad))) / (Math.PI * 2);
    return [u * T, v * T];
  };
  const forma = (ctx, pts) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => { const [a, b] = uv(x, y); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); });
    ctx.closePath();
  };

  // Tela del saco
  c.fillStyle = COLORES.cafe; c.fillRect(0, 0, T, T);
  r.fillStyle = '#808080'; r.fillRect(0, 0, T, T);
  const azar = aleatorio(7);
  for (let i = 0; i < 9000; i++) { // textura de tela
    c.fillStyle = azar() < 0.5 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.03)';
    c.fillRect(azar() * T, azar() * T, 2, 2);
  }

  // Camisa (V del saco) y corbata
  const V = [[-0.34, 0.55], [0.34, 0.55], [0.02, -1.0], [-0.02, -1.0]];
  forma(c, V); c.fillStyle = COLORES.beige; c.fill();
  forma(r, V); r.fillStyle = '#6a6a6a'; r.fill();
  c.save(); forma(c, V); c.clip();
  const corbata = [[-0.075, 0.55], [0.075, 0.55], [0.13, -0.55], [0, -0.72], [-0.13, -0.55]];
  forma(c, corbata); c.fillStyle = COLORES.azul; c.fill();
  // rayas diagonales de la corbata
  c.strokeStyle = 'rgba(243,227,212,0.16)'; c.lineWidth = 3;
  for (let y = 0.5; y > -0.7; y -= 0.12) {
    const [a1, b1] = uv(-0.15, y), [a2, b2] = uv(0.15, y - 0.08);
    c.beginPath(); c.moveTo(a1, b1); c.lineTo(a2, b2); c.stroke();
  }
  forma(r, corbata); r.fillStyle = '#909090'; r.fill();
  c.restore();

  // Solapas
  [-1, 1].forEach((l) => {
    const solapa = [
      [0.34 * l, 0.56], [0.02 * l, -1.0], [0.36 * l, -0.12],
      [0.6 * l, 0.2], [0.5 * l, 0.26], [0.58 * l, 0.56],
    ];
    forma(c, solapa); c.fillStyle = '#86604f'; c.fill();
    c.strokeStyle = 'rgba(40,22,14,0.55)'; c.lineWidth = 4; c.stroke();
    forma(r, solapa); r.fillStyle = '#b5b5b5'; r.fill();
    r.strokeStyle = '#303030'; r.lineWidth = 6; r.stroke();
  });

  // Bolsillo con pañuelo azul y botones
  forma(c, [[0.62, -0.36], [0.95, -0.36], [0.95, -0.4], [0.62, -0.4]]);
  c.fillStyle = 'rgba(40,22,14,0.5)'; c.fill();
  forma(c, [[0.66, -0.36], [0.74, -0.26], [0.8, -0.33], [0.86, -0.24], [0.9, -0.36]]);
  c.fillStyle = COLORES.azul; c.fill();
  [-1.15, -1.55].forEach((y) => {
    const [a, b] = uv(0.03, y);
    c.beginPath(); c.arc(a, b, 9, 0, Math.PI * 2); c.fillStyle = '#3a2219'; c.fill();
    r.beginPath(); r.arc(a, b, 9, 0, Math.PI * 2); r.fillStyle = '#d0d0d0'; r.fill();
  });
  // Línea central del saco
  c.strokeStyle = 'rgba(40,22,14,0.45)'; c.lineWidth = 3;
  const [l1, l2] = uv(0.02, -1.0), [l3, l4] = uv(0.04, -1.76);
  c.beginPath(); c.moveTo(l1, l2); c.lineTo(l3, l4); c.stroke();

  const mapa = new THREE.CanvasTexture(lienzo);
  mapa.colorSpace = THREE.SRGBColorSpace;
  mapa.anisotropy = 8;
  const mapaRelieve = new THREE.CanvasTexture(relieve);
  return { mapa, mapaRelieve };
}

function crearCuerpo() {
  const cuerpo = new THREE.Group();

  // Perfil del saco (hombros redondeados, cerrado en la cadera) girado alrededor del eje Y
  const curva = new THREE.SplineCurve([
    new THREE.Vector2(0.0, 0.62), new THREE.Vector2(0.32, 0.62), new THREE.Vector2(0.62, 0.56),
    new THREE.Vector2(1.0, 0.42), new THREE.Vector2(1.27, 0.14), new THREE.Vector2(1.37, -0.3),
    new THREE.Vector2(1.38, -0.95), new THREE.Vector2(1.33, -1.48), new THREE.Vector2(1.15, -1.74),
    new THREE.Vector2(0.65, -1.83), new THREE.Vector2(0.0, -1.85),
  ]);
  const puntos = curva.getSpacedPoints(110);
  const { mapa, mapaRelieve } = crearTextosTraje(puntos);
  const tela = mat('#ffffff', { map: mapa, bumpMap: mapaRelieve, bumpScale: 1.6, roughness: 0.78 });

  // Three.js necesita el perfil de abajo hacia arriba para que las caras miren hacia afuera
  const torso = new THREE.Mesh(new THREE.LatheGeometry([...puntos].reverse(), 128, Math.PI, Math.PI * 2), tela);
  torso.scale.z = 0.62;
  torso.castShadow = torso.receiveShadow = true;
  cuerpo.add(torso);

  // Brazos articulados: hombro -> codo -> mano
  const telaBrazo = mat(COLORES.cafe, { roughness: 0.78 });
  const piel = mat(COLORES.piel, { roughness: 0.68 });
  const camisaPuno = mat(COLORES.beige, { roughness: 0.75 });
  const brazos = [];
  [-1, 1].forEach((lado) => {
    const hombro = new THREE.Group();
    hombro.position.set(1.3 * lado, 0.02, -0.04);
    hombro.rotation.z = 0.1 * lado;
    const superior = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.8, 12, 24), telaBrazo);
    superior.position.y = -0.52;
    superior.scale.z = 0.88;
    const codo = new THREE.Group();
    codo.position.y = -1.0;
    const antebrazo = new THREE.Mesh(new THREE.CapsuleGeometry(0.29, 0.72, 12, 24), telaBrazo);
    antebrazo.position.y = -0.42;
    antebrazo.scale.z = 0.88;
    const puno = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.12, 24), camisaPuno);
    puno.position.y = -0.98;
    const mano = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 16), piel);
    mano.scale.set(0.82, 1.1, 0.66);
    mano.position.y = -1.2;
    const pulgar = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.14, 6, 10), piel);
    pulgar.position.set(-0.13 * lado, -1.14, 0.12);
    pulgar.rotation.z = 0.5 * lado;
    [superior, antebrazo, puno, mano, pulgar].forEach((m) => { m.castShadow = m.receiveShadow = true; });
    codo.add(antebrazo, puno, mano, pulgar);
    hombro.add(superior, codo);
    cuerpo.add(hombro);
    brazos.push({ hombro, codo, lado });
  });

  // Piernas (pantalón del traje) y zapatos
  const pantalon = mat('#7a5646', { roughness: 0.8 });
  const cuero = mat('#2a1812', { roughness: 0.32, metalness: 0.1 });
  const piernas = [];
  [-1, 1].forEach((lado) => {
    const cadera = new THREE.Group();
    cadera.position.set(0.55 * lado, -1.55, 0);
    const pierna = new THREE.Mesh(new THREE.CapsuleGeometry(0.43, 1.05, 12, 24), pantalon);
    pierna.position.y = -0.85;
    const zapato = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 20), cuero);
    zapato.scale.set(0.86, 0.5, 1.3);
    zapato.position.set(0.03 * lado, -1.66, 0.22);
    const suela = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 24), mat('#140b08', { roughness: 0.9 }));
    suela.scale.set(1, 1, 1.5);
    suela.position.set(0.03 * lado, -1.86, 0.22);
    [pierna, zapato, suela].forEach((m) => { m.castShadow = m.receiveShadow = true; });
    cadera.add(pierna, zapato, suela);
    cuerpo.add(cadera);
    piernas.push({ cadera, lado });
  });
  cuerpo.userData = { brazos, piernas };

  // Cuello
  const cuello = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.27, 0.75, 32), mat(COLORES.piel, { roughness: 0.55 }));
  cuello.position.y = 0.88;
  cuello.castShadow = cuello.receiveShadow = true;
  cuerpo.add(cuello);

  // Cuello de la camisa (abierto adelante) y nudo de la corbata
  const camisa = mat(COLORES.beige, { roughness: 0.75, side: THREE.DoubleSide });
  const cuelloCamisa = new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.3, 0.2, 40, 1, true, 0.5, Math.PI * 2 - 1.0), camisa);
  cuelloCamisa.position.y = 0.66;
  cuelloCamisa.castShadow = true;
  cuerpo.add(cuelloCamisa);
  [-1, 1].forEach((lado) => { // puntas del cuello de la camisa
    const forma = new THREE.Shape();
    forma.moveTo(0, 0); forma.lineTo(0.17 * lado, 0.02); forma.lineTo(0.05 * lado, -0.16); forma.closePath();
    const punta = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: 0.02, bevelEnabled: false }), camisa);
    punta.position.set(0.035 * lado, 0.73, 0.27);
    punta.rotation.x = -0.35;
    punta.castShadow = true;
    cuerpo.add(punta);
  });
  const nudo = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 16), mat(COLORES.azul, { roughness: 0.55 }));
  nudo.scale.set(1, 1.15, 0.6);
  nudo.position.set(0, 0.6, 0.3);
  nudo.castShadow = true;
  cuerpo.add(nudo);

  return cuerpo;
}

// ----------------------------------------------------------
//  PERSONAJE COMPLETO
// ----------------------------------------------------------
export function crearPersonaje() {
  const grupo = new THREE.Group();
  const cuerpo = crearCuerpo();
  grupo.add(cuerpo);

  // La cabeza gira desde la parte alta del cuello
  const pivote = new THREE.Group();
  pivote.position.y = 1.0;
  const { cabeza, ojos, parpados } = crearCabeza();
  cabeza.position.y = 0.42;
  pivote.add(cabeza);
  grupo.add(pivote);

  const { brazos, piernas } = cuerpo.userData;
  return { grupo, cuerpo, pivote, cabeza, ojos, parpados, brazos, piernas };
}
