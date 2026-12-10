// ==========================================================
//  PERSONAJE 3D DE JORGE (construido con figuras de Three.js)
//  Cabeza, cara, pelo rizado y ropa casual (camisa de lino).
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
  const esferas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), materialPelo, puntos.length);
  const anillos = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.42, 8, 14), materialPelo, puntos.length);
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
//  ROPA: camisa de lino café, pantalón beige y tenis blancos
// ----------------------------------------------------------

// Tela de lino: hilos finos irregulares (se reutiliza en camisa y mangas)
function lienzoLino(T = 512, base = COLORES.cafe) {
  const c = document.createElement('canvas'); c.width = c.height = T;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, T, T);
  const azar = aleatorio(11);
  for (let y = 0; y < T; y += 2) { // hilos horizontales
    g.fillStyle = azar() < 0.5 ? `rgba(255,240,225,${0.03 + azar() * 0.05})` : `rgba(40,20,10,${0.03 + azar() * 0.06})`;
    g.fillRect(0, y, T, 1);
  }
  for (let x = 0; x < T; x += 2) { // hilos verticales
    g.fillStyle = azar() < 0.5 ? `rgba(255,240,225,${0.02 + azar() * 0.04})` : `rgba(40,20,10,${0.02 + azar() * 0.05})`;
    g.fillRect(x, 0, 1, T);
  }
  for (let i = 0; i < 700; i++) { // nudos típicos del lino
    g.fillStyle = `rgba(255,235,215,${0.05 + azar() * 0.08})`;
    g.fillRect(azar() * T, azar() * T, 4 + azar() * 14, 1.5);
  }
  return c;
}

function crearTexturaCamisa(puntos) {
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
  const linea = (ctx, pts) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => { const [a, b] = uv(x, y); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); });
    ctx.stroke();
  };

  // Tela de lino
  const lino = lienzoLino(512);
  for (let x = 0; x < T; x += 512) for (let y = 0; y < T; y += 512) c.drawImage(lino, x, y);
  r.fillStyle = '#808080'; r.fillRect(0, 0, T, T);

  // Cuello abierto (se ve la piel)
  const escote = [[-0.2, 0.6], [0.2, 0.6], [0.015, 0.16], [-0.015, 0.16]];
  forma(c, escote); c.fillStyle = COLORES.piel; c.fill();
  forma(r, escote); r.fillStyle = '#606060'; r.fill();

  // Tapeta de botones
  c.strokeStyle = 'rgba(45,24,14,0.5)'; c.lineWidth = 3;
  r.strokeStyle = '#b8b8b8'; r.lineWidth = 5;
  [-0.075, 0.075].forEach((x) => { linea(c, [[x * 0.4, 0.17], [x, -0.1], [x, -1.5]]); linea(r, [[x * 0.4, 0.17], [x, -0.1], [x, -1.5]]); });
  [-0.12, -0.52, -0.92, -1.3].forEach((y) => {
    const [a, b] = uv(0, y);
    c.beginPath(); c.arc(a, b, 8, 0, Math.PI * 2); c.fillStyle = '#e9d6c2'; c.fill();
    c.fillStyle = 'rgba(80,50,35,0.7)';
    c.fillRect(a - 3, b - 1, 2, 2); c.fillRect(a + 1, b - 1, 2, 2);
    r.beginPath(); r.arc(a, b, 8, 0, Math.PI * 2); r.fillStyle = '#e0e0e0'; r.fill();
  });

  // Bolsillo en el pecho
  const bolsillo = [[0.3, -0.08], [0.62, -0.08], [0.62, -0.5], [0.46, -0.56], [0.3, -0.5]];
  c.save(); forma(c, bolsillo); c.clip();
  c.fillStyle = 'rgba(40,20,10,0.08)'; c.fillRect(0, 0, T, T); c.restore();
  c.setLineDash([5, 4]); c.strokeStyle = 'rgba(243,227,212,0.45)'; c.lineWidth = 2;
  forma(c, bolsillo); c.stroke(); c.setLineDash([]);
  c.strokeStyle = 'rgba(40,20,10,0.45)'; c.lineWidth = 3; linea(c, [[0.3, -0.12], [0.62, -0.12]]);
  forma(r, bolsillo); r.strokeStyle = '#b0b0b0'; r.lineWidth = 6; r.stroke();

  // Arrugas naturales del lino (sobre todo en la cintura)
  const azar = aleatorio(31);
  for (let i = 0; i < 26; i++) {
    const x = (azar() - 0.5) * 1.7, y = -0.95 - azar() * 0.5;
    const pts = [[x, y], [x + (azar() - 0.5) * 0.18, y - 0.18 - azar() * 0.2]];
    c.strokeStyle = `rgba(40,20,10,${0.12 + azar() * 0.12})`; c.lineWidth = 2 + azar() * 3; linea(c, pts);
    c.strokeStyle = 'rgba(255,235,215,0.08)'; c.lineWidth = 2; linea(c, pts.map(([a, b]) => [a + 0.02, b]));
    r.strokeStyle = '#a0a0a0'; r.lineWidth = 5; linea(r, pts);
  }
  for (let i = 0; i < 10; i++) { // pliegues junto a los brazos
    const lado = i % 2 ? 1 : -1, y = 0.1 - azar() * 0.6;
    linea(c, [[lado * 0.7, y], [lado * 0.5, y - 0.12]]);
  }

  const mapa = new THREE.CanvasTexture(lienzo);
  mapa.colorSpace = THREE.SRGBColorSpace;
  mapa.anisotropy = 8;
  return { mapa, mapaRelieve: new THREE.CanvasTexture(relieve) };
}

function crearCuerpo() {
  const cuerpo = new THREE.Group();

  // Perfil de la camisa (más delgado) girado alrededor del eje Y
  const curva = new THREE.SplineCurve([
    new THREE.Vector2(0.0, 0.62), new THREE.Vector2(0.28, 0.62), new THREE.Vector2(0.5, 0.57),
    new THREE.Vector2(0.76, 0.45), new THREE.Vector2(0.93, 0.22), new THREE.Vector2(0.98, -0.2),
    new THREE.Vector2(0.96, -0.85), new THREE.Vector2(0.92, -1.3), new THREE.Vector2(0.87, -1.5),
    new THREE.Vector2(0.5, -1.6), new THREE.Vector2(0.0, -1.62),
  ]);
  const puntos = curva.getSpacedPoints(110);
  const { mapa, mapaRelieve } = crearTexturaCamisa(puntos);
  const tela = mat('#ffffff', { map: mapa, bumpMap: mapaRelieve, bumpScale: 1.4, roughness: 0.92 });
  const torso = new THREE.Mesh(new THREE.LatheGeometry([...puntos].reverse(), 128, Math.PI, Math.PI * 2), tela);
  torso.scale.z = 0.64;
  torso.castShadow = torso.receiveShadow = true;
  cuerpo.add(torso);

  // Mangas de lino remangadas + antebrazos
  const texLino = new THREE.CanvasTexture(lienzoLino(256));
  texLino.colorSpace = THREE.SRGBColorSpace;
  texLino.wrapS = texLino.wrapT = THREE.RepeatWrapping;
  const telaManga = mat('#ffffff', { map: texLino, roughness: 0.92 });
  const piel = mat(COLORES.piel, { roughness: 0.68 });
  const brazos = [];
  [-1, 1].forEach((lado) => {
    const hombro = new THREE.Group();
    hombro.position.set(0.88 * lado, 0.06, -0.03);
    hombro.rotation.z = 0.12 * lado;
    const manga = new THREE.Mesh(new THREE.CapsuleGeometry(0.235, 0.72, 12, 24), telaManga);
    manga.position.y = -0.48;
    const codo = new THREE.Group();
    codo.position.y = -0.95;
    const remango = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.075, 12, 28), telaManga);
    remango.rotation.x = Math.PI / 2;
    remango.position.y = 0.02;
    const antebrazo = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.62, 10, 20), piel);
    antebrazo.position.y = -0.42;
    const mano = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), piel);
    mano.scale.set(0.82, 1.1, 0.66);
    mano.position.y = -0.98;
    const pulgar = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.12, 6, 10), piel);
    pulgar.position.set(-0.11 * lado, -0.93, 0.1);
    pulgar.rotation.z = 0.5 * lado;
    [manga, remango, antebrazo, mano, pulgar].forEach((m) => { m.castShadow = m.receiveShadow = true; });
    codo.add(remango, antebrazo, mano, pulgar);
    hombro.add(manga, codo);
    cuerpo.add(hombro);
    brazos.push({ hombro, codo, lado });
  });

  // Cadera con pantalón beige y cinturón café
  const pantalon = mat(COLORES.beige, { roughness: 0.85 });
  const cadera = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.8, 0.55, 40), pantalon);
  cadera.position.y = -1.8;
  cadera.scale.z = 0.66;
  cadera.castShadow = cadera.receiveShadow = true;
  cuerpo.add(cadera);
  const cinturon = new THREE.Mesh(new THREE.CylinderGeometry(0.865, 0.865, 0.13, 40), mat('#4e3226', { roughness: 0.45 }));
  cinturon.position.y = -1.58;
  cinturon.name = 'cinturon';
  cinturon.scale.z = 0.67;
  cuerpo.add(cinturon);
  const hebilla = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.04), mat('#d9b48f', { metalness: 0.7, roughness: 0.3 }));
  hebilla.position.set(0, -1.58, 0.585);
  hebilla.name = 'hebilla';
  cuerpo.add(hebilla);

  // Piernas y tenis blancos
  const suelaMat = mat('#e4ded5', { roughness: 0.7 });
  const tenisMat = mat('#fbfaf7', { roughness: 0.45 });
  const piernas = [];
  [-1, 1].forEach((lado) => {
    const articulacion = new THREE.Group();
    articulacion.position.set(0.42 * lado, -1.76, 0);
    const pierna = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 1.0, 12, 24), pantalon);
    pierna.position.y = -0.86;
    const basta = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.35, 0.12, 24), pantalon); // dobladillo
    basta.position.y = -1.43;
    const tenis = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 20), tenisMat);
    tenis.scale.set(0.72, 0.44, 1.18);
    tenis.position.set(0.02 * lado, -1.64, 0.2);
    const suela = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.1, 24), suelaMat);
    suela.scale.set(1, 1, 1.6);
    suela.position.set(0.02 * lado, -1.84, 0.2);
    const cordones = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.3), mat(COLORES.cafe, { roughness: 0.8 }));
    cordones.position.set(0.02 * lado, -1.46, 0.34);
    cordones.rotation.x = 0.35;
    [pierna, basta, tenis, suela].forEach((m) => { m.castShadow = m.receiveShadow = true; });
    articulacion.add(pierna, basta, tenis, suela, cordones);
    cuerpo.add(articulacion);
    piernas.push({ cadera: articulacion, lado });
  });
  cuerpo.userData = { brazos, piernas };

  // Cuello
  const cuello = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.27, 0.75, 32), mat(COLORES.piel, { roughness: 0.6 }));
  cuello.position.y = 0.88;
  cuello.castShadow = cuello.receiveShadow = true;
  cuerpo.add(cuello);

  // Cuello de la camisa: tira trasera abierta adelante + dos puntas caídas
  const telaCuello = mat('#ffffff', { map: texLino, roughness: 0.92, side: THREE.DoubleSide });
  const tira = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.31, 0.2, 40, 1, true, 0.75, Math.PI * 2 - 1.5), telaCuello);
  tira.position.y = 0.68;
  tira.castShadow = true;
  cuerpo.add(tira);
  [-1, 1].forEach((lado) => {
    const f = new THREE.Shape();
    f.moveTo(0, 0); f.lineTo(0.24 * lado, 0.03); f.lineTo(0.16 * lado, -0.26); f.closePath();
    const punta = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.025, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }), telaCuello);
    punta.position.set(0.17 * lado, 0.72, 0.2);
    punta.rotation.set(-0.55, 0.45 * lado, 0);
    punta.castShadow = true;
    cuerpo.add(punta);
  });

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
