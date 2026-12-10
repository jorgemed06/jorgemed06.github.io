// ==========================================================
//  SECCIÓN "CONTACTO"
//   - Mi avatar sosteniendo un cartel con mis redes (botones HTML encima)
//   - Formulario de contacto (FormSubmit -> mi Gmail)
// ==========================================================
import * as THREE from 'three';
import { crearPersonaje, COLORES } from './personaje.js';
import { mat, caja, sombra, crearVista, iniciarSeccion } from './vista3d.js';

const CORREO = 'jorgeluchomedina06@gmail.com';
const seccion = document.getElementById('contacto');
const cartelHTML = seccion.querySelector('.ct-cartel');
const reducirMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Medidas del cartel (en unidades 3D)
const CARTEL = { ancho: 3.3, alto: 3.1, centro: new THREE.Vector3(0, -1.0, 0.85) };

// Textura del cartel: cartulina beige con título
function texturaCartel() {
  const W = 660, H = 620;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = COLORES.beige; g.fillRect(0, 0, W, H);
  // fibras del cartón
  for (let i = 0; i < 2500; i++) {
    g.fillStyle = `rgba(145,104,85,${Math.random() * 0.06})`;
    g.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 3, 1);
  }
  g.strokeStyle = 'rgba(145,104,85,0.55)'; g.lineWidth = 4; g.setLineDash([14, 10]);
  g.strokeRect(22, 22, W - 44, H - 44);
  g.setLineDash([]);
  g.fillStyle = COLORES.azul; g.textAlign = 'center';
  g.font = '700 64px Syne, sans-serif';
  g.fillText('¡Hablemos!', W / 2, 108);
  g.fillStyle = COLORES.cafe; g.font = '600 24px Inter, sans-serif';
  g.fillText('ENCUÉNTRAME EN', W / 2, 150);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { textura: t, lienzo: c };
}

// ---------- Cinemática inversa de 2 huesos (hombro -> codo -> mano) ----------
const LARGO_BRAZO = 0.95, LARGO_ANTEBRAZO = 0.98;
const _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
function alcanzar(brazo, objetivoLocal, polo) {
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

function escenaCartel(v) {
  const { escena, camara } = v;
  escena.add(new THREE.HemisphereLight('#F3E3D4', '#0B2E74', 0.75));
  const llave = new THREE.DirectionalLight('#ffe8d2', 1.7);
  llave.position.set(3, 5, 6);
  escena.add(llave);
  const contraAzul = new THREE.DirectionalLight('#7f9ee8', 1.4);
  contraAzul.position.set(-5, 3, -4);
  escena.add(contraAzul);
  const contraCafe = new THREE.DirectionalLight('#e0a882', 1.0);
  contraCafe.position.set(5, 1, -3);
  escena.add(contraCafe);

  // Avatar
  const yo = crearPersonaje();
  escena.add(yo.grupo);
  escena.add(sombra(4.2, 2.2, 0, -3.46, 0.3));

  // Cartel: marco café + cara beige
  const cartel = new THREE.Group();
  const marco = mat('#5e4034', { roughness: 0.55 });
  const { ancho: A, alto: H } = CARTEL;
  cartel.add(caja(A + 0.16, H + 0.16, 0.1, marco, 0, 0, -0.02));
  const { textura } = texturaCartel();
  const cara = new THREE.Mesh(new THREE.PlaneGeometry(A, H), new THREE.MeshStandardMaterial({ map: textura, roughness: 0.85 }));
  cara.position.z = 0.035;
  cartel.add(cara);
  // cinta adhesiva en las esquinas superiores
  [-1, 1].forEach((lado) => {
    const cinta = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.16), new THREE.MeshStandardMaterial({ color: '#e9dcc6', roughness: 0.6, transparent: true, opacity: 0.85 }));
    cinta.position.set(lado * (A / 2 - 0.12), H / 2 - 0.05, 0.04);
    cinta.rotation.z = lado * -0.6;
    cartel.add(cinta);
  });
  escena.add(cartel);

  // Encuadre: cabeza arriba, cartel completo
  v.encuadrar = (aspecto) => {
    const tan = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
    const altoVisible = aspecto < 1 ? 5.9 : 6.4, anchoVisible = aspecto < 1 ? 4.4 : 5.6; // en celular, más cerca
    const lejos = Math.max(altoVisible / 2 / tan, anchoVisible / 2 / (tan * aspecto)) + 1;
    camara.position.set(0.25, 0.1, lejos);
    camara.lookAt(0, -0.35, 0);
  };
  camara.fov = 28;

  // Mouse: la cabeza mira al puntero
  const puntero = new THREE.Vector2(0, 0.3);
  let ultimoMov = -Infinity;
  v.lienzo.parentElement.addEventListener('pointermove', (e) => {
    const r = v.lienzo.getBoundingClientRect();
    puntero.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ultimoMov = performance.now();
  });
  const rayo = new THREE.Raycaster(), plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), -3), mira = new THREE.Vector3();
  const centroCabeza = new THREE.Vector3();

  // Botones HTML sobre el cartel
  const esquina = new THREE.Vector3();
  const aPantalla = (p) => { esquina.copy(p).project(camara); return [(esquina.x * 0.5 + 0.5) * v.ancho, (-esquina.y * 0.5 + 0.5) * v.alto]; };
  let ultimoCSS = '';

  let entrada = 0, giro = 0, incl = 0, proximoParpadeo = 2, parpadeo = 0, sacudida = 0, proximaSacudida = 6;
  v.alAbrir = () => { entrada = 0; };
  const objetivo = new THREE.Vector3();
  const [bIzq, bDer] = yo.brazos;
  // los codos apuntan hacia afuera: los brazos rodean el cartel como en el boceto
  const poloIzq = new THREE.Vector3(-1, 0.15, -0.25), poloDer = new THREE.Vector3(1, 0.15, -0.25);

  v.actualizar = (dt, t) => {
    const mov = reducirMovimiento ? 0 : 1;
    // Entrada: levanta el cartel con un pequeño rebote
    entrada = Math.min(1, entrada + dt / 1.1);
    const k = reducirMovimiento ? 1 : 1 + 2.4 * Math.pow(entrada - 1, 3) + 1.4 * Math.pow(entrada - 1, 2);
    // De vez en cuando sacude el cartel para llamar la atención
    if (t > proximaSacudida) { sacudida = 1; proximaSacudida = t + 7 + Math.random() * 4; }
    sacudida = Math.max(0, sacudida - dt * 1.6);
    cartel.position.copy(CARTEL.centro);
    cartel.position.y += (1 - k) * -1.6 + Math.sin(t * 1.6) * 0.04 * mov;
    cartel.rotation.z = (Math.sin(t * 1.1) * 0.018 + Math.sin(t * 22) * 0.05 * sacudida) * mov;
    cartel.rotation.x = -0.04;
    cartel.updateMatrixWorld();

    // Manos en los bordes del cartel (IK)
    yo.cuerpo.updateMatrixWorld();
    [[bIzq, -1, poloIzq], [bDer, 1, poloDer]].forEach(([brazo, lado, polo]) => {
      objetivo.set(lado * (A / 2 + 0.05), 0.2, 0.0).applyMatrix4(cartel.matrixWorld);
      yo.cuerpo.worldToLocal(objetivo);
      alcanzar(brazo, objetivo, polo);
    });

    // La cabeza mira al mouse (o pasea la mirada si no hay mouse)
    if (performance.now() - ultimoMov > 3500) puntero.set(Math.sin(t * 0.5) * 0.5, 0.25 + Math.sin(t * 0.8) * 0.15);
    rayo.setFromCamera(puntero, camara);
    rayo.ray.intersectPlane(plano, mira);
    yo.cabeza.getWorldPosition(centroCabeza);
    mira.sub(centroCabeza);
    const suave = 1 - Math.exp(-dt * 5);
    giro += (THREE.MathUtils.clamp(Math.atan2(mira.x, mira.z), -0.7, 0.7) - giro) * suave;
    incl += (THREE.MathUtils.clamp(-Math.atan2(mira.y, Math.hypot(mira.x, mira.z)), -0.35, 0.4) - incl) * suave;
    yo.pivote.rotation.set(incl, giro, -giro * 0.12 + Math.sin(t * 22) * 0.03 * sacudida);
    yo.ojos.forEach((o) => o.rotation.set(incl * 0.4, giro * 0.4, 0));
    const respira = Math.sin(t * 1.6) * mov;
    yo.cuerpo.scale.set(1 + respira * 0.004, 1 + respira * 0.006, 1);
    yo.grupo.position.y = Math.sin(t * 1.6) * 0.015 * mov;
    if (t > proximoParpadeo) { parpadeo = 1; proximoParpadeo = t + 2.5 + Math.random() * 3; }
    parpadeo = Math.max(0, parpadeo - dt * 7);
    yo.parpados.forEach((p) => { p.rotation.x = p.userData.abierto + Math.sin(parpadeo * Math.PI) * 1.85; });

    // Colocar los botones HTML sobre la zona libre del cartel
    const [x1, y1] = aPantalla(cartel.localToWorld(new THREE.Vector3(-A / 2 + 0.2, H / 2 - 0.98, 0.04)));
    const [x2, y2] = aPantalla(cartel.localToWorld(new THREE.Vector3(A / 2 - 0.2, -H / 2 + 0.18, 0.04)));
    const css = `left:${x1.toFixed(1)}px;top:${y1.toFixed(1)}px;width:${(x2 - x1).toFixed(1)}px;height:${(y2 - y1).toFixed(1)}px;transform:rotate(${(-cartel.rotation.z).toFixed(4)}rad)`;
    if (css !== ultimoCSS) { cartelHTML.style.cssText = css; ultimoCSS = css; }
  };
}

iniciarSeccion(seccion, () => [crearVista(document.getElementById('ct-escena'), seccion, escenaCartel)]);

// ==========================================================
//  FORMULARIO
// ==========================================================
const form = seccion.querySelector('.ct-form');
const estado = form.querySelector('.ct-estado');
const boton = form.querySelector('.ct-enviar');

function mostrarEstado(texto, tipo) {
  estado.textContent = texto;
  estado.dataset.tipo = tipo;
}

function validar() {
  let ok = true;
  form.querySelectorAll('[required]').forEach((campo) => {
    const valido = campo.checkValidity() && campo.value.trim() !== '';
    campo.closest('.ct-campo').classList.toggle('error', !valido);
    if (!valido && ok) { campo.focus(); ok = false; }
  });
  return ok;
}
form.addEventListener('input', (e) => {
  const campo = e.target.closest('.ct-campo');
  if (campo?.classList.contains('error') && e.target.checkValidity()) campo.classList.remove('error');
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (form.querySelector('[name="_honey"]').value) return; // bot
  if (!validar()) { mostrarEstado('Revisa los campos marcados.', 'error'); return; }
  const datos = Object.fromEntries(new FormData(form));
  boton.disabled = true;
  boton.classList.add('enviando');
  mostrarEstado('Enviando…', 'info');
  try {
    const r = await fetch(`https://formsubmit.co/ajax/${CORREO}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        Nombre: datos.nombre,
        Correo: datos.correo,
        Mensaje: datos.mensaje,
        _replyto: datos.correo,
        _subject: `Nuevo mensaje del portafolio — ${datos.nombre}`,
        _template: 'table',
        _captcha: 'false',
      }),
    });
    const respuesta = await r.json().catch(() => ({}));
    if (!r.ok || String(respuesta.success) === 'false') throw new Error(respuesta.message || 'Error');
    form.reset();
    mostrarEstado('¡Gracias! Tu mensaje fue enviado. Te responderé pronto.', 'exito');
  } catch {
    // Respaldo: abrir el correo del visitante con el mensaje ya escrito
    const cuerpo = encodeURIComponent(`${datos.mensaje}\n\n— ${datos.nombre} (${datos.correo})`);
    mostrarEstado('No se pudo enviar desde aquí. Te abrí tu correo con el mensaje listo para enviar.', 'error');
    window.location.href = `mailto:${CORREO}?subject=${encodeURIComponent('Contacto desde el portafolio')}&body=${cuerpo}`;
  } finally {
    boton.disabled = false;
    boton.classList.remove('enviando');
  }
});
