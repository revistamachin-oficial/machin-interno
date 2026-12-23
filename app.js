// =====================================================================
//  MACHIN INTERNO · v2.1
//  Portada, Agenda (eventos y redes), Practicantes, Merch, Dinero y Equipo
// =====================================================================
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { CONFIG } from './config.js';

const app = document.getElementById('app');
const modal = document.getElementById('modal');
const modalBody = document.getElementById('modal-body');

// ---------- Textos fijos --------------------------------------------
const ROLES = {
  directora: 'Dirección general',
  codirector: 'Dirección general',
  coordinador: 'Coordinación de prácticas',
  colaborador: 'Colaborador/a',
  practicante: 'Practicante',
};
// Cómo se ve cada rol en la lista de Equipo (las dos direcciones se distinguen por el dinero)
const ROL_OPCION = { directora: 'Dirección general', codirector: 'Dirección general (sin dinero)', coordinador: 'Coordinación de prácticas', colaborador: 'Colaborador/a', practicante: 'Practicante' };
// Lo que cada rol puede hacer (se muestra al registrarse, al aprobar y en el perfil)
const ROL_AYUDA = {
  directora: 'Acceso total: dinero, merch, agenda, practicantes y equipo.',
  codirector: 'Agenda y redes, colaboradores, practicantes y su chat, merch con costos y gastos. No ve saldos, ventas ni ganancias.',
  coordinador: 'Agenda y coberturas, colaboradores, asigna y revisa tareas, horas y reportes, y chat de prácticas. No ve dinero.',
  colaborador: 'Ve la agenda y se apunta a coberturas. Si es staff de stand, también registra ventas.',
  practicante: 'Ve sus tareas, la agenda completa, el chat, y registra horas y reportes. Gestión de redes también arma el calendario de redes.',
};
const PUESTOS = {
  redaccion: {
    nombre: 'Reportero/a editorial', area: 'Periodismo cultural y redacción', color: 'lila', supervisa: 'Coordinación de prácticas',
    resumen: 'Investiga, redacta y edita textos sobre la escena musical y cultural, desde la propuesta del tema hasta la publicación.',
    hace: ['Proponer temas: artistas, lanzamientos y eventos', 'Redactar crónicas, notas y entrevistas', 'Escribir Suena MACHIN, Agenda cultural y Cine en breve', 'Adaptar cada texto a su plataforma y al portal web', 'Ir a coberturas con el equipo de foto y video'],
  },
  redes: {
    nombre: 'Gestión de redes', area: 'Redes sociales y comunidad digital', color: 'azul', supervisa: 'Dirección general',
    resumen: 'Planea, programa y da seguimiento a las publicaciones de cada red, coordina el material con las demás áreas y atiende a la comunidad.',
    hace: ['Llevar el calendario de redes (Agenda → Redes)', 'Pedir y juntar el material de cada cobertura', 'Adaptar cada contenido al formato de cada red', 'Programar en Meta Business Suite y TikTok', 'Atender comentarios y medir resultados cada mes'],
  },
  fotografia: {
    nombre: 'Fotografía', area: 'Creación de contenido audiovisual', color: 'rojo', supervisa: 'Coordinación de prácticas',
    resumen: 'Cubre conciertos, festivales y eventos culturales en foto: planea la cobertura, toma, selecciona, edita y entrega.',
    hace: ['Cubrir eventos en foto (te apuntas en la Agenda)', 'Planear la lista de tomas de cada cobertura', 'Seleccionar y editar: selección para IG, galería para FB y web', 'Hacer sesiones a artistas y proyectos', 'Respaldar en Drive con nombre y crédito'],
  },
  video: {
    nombre: 'Video', area: 'Creación de contenido audiovisual', color: 'rojo', supervisa: 'Coordinación de prácticas',
    resumen: 'Graba y edita reels, TikToks, Shorts, entrevistas y coberturas en video.',
    hace: ['Cubrir eventos en video (te apuntas en la Agenda)', 'Editar reels, TikToks y Shorts verticales', 'Grabar y editar entrevistas', 'Apoyar sesiones en vivo y piezas para YouTube', 'Respaldar en Drive con nombre y crédito'],
  },
};
const TIPOS = {
  fotografia: 'Fotografía',
  video: 'Video',
  redaccion: 'Redacción',
  stand: 'Staff de stand',
};
const PERMISOS = {
  ver_inventario: 'Ver piezas disponibles y precios',
  registrar_ventas: 'Registrar ventas',
  ver_costos: 'Ver costos de producción',
  ver_gastos: 'Ver gastos',
  registrar_gastos: 'Registrar gastos',
  ver_ventas: 'Ver todas las ventas, ingresos y ganancias',
  ver_saldos: 'Ver saldos (efectivo y tarjeta) y depósitos',
  editar_inventario: 'Editar productos, existencias y precios',
  gestionar_eventos: 'Crear y editar eventos y coberturas',
  gestionar_redes: 'Editar el calendario de redes',
  ver_practicantes: 'Ver las tareas de los practicantes',
  gestionar_tareas: 'Asignar y revisar tareas de practicantes',
  ver_colaboradores: 'Ver la sección Colaboradores',
  usar_chat: 'Usar el chat de prácticas',
};
// Texto llano de lo que cada permiso deja hacer (perfil)
const PUEDES = {
  ver_agenda: 'Ver la Agenda (eventos y redes) y apuntarte a coberturas',
  gestionar_eventos: 'Crear y editar eventos, entregables y confirmar quién cubre',
  gestionar_redes: 'Armar el calendario de redes',
  ver_practicantes: 'Ver el avance de los practicantes',
  gestionar_tareas: 'Asignar, aprobar y pedir correcciones a las tareas',
  registrar_ventas: 'Registrar ventas con el botón +',
  ver_inventario: 'Ver el merch disponible y sus precios',
  ver_costos: 'Ver costos de producción y ganancia por pieza',
  editar_inventario: 'Capturar piezas y cambiar precios',
  ver_gastos: 'Ver los gastos',
  registrar_gastos: 'Registrar gastos y gastos fijos',
  ver_ventas: 'Ver ventas, ingresos y cortes por evento',
  ver_saldos: 'Ver saldos de efectivo y tarjeta',
  gestionar_equipo: 'Aprobar personas y dar accesos',
  ver_colaboradores: 'Ver a los colaboradores y sus coberturas',
  usar_chat: 'Usar el chat de prácticas (grupo y mensajes directos)',
};
const CATEGORIAS = {
  camiseta: 'Camisetas', llavero: 'Llaveros', sticker: 'Stickers',
  pack: 'Packs', postcard: 'AFTERFLASH', otro: 'Otros',
};
const COLORES = { rojo: '#EA5746', lila: '#A481B1', azul: '#2F65C7', negro: '#000000' };
const CAT_GASTOS = [
  'Producción de merch', 'Plataformas y suscripciones', 'Registro de marca',
  'Eventos y stands', 'Transporte', 'Material y equipo', 'Otro',
];
// Agenda
const EST_EVENTO = { propuesto: 'Propuesto', confirmado: 'Confirmado', realizado: 'Realizado', entregado: 'Material entregado', publicado: 'Publicado', cancelado: 'Cancelado' };
const ACRED = { no_aplica: 'No aplica', por_solicitar: 'Por solicitar', solicitada: 'Solicitada', acreditado: 'Acreditado', rechazada: 'Rechazada' };
const TIPOS_EVENTO = { cobertura: 'Cobertura', difundir: 'Solo difundir', patrocinio: 'Patrocinio' };
const ENTREGAS = { foto: 'Foto', video: 'Video / reel', historias: 'Historias', redaccion: 'Redacción' };
const EST_ENTREGA = { pendiente: 'Pendiente', en_proceso: 'En proceso', entregado: 'Entregado', publicado: 'Publicado' };
const EST_TAREA = { pendiente: 'Pendiente', en_proceso: 'En proceso', en_revision: 'En revisión', con_correcciones: 'Con correcciones', aprobada: 'Aprobada' };
const PLATAFORMAS = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube' };
const FORMATOS = ['Reel', 'Carrusel', 'Historia', 'Post', 'Video', 'Short', 'Galería', 'En vivo'];
const SECCIONES = ['Suena MACHIN', 'Crónicas', 'Noticias', 'Agenda cultural', 'Cine en breve', 'Entrevistas', 'Cobertura', 'Merch'];
const EST_PUB = { idea: 'Idea', produccion: 'En producción', revision: 'En revisión', aprobado: 'Aprobado', programado: 'Programado', publicado: 'Publicado' };
// Color de cada estado (clase .chip)
const TONO = {
  propuesto: 'gris', confirmado: 'azul', realizado: 'lila', entregado: 'lila', publicado: 'verde', cancelado: 'gris',
  pendiente: 'gris', en_proceso: 'azul', en_revision: 'lila', con_correcciones: 'rojo', aprobada: 'verde',
  idea: 'gris', produccion: 'azul', revision: 'lila', aprobado: 'verde', programado: 'azul',
  no_aplica: 'gris', por_solicitar: 'rojo', solicitada: 'lila', acreditado: 'verde', rechazada: 'gris',
};
const chip = (estado, texto) => `<span class="chip ${TONO[estado] || 'gris'}">${esc(texto)}</span>`;

// ---------- Utilidades -------------------------------------------------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dinero = (n) => {
  const v = Number(n) || 0;
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }).format(v);
};
const fechaLarga = (d = new Date()) => new Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(d);
const fechaCorta = (d) => new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: '2-digit' }).format(new Date(d));
const hora = (d) => new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit' }).format(new Date(d));
const hoyISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const inicioDeHoy = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const iniciales = (n) => (n || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
const primerNombre = (n) => (n || '').trim().split(/\s+/)[0] || 'equipo';

// Fechas "solo día" (YYYY-MM-DD) sin brincos de zona horaria
const dia = (s) => new Date(String(s).slice(0, 10) + 'T12:00:00');
const isoDia = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
const sumarDias = (s, n) => { const d = dia(s); d.setDate(d.getDate() + n); return isoDia(d); };
const diasEntre = (a, b) => Math.round((dia(b) - dia(a)) / 864e5);
const fechaDia = (s) => new Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric', month: 'short' }).format(dia(s));
const rangoDias = (ini, fin) => (fin && fin !== ini ? `${fechaDia(ini)} al ${fechaDia(fin)}` : fechaDia(ini));
const nombreMes = (m) => new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' }).format(dia(m + '-15'));
const cuandoEntrega = (s) => {
  const n = diasEntre(hoyISO(), s);
  if (n < 0) return `<span class="cero">Atrasada ${-n} día(s)</span>`;
  if (n === 0) return '<b>Hoy</b>';
  if (n === 1) return '<b>Mañana</b>';
  return `En ${n} días · ${fechaDia(s)}`;
};
const enlace = (url, texto = 'Abrir en Drive') => (url ? `<a class="btn-texto" href="${esc(url)}" target="_blank" rel="noopener">${esc(texto)} ↗</a>` : '');

// Directorio del equipo (nombre, Instagram y puesto de quien está activo)
let cacheDirectorio = null;
async function directorio() {
  if (cacheDirectorio) return cacheDirectorio;
  const { data, error } = await sb.rpc('directorio');
  if (error) throw error;
  cacheDirectorio = data || [];
  return cacheDirectorio;
}
const nombreDe = (dir, id) => dir.find((p) => p.id === id)?.nombre || '—';
const puestoDe = (p) => (p?.rol === 'practicante' && p.puesto_practica ? PUESTOS[p.puesto_practica]?.nombre : ROLES[p?.rol]) || '';

function avatarHTML(p, clase = '') {
  if (p?.avatar_url) return `<img class="avatar ${clase}" src="${esc(p.avatar_url)}" alt="">`;
  return `<span class="avatar ${clase}" aria-hidden="true">${esc(iniciales(p?.nombre))}</span>`;
}

let toastTimer;
function aviso(msg, mal = false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'visible' + (mal ? ' mal' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = ''), mal ? 5000 : 2600);
}

function errorTexto(e) {
  const m = e?.message || String(e);
  if (/Invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos.';
  if (/already registered/i.test(m)) return 'Ese correo ya tiene cuenta. Entra con tu contraseña.';
  if (/Password should be at least/i.test(m)) return 'La contraseña debe tener al menos 6 caracteres.';
  if (/Email not confirmed/i.test(m)) return 'Falta confirmar tu correo. Revisa tu bandeja de entrada.';
  if (/row-level security/i.test(m)) return 'No tienes permiso para hacer esto.';
  if (/rate limit/i.test(m)) return 'Demasiados intentos. Espera unos minutos.';
  return m;
}

// Trae todas las filas (Supabase entrega máximo 1000 por consulta)
async function todas(crearConsulta) {
  const salida = [];
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await crearConsulta().range(desde, desde + 999);
    if (error) throw error;
    salida.push(...data);
    if (data.length < 1000) break;
  }
  return salida;
}

// Exportar a Excel (carga la librería solo cuando se usa)
async function exportarExcel(nombreArchivo, hojas) {
  if (!window.XLSX) {
    await new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
      s.onload = ok; s.onerror = () => mal(new Error('No se pudo cargar el exportador de Excel'));
      document.head.appendChild(s);
    });
  }
  const libro = window.XLSX.utils.book_new();
  for (const [nombre, filas] of Object.entries(hojas)) {
    const hoja = window.XLSX.utils.json_to_sheet(filas.length ? filas : [{ '': 'Sin datos' }]);
    window.XLSX.utils.book_append_sheet(libro, hoja, nombre.slice(0, 31));
  }
  window.XLSX.writeFile(libro, `${nombreArchivo} ${hoyISO()}.xlsx`);
}

// ---------- Modal ------------------------------------------------------
function abrirModal(titulo, kicker, cuerpo, alMontar) {
  modalBody.innerHTML = `
    <div class="modal-cabeza">
      <div>${kicker ? `<p class="kicker">${esc(kicker)}</p>` : ''}<h3>${esc(titulo)}</h3></div>
      <button class="cerrar" data-cerrar aria-label="Cerrar">✕</button>
    </div>${cuerpo}`;
  modalBody.querySelectorAll('[data-cerrar]').forEach((b) => (b.onclick = cerrarModal));
  if (!modal.open) modal.showModal();
  alMontar?.(modalBody);
}
function cerrarModal() { if (modal.open) modal.close(); }
modal.addEventListener('click', (e) => { if (e.target === modal) cerrarModal(); });

// ---------- Estado -----------------------------------------------------
const E = { sesion: null, perfil: null, permisos: new Set(), carrito: new Map(), filtroMerch: 'todo',
  pasada: { on: false, fecha: '', hora: '12:00', descontar: true } };
const puede = (p) => E.permisos.has(p);

// ---------- Arranque ---------------------------------------------------
if (!CONFIG.SUPABASE_URL.startsWith('http')) {
  app.innerHTML = `<div class="acceso"><img class="logo-grande" src="logo-horizontal.png" alt="Revista MACHIN">
    <div class="hoja"><p class="kicker">Falta un paso</p><h3>Configura Supabase</h3>
    <p>Abre <b>config.js</b> y pega la Project URL y la publishable key de tu proyecto de Supabase.</p></div></div>`;
  throw new Error('Falta configurar config.js');
}

const sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY);

// Supabase avisa cuando alguien entra, sale o cambia su contraseña
sb.auth.onAuthStateChange((evento, sesion) => {
  if (evento === 'PASSWORD_RECOVERY') {
    E.recuperando = true; E.sesion = sesion; setTimeout(pantallaNuevaContrasena, 0); return;
  }
  if (evento === 'INITIAL_SESSION') {
    E.sesion = sesion; setTimeout(() => (sesion ? iniciar() : pantallaAcceso()), 0); return;
  }
  if (evento === 'SIGNED_OUT') {
    E.sesion = null; E.perfil = null; E.permisos = new Set(); E.carrito.clear(); setTimeout(() => pantallaAcceso(), 0); return;
  }
  if (evento === 'SIGNED_IN' && !E.recuperando && (!E.sesion || E.sesion.user.id !== sesion.user.id)) {
    E.sesion = sesion; setTimeout(iniciar, 0); return;
  }
  if (sesion) E.sesion = sesion;
});

async function cargarPerfil() {
  const uid = E.sesion.user.id;
  const [{ data: perfil, error }, { data: permisos }] = await Promise.all([
    sb.from('perfiles').select('*').eq('id', uid).maybeSingle(),
    sb.rpc('mis_permisos'),
  ]);
  if (error) throw error;
  E.perfil = perfil;
  E.permisos = new Set(permisos || []);
}

async function iniciar() {
  try {
    await cargarPerfil();
  } catch (e) {
    app.innerHTML = `<div class="acceso"><div class="hoja"><h3>No se pudo cargar tu perfil</h3><p class="error">${esc(errorTexto(e))}</p>
      <button class="btn" onclick="location.reload()">Reintentar</button></div></div>`;
    return;
  }
  const p = E.perfil;
  if (!p) return pantallaEspera('Estamos creando tu perfil. Actualiza en unos segundos.');
  if (p.estado === 'desactivado') return pantallaEspera('Tu acceso a MACHIN Interno está desactivado. Si crees que es un error, escríbele a la dirección.', true);
  if (p.estado === 'pendiente') { const r = await sb.rpc('hay_codireccion'); E.hayCodir = !!r.data; }
  if (!p.perfil_completo) return pantallaPerfil(true);
  if (p.estado === 'pendiente') return pantallaEspera('Tu perfil está en revisión. La dirección de MACHIN lo aprobará pronto; cuando eso pase, aquí verás tu espacio de trabajo.');
  window.removeEventListener('hashchange', enrutar);
  window.addEventListener('hashchange', enrutar);
  enrutar();
}

// ---------- Pantallas de acceso ----------------------------------------
function pantallaAcceso(modo = 'entrar') {
  app.innerHTML = `
  <div class="acceso">
    <img class="logo-grande" src="logo-horizontal.png" alt="Revista MACHIN">
    <p class="lema">Edición interna · Documentamos · Filtramos · Presentamos</p>
    <div class="hoja">
      <div class="pestanas" role="tablist">
        <button data-modo="entrar" class="${modo === 'entrar' ? 'activo' : ''}">Entrar</button>
        <button data-modo="registro" class="${modo === 'registro' ? 'activo' : ''}">Crear cuenta</button>
      </div>
      ${CONFIG.GOOGLE_LOGIN ? `<button class="btn papel bloque" id="google">Continuar con Google</button><div class="separador">o con correo</div>` : ''}
      <form id="form-acceso">
        ${modo === 'registro' ? `<label class="campo"><span>Nombre completo</span><input type="text" name="nombre" required autocomplete="name"></label>` : ''}
        <label class="campo"><span>Correo</span><input type="email" name="email" required autocomplete="email"></label>
        <label class="campo"><span>Contraseña</span><input type="password" name="pass" required minlength="6" autocomplete="${modo === 'registro' ? 'new-password' : 'current-password'}">
          ${modo === 'registro' ? '<small>Mínimo 6 caracteres.</small>' : ''}</label>
        <p class="error" id="error-acceso"></p>
        <button class="btn rojo bloque" type="submit">${modo === 'registro' ? 'Crear mi cuenta' : 'Entrar'}</button>
      </form>
      ${modo === 'entrar' ? '<p style="text-align:center;margin:12px 0 0"><button class="btn-texto" id="olvide">Olvidé mi contraseña</button></p>' : '<p class="ayuda" style="margin:12px 0 0">Después de crear tu cuenta completarás tu perfil. La dirección lo revisa y lo aprueba.</p>'}
    </div>
  </div>`;
  app.querySelectorAll('[data-modo]').forEach((b) => (b.onclick = () => pantallaAcceso(b.dataset.modo)));
  app.querySelector('#google')?.addEventListener('click', () =>
    sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } }));
  app.querySelector('#olvide')?.addEventListener('click', async () => {
    const email = app.querySelector('[name=email]').value.trim();
    if (!email) return aviso('Escribe tu correo primero', true);
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    aviso(error ? errorTexto(error) : 'Te enviamos un correo para cambiar tu contraseña', !!error);
  });
  app.querySelector('#form-acceso').onsubmit = async (ev) => {
    ev.preventDefault();
    const f = new FormData(ev.target);
    const boton = ev.target.querySelector('button[type=submit]');
    const err = app.querySelector('#error-acceso');
    boton.disabled = true; err.textContent = '';
    const email = f.get('email').trim(); const password = f.get('pass');
    const r = modo === 'registro'
      ? await sb.auth.signUp({ email, password, options: { data: { nombre: f.get('nombre').trim() } } })
      : await sb.auth.signInWithPassword({ email, password });
    boton.disabled = false;
    if (r.error) { err.textContent = errorTexto(r.error); return; }
    if (modo === 'registro' && !r.data.session) {
      err.textContent = '';
      aviso('Revisa tu correo para confirmar tu cuenta');
    }
  };
}

function pantallaNuevaContrasena() {
  app.innerHTML = `<div class="acceso"><img class="logo-grande" src="logo-horizontal.png" alt="Revista MACHIN">
    <div class="hoja"><h3>Nueva contraseña</h3>
    <form id="f"><label class="campo"><span>Contraseña nueva</span><input type="password" name="p" minlength="6" required autocomplete="new-password"></label>
    <button class="btn rojo bloque">Guardar</button></form></div></div>`;
  app.querySelector('#f').onsubmit = async (ev) => {
    ev.preventDefault();
    const { error } = await sb.auth.updateUser({ password: new FormData(ev.target).get('p') });
    if (error) return aviso(errorTexto(error), true);
    E.recuperando = false;
    aviso('Contraseña actualizada'); history.replaceState(null, '', location.pathname); iniciar();
  };
}

function pantallaEspera(texto, mal = false) {
  app.innerHTML = `<div class="acceso"><img class="logo-grande" src="logo-horizontal.png" alt="Revista MACHIN">
    <div class="hoja" style="text-align:center">
      <span class="sticker ${mal ? 'negro' : ''}">${mal ? 'Acceso cerrado' : 'En revisión'}</span>
      <p style="margin:18px 0">${esc(texto)}</p>
      <div class="acciones" style="justify-content:center">
        ${mal ? '' : '<button class="btn" id="recargar">Actualizar</button><button class="btn papel" id="editar">Editar mi perfil</button>'}
        <button class="btn-texto" id="salir">Salir</button>
      </div></div></div>`;
  app.querySelector('#recargar')?.addEventListener('click', iniciar);
  app.querySelector('#editar')?.addEventListener('click', () => pantallaPerfil(true));
  app.querySelector('#salir').onclick = () => sb.auth.signOut();
}

// ---------- Perfil (registro y edición) ---------------------------------
const PAPELES = {
  colaborador: { titulo: 'Colaborador/a', sub: 'Foto, video, redacción o staff de stand' },
  practicante: { titulo: 'Practicante', sub: 'Prácticas profesionales UABC' },
  coordinador: { titulo: 'Coordinación de prácticas', sub: '' },
  codirector: { titulo: 'Dirección general', sub: '' },
};
const DEPARTAMENTOS = [
  ['redaccion', 'Periodismo cultural y redacción'],
  ['redes', 'Gestión de redes y comunidad'],
  ['fotografia', 'Creación de contenido: fotografía'],
  ['video', 'Creación de contenido: video'],
];

function programaHTML(clave, corto = false) {
  const x = PUESTOS[clave];
  if (!x) return '';
  return `<div class="programa ${x.color}">
    <p class="kicker">${esc(x.area)}</p><h3>${esc(x.nombre)}</h3>
    <p>${esc(x.resumen)}</p>
    ${corto ? '' : `<p class="kicker" style="margin-top:12px">Tus responsabilidades</p>`}
    <ul>${x.hace.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
    ${corto ? '' : `<p class="ayuda" style="margin:8px 0 0">Te supervisa: ${esc(x.supervisa)}</p>`}
  </div>`;
}

function formPerfilHTML(p) {
  const pendiente = p.estado === 'pendiente';
  const papel = p.rol_solicitado || '';
  return `
  <form id="form-perfil">
    <div style="display:flex;gap:14px;align-items:center;margin-bottom:16px">
      <span id="vista-foto">${avatarHTML(p, 'grande')}</span>
      <label class="btn papel chico">Subir foto<input type="file" accept="image/*" name="foto" hidden></label>
    </div>
    <label class="campo"><span>Nombre completo</span><input type="text" name="nombre" required value="${esc(p.nombre)}"></label>
    <div class="dos-col">
      <label class="campo"><span>Instagram</span><input type="text" name="instagram" placeholder="@usuario" value="${esc(p.instagram)}"></label>
      <label class="campo"><span>Teléfono</span><input type="tel" name="telefono" value="${esc(p.telefono)}"></label>
    </div>
    ${pendiente ? `
    <fieldset class="campo"><legend>¿Cuál es tu papel en MACHIN?</legend>
      <div class="papeles">${Object.entries(PAPELES).filter(([k]) => k !== 'codirector' || !E.hayCodir || papel === k).map(([k, x]) => `
        <label class="papel"><input type="radio" name="papel" value="${k}" ${papel === k ? 'checked' : ''} required>
          <span><b>${x.titulo}</b>${x.sub ? `<small>${x.sub}</small>` : ''}</span></label>`).join('')}
      </div>
    </fieldset>
    <fieldset class="campo" id="bloque-tipos"><legend>¿Qué haces?</legend><small>Puedes elegir más de uno.</small>
      <div class="opciones">${Object.entries(TIPOS).map(([k, v]) => `
        <label class="opcion"><input type="checkbox" name="tipos" value="${k}" ${p.tipos?.includes(k) ? 'checked' : ''}><span>${v}</span></label>`).join('')}
      </div>
    </fieldset>
    <fieldset class="campo" id="bloque-depto"><legend>Departamento de prácticas</legend>
      <div class="papeles">${DEPARTAMENTOS.map(([k, t]) => `
        <label class="papel ${PUESTOS[k].color}"><input type="radio" name="depto" value="${k}" ${p.puesto_solicitado === k ? 'checked' : ''}>
          <span><b>${t}</b><small>${esc(PUESTOS[k].nombre)}</small></span></label>`).join('')}
      </div>
      <div id="vista-programa"></div>
    </fieldset>
    <p class="ayuda" id="ayuda-papel"></p>` : ''}
    <p class="error" id="error-perfil"></p>
    <button class="btn rojo bloque" type="submit">${pendiente ? 'Enviar mi perfil' : 'Guardar perfil'}</button>
  </form>`;
}

async function reducirFoto(archivo) {
  const img = await createImageBitmap(archivo);
  const lado = 512; const escala = Math.min(1, lado / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * escala); c.height = Math.round(img.height * escala);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
}

function montarFormPerfil(raiz, alGuardar) {
  const form = raiz.querySelector('#form-perfil');
  const pendiente = E.perfil.estado === 'pendiente';
  let foto = null;
  form.foto.onchange = async () => {
    const f = form.foto.files[0]; if (!f) return;
    foto = await reducirFoto(f);
    raiz.querySelector('#vista-foto').innerHTML = `<img class="avatar grande" src="${URL.createObjectURL(foto)}" alt="">`;
  };
  const papel = () => form.querySelector('[name=papel]:checked')?.value || '';
  const depto = () => form.querySelector('[name=depto]:checked')?.value || '';
  const mostrar = () => {
    if (!pendiente) return;
    raiz.querySelector('#bloque-tipos').classList.toggle('oculto', papel() !== 'colaborador');
    raiz.querySelector('#bloque-depto').classList.toggle('oculto', papel() !== 'practicante');
    raiz.querySelector('#vista-programa').innerHTML = papel() === 'practicante' && depto() ? programaHTML(depto(), true) : '';
    raiz.querySelector('#ayuda-papel').textContent = papel() ? `En la app: ${ROL_AYUDA[papel()]} La dirección confirma tu papel al aprobarte.` : '';
  };
  form.querySelectorAll('[name=papel],[name=depto]').forEach((i) => (i.onchange = mostrar));
  mostrar();
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const boton = form.querySelector('[type=submit]'); boton.disabled = true;
    const err = raiz.querySelector('#error-perfil'); err.textContent = '';
    try {
      const datos = {
        nombre: form.nombre.value.trim(),
        instagram: form.instagram.value.trim().replace(/^([^@])/, '@$1') || null,
        telefono: form.telefono.value.trim() || null,
        perfil_completo: true,
      };
      if (pendiente) {
        if (!papel()) throw new Error('Elige tu papel en MACHIN.');
        if (papel() === 'practicante' && !depto()) throw new Error('Elige tu departamento de prácticas.');
        datos.rol_solicitado = papel();
        datos.puesto_solicitado = papel() === 'practicante' ? depto() : null;
        datos.tipos = papel() === 'colaborador' ? [...form.querySelectorAll('[name=tipos]:checked')].map((i) => i.value) : [];
        if (papel() === 'colaborador' && !datos.tipos.length) throw new Error('Marca al menos una cosa que haces.');
      }
      if (foto) {
        const ruta = `${E.sesion.user.id}/${Date.now()}.jpg`;
        const { error: eSubir } = await sb.storage.from('avatars').upload(ruta, foto, { contentType: 'image/jpeg' });
        if (eSubir) throw eSubir;
        datos.avatar_url = sb.storage.from('avatars').getPublicUrl(ruta).data.publicUrl;
      }
      const { error } = await sb.from('perfiles').update(datos).eq('id', E.sesion.user.id);
      if (error) throw error;
      await cargarPerfil();
      aviso('Perfil guardado');
      alGuardar?.();
    } catch (e) { err.textContent = errorTexto(e); }
    boton.disabled = false;
  };
}

function pantallaPerfil(registro) {
  app.innerHTML = `<div class="acceso"><img class="logo-grande" src="logo-horizontal.png" alt="Revista MACHIN">
    <div class="hoja"><p class="kicker">${registro ? 'Paso final' : 'Tu perfil'}</p><h3 style="margin-bottom:14px">${registro ? 'Completa tu perfil' : 'Editar perfil'}</h3>
    ${formPerfilHTML(E.perfil)}
    <p style="text-align:center;margin:12px 0 0"><button class="btn-texto" id="salir">Salir</button></p></div></div>`;
  montarFormPerfil(app, iniciar);
  app.querySelector('#salir').onclick = () => sb.auth.signOut();
}

// ---------- Rutas y cascarón -------------------------------------------
const verDinero = () => puede('ver_ventas') || puede('ver_saldos') || puede('ver_gastos');
const verTareas = () => puede('ver_practicantes') || E.perfil?.rol === 'practicante' || puede('usar_chat');
const RUTAS = {
  inicio: { titulo: 'Portada', ver: () => true, pintar: vistaInicio },
  agenda: { titulo: 'Agenda', ver: () => puede('ver_agenda'), pintar: vistaAgenda },
  colaboradores: { titulo: 'Colaboradores', ver: () => puede('ver_colaboradores'), pintar: vistaColaboradores },
  tareas: { titulo: () => (puede('ver_practicantes') ? 'Practicantes' : 'Prácticas'), ver: verTareas, pintar: vistaTareas },
  merch: { titulo: 'Merch', ver: () => puede('ver_inventario'), pintar: vistaMerch },
  dinero: { titulo: 'Dinero', ver: verDinero, pintar: vistaDinero },
  equipo: { titulo: 'Equipo', ver: () => puede('gestionar_equipo'), pintar: vistaEquipo },
  vender: { titulo: 'Vender', ver: () => puede('registrar_ventas'), pintar: vistaVender, oculta: true },
  perfil: { titulo: 'Perfil', ver: () => true, pintar: vistaPerfil, oculta: true },
};
const ALIAS = { caja: 'dinero', gastos: 'dinero' };

function enrutar() {
  cerrarModal();
  cacheDirectorio = null;
  let ruta = (location.hash.replace(/^#\/?/, '') || 'inicio').split('?')[0];
  ruta = ALIAS[ruta] || ruta;
  if (!RUTAS[ruta] || !RUTAS[ruta].ver()) ruta = 'inicio';
  const p = E.perfil;
  const titulo = (r) => (typeof r.titulo === 'function' ? r.titulo() : r.titulo);
  app.innerHTML = `
  <header class="cabecera">
    <div class="cabecera-arriba">
      <a href="#/inicio" aria-label="Portada"><img class="logo" src="logo-horizontal.png" alt="Revista MACHIN"></a>
      <a class="yo" href="#/perfil">${esc(primerNombre(p.nombre))} ${avatarHTML(p)}</a>
    </div>
    <div class="folio"><span>Edición interna</span><span>${esc(fechaLarga())}</span></div>
    <nav class="indice" aria-label="Secciones"><ul>
      ${Object.entries(RUTAS).filter(([, r]) => r.ver() && !r.oculta).map(([k, r]) =>
        `<li><a href="#/${k}" class="${k === ruta ? 'activo' : ''}">${titulo(r)}</a></li>`).join('')}
    </ul></nav>
  </header>
  <main class="pagina" id="vista"><div class="cargando" style="min-height:40vh"><p>Cargando…</p></div></main>
  ${puede('registrar_ventas') && ruta !== 'vender' ? '<a class="fab" href="#/vender" aria-label="Registrar una venta"><span aria-hidden="true">+</span><small>Venta</small></a>' : ''}`;
  app.querySelector('.indice a.activo')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  avisarNoLeidos();
  const vista = app.querySelector('#vista');
  RUTAS[ruta].pintar(vista).catch((e) => {
    console.error(e);
    vista.innerHTML = `<p class="error">Algo salió mal: ${esc(errorTexto(e))}</p><button class="btn" onclick="location.reload()">Recargar</button>`;
  });
}
const recargarVista = () => enrutar();

// ---------- Datos comunes ------------------------------------------------
async function cargarCatalogo() {
  const consultas = [
    sb.from('productos').select('*, variantes(*)').order('orden'),
    sb.rpc('existencias'),
  ];
  if (puede('ver_costos')) consultas.push(sb.from('costos').select('*'));
  const [rp, re, rc] = await Promise.all(consultas);
  if (rp.error) throw rp.error;
  if (re.error) throw re.error;
  const disp = new Map((re.data || []).map((x) => [x.variante_id, x.disponibles]));
  const costos = new Map((rc?.data || []).map((x) => [x.variante_id, Number(x.costo_produccion)]));
  const productos = rp.data.map((p) => ({
    ...p,
    variantes: p.variantes.sort((a, b) => a.orden - b.orden || a.etiqueta.localeCompare(b.etiqueta, 'es', { numeric: true }))
      .map((v) => ({ ...v, disponibles: disp.get(v.id) ?? 0, costo: costos.has(v.id) ? costos.get(v.id) : null })),
  }));
  return productos;
}

async function calcularSaldos() {
  const [ventas, gastos, caja] = await Promise.all([
    todas(() => sb.from('ventas').select('metodo,total')),
    todas(() => sb.from('gastos').select('metodo,monto')),
    todas(() => sb.from('caja_movimientos').select('efectivo,tarjeta')),
  ]);
  let efectivo = 0, tarjeta = 0;
  ventas.forEach((v) => (v.metodo === 'efectivo' ? (efectivo += +v.total) : (tarjeta += +v.total)));
  gastos.forEach((g) => (g.metodo === 'efectivo' ? (efectivo -= +g.monto) : (tarjeta -= +g.monto)));
  caja.forEach((c) => { efectivo += +c.efectivo; tarjeta += +c.tarjeta; });
  return { efectivo, tarjeta, total: efectivo + tarjeta };
}

const puntoColor = (c) => (c && COLORES[c] ? `<span class="punto" style="background:${COLORES[c]}"></span>` : '');
const claseStock = (n) => (n <= 0 ? 'cero' : n <= 2 ? 'poco' : '');

// =====================================================================
//  CALENDARIO (se usa en Portada y en Agenda)
// =====================================================================
async function cargarAgenda(desde, hasta, filtro) {
  const salida = [];
  const [re, rp] = await Promise.all([
    filtro === 'redes' ? null : sb.from('eventos').select('*').gte('fecha_inicio', sumarDias(desde, -15)).lte('fecha_inicio', hasta).order('fecha_inicio'),
    filtro === 'eventos' ? null : sb.from('publicaciones').select('*').gte('fecha', desde).lte('fecha', hasta).order('fecha'),
  ]);
  if (re?.error) throw re.error;
  if (rp?.error) throw rp.error;
  (re?.data || []).forEach((e) => salida.push({ clase: 'evento', id: e.id, ini: e.fecha_inicio, fin: e.fecha_fin || e.fecha_inicio, titulo: e.nombre, dato: e }));
  (rp?.data || []).forEach((p) => salida.push({ clase: 'redes', id: p.id, ini: p.fecha, fin: p.fecha, titulo: p.titulo, dato: p }));
  return salida.filter((i) => i.fin >= desde && i.ini <= hasta).sort((a, b) => a.ini.localeCompare(b.ini));
}

function filaAgendaHTML(i, conFecha = true) {
  if (i.clase === 'evento') {
    const e = i.dato;
    return `<li class="clic" data-item="evento:${i.id}"><span class="marca evento" aria-hidden="true"></span>
      <span class="crece"><b>${esc(e.nombre)}</b><br><span class="sub">${conFecha ? rangoDias(e.fecha_inicio, e.fecha_fin) + ' · ' : ''}${esc([e.lugar, e.ciudad].filter(Boolean).join(', ') || 'Lugar por confirmar')}</span></span>
      ${chip(e.estado, EST_EVENTO[e.estado])}</li>`;
  }
  const p = i.dato;
  return `<li class="clic" data-item="redes:${i.id}"><span class="marca redes" aria-hidden="true"></span>
    <span class="crece"><b>${esc(p.titulo)}</b><br><span class="sub">${conFecha ? fechaDia(p.fecha) + ' · ' : ''}${esc([PLATAFORMAS[p.plataforma], p.formato, p.seccion].filter(Boolean).join(' · '))}</span></span>
    ${chip(p.estado, EST_PUB[p.estado])}</li>`;
}

function enlazarFilasAgenda(raiz, items) {
  raiz.querySelectorAll('[data-item]').forEach((li) => (li.onclick = () => {
    const [clase, id] = li.dataset.item.split(':');
    if (clase === 'evento') modalEvento(id);
    else modalPublicacion(items.find((x) => x.clase === 'redes' && x.id === id)?.dato);
  }));
}

async function montarCalendario(cont, { compacto }) {
  const est = (E.agenda ??= { mes: hoyISO().slice(0, 7), sel: hoyISO(), filtro: 'todo' });
  const pintar = async () => {
    const desde = est.mes + '-01';
    const d0 = dia(desde);
    const hasta = isoDia(new Date(d0.getFullYear(), d0.getMonth() + 1, 0));
    cont.innerHTML = `<div class="cargando" style="min-height:200px"><p>Cargando calendario…</p></div>`;
    let items;
    try { items = await cargarAgenda(desde, hasta, est.filtro); }
    catch (e) { cont.innerHTML = `<p class="error">${esc(errorTexto(e))}</p>`; return; }
    const blancos = (d0.getDay() + 6) % 7;
    const total = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
    const hoy = hoyISO();
    const celdas = [];
    for (let i = 0; i < blancos; i++) celdas.push('<span class="dia vacio-dia"></span>');
    for (let n = 1; n <= total; n++) {
      const iso = `${est.mes}-${String(n).padStart(2, '0')}`;
      const del = items.filter((i) => i.ini <= iso && i.fin >= iso);
      celdas.push(`<button class="dia ${iso === hoy ? 'hoy' : ''} ${iso === est.sel ? 'sel' : ''} ${del.length ? 'con' : ''}" data-dia="${iso}" aria-label="${fechaDia(iso)}: ${del.length} pendiente(s)">
        <span class="n">${n}</span>
        <span class="marcas">${del.slice(0, 4).map((i) => `<i class="${i.clase}"></i>`).join('')}</span>
        ${compacto ? '' : `<span class="txt">${del.slice(0, 2).map((i) => esc(i.titulo)).join('<br>')}${del.length > 2 ? `<br>+${del.length - 2}` : ''}</span>`}
      </button>`);
    }
    const delDia = items.filter((i) => i.ini <= est.sel && i.fin >= est.sel);
    const lista = compacto
      ? (delDia.length ? `<ul class="lista">${delDia.map((i) => filaAgendaHTML(i, false)).join('')}</ul>` : `<p class="vacio">Nada en la agenda este día.</p>`)
      : (items.length ? `<ul class="lista">${items.map((i) => filaAgendaHTML(i)).join('')}</ul>` : `<p class="vacio">Nada en la agenda este mes.</p>`);
    cont.innerHTML = `
      <div class="filtros" role="tablist">${[['todo', 'Todo'], ['eventos', 'Eventos'], ['redes', 'Redes']].map(([k, t]) =>
        `<button data-filtro="${k}" class="${est.filtro === k ? 'activo' : ''}">${t}</button>`).join('')}</div>
      <div class="calendario ${compacto ? 'compacto' : ''}">
        <div class="cal-cabeza"><button class="btn papel chico" data-mover="-1" aria-label="Mes anterior">‹</button>
          <h3>${esc(nombreMes(est.mes))}</h3>
          <button class="btn papel chico" data-mover="1" aria-label="Mes siguiente">›</button></div>
        <div class="semana">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x) => `<span>${x}</span>`).join('')}</div>
        <div class="dias">${celdas.join('')}</div>
        <p class="leyenda"><span><i class="evento"></i> Eventos</span><span><i class="redes"></i> Redes</span></p>
      </div>
      <p class="kicker" style="margin-top:14px">${compacto ? esc(fechaDia(est.sel)) : 'En ' + esc(nombreMes(est.mes))}</p>
      ${lista}`;
    cont.querySelectorAll('[data-filtro]').forEach((b) => (b.onclick = () => { est.filtro = b.dataset.filtro; pintar(); }));
    cont.querySelectorAll('[data-mover]').forEach((b) => (b.onclick = () => {
      const d = dia(est.mes + '-01'); d.setMonth(d.getMonth() + Number(b.dataset.mover));
      est.mes = isoDia(d).slice(0, 7);
      est.sel = est.mes === hoy.slice(0, 7) ? hoy : est.mes + '-01';
      pintar();
    }));
    cont.querySelectorAll('[data-dia]').forEach((b) => (b.onclick = () => {
      est.sel = b.dataset.dia;
      if (compacto) pintar();
      else {
        const del = items.filter((i) => i.ini <= est.sel && i.fin >= est.sel);
        if (del.length === 1) { if (del[0].clase === 'evento') modalEvento(del[0].id); else modalPublicacion(del[0].dato); }
        else pintar();
      }
    }));
    enlazarFilasAgenda(cont, items);
  };
  await pintar();
}

// =====================================================================
//  PORTADA
// =====================================================================
async function vistaInicio(v) {
  const p = E.perfil;
  const puesto = p.rol === 'practicante' && p.puesto_practica ? PUESTOS[p.puesto_practica] : null;
  v.innerHTML = `
    <p class="kicker">Portada · ${esc(fechaLarga())}</p>
    <h1>Hola, ${esc(primerNombre(p.nombre))}</h1>
    <p style="margin:12px 0 4px" class="acciones">
      <span class="sticker ${puesto ? puesto.color : ''}">${esc(puesto ? puesto.nombre : ROLES[p.rol])}</span>
      ${(p.tipos || []).map((t) => `<span class="sticker papel chico">${esc(TIPOS[t])}</span>`).join('')}
    </p>
    <hr class="regla doble">
    ${puede('ver_agenda') ? `<div class="titulo-seccion"><h2>Calendario</h2><a class="btn-texto" href="#/agenda">Agenda completa →</a></div><div id="cal"></div>` : ''}
    <div class="columnas">
      <section id="pendientes"></section>
      <section id="entregas"></section>
    </div>
    <section id="cobertura"></section>
    <section id="numeros"></section>`;
  const tareas = [
    puede('ver_agenda') ? montarCalendario(v.querySelector('#cal'), { compacto: true }) : null,
    portadaPendientes(v.querySelector('#pendientes')),
    portadaEntregas(v.querySelector('#entregas')),
    portadaCobertura(v.querySelector('#cobertura')),
    portadaNumeros(v.querySelector('#numeros')),
  ];
  await Promise.all(tareas.map((t) => t?.catch((e) => console.error(e))));
}

function filaTareaHTML(t, dir, conNombre) {
  return `<li class="clic" data-tarea="${t.id}"><span class="crece"><b>${esc(t.titulo)}</b>
    <br><span class="sub">${conNombre ? esc(nombreDe(dir, t.asignada_a)) + ' · ' : ''}${t.fecha_entrega ? cuandoEntrega(t.fecha_entrega) : 'Sin fecha'}</span></span>
    ${chip(t.estado, EST_TAREA[t.estado])}</li>`;
}

async function portadaPendientes(s) {
  const uid = E.sesion.user.id;
  if (puede('ver_practicantes')) {
    const [{ data, error }, dir] = await Promise.all([sb.from('tareas').select('*').neq('estado', 'aprobada').order('fecha_entrega'), directorio()]);
    if (error) throw error;
    const orden = { en_revision: 0, con_correcciones: 1, en_proceso: 2, pendiente: 3 };
    const lista = data.filter((t) => t.estado !== 'aprobada').sort((a, b) => orden[a.estado] - orden[b.estado] || String(a.fecha_entrega).localeCompare(String(b.fecha_entrega)));
    const porRevisar = lista.filter((t) => t.estado === 'en_revision').length;
    s.innerHTML = `<div class="titulo-seccion"><h2>Tareas de practicantes</h2><a class="btn-texto" href="#/tareas">Ver todo →</a></div>
      ${porRevisar ? `<p class="aviso-caja"><b>${porRevisar}</b> tarea(s) esperan tu revisión.</p>` : ''}
      ${lista.length ? `<ul class="lista">${lista.slice(0, 6).map((t) => filaTareaHTML(t, dir, true)).join('')}</ul>${lista.length > 6 ? `<p class="ayuda">Y ${lista.length - 6} más.</p>` : ''}`
        : '<p class="vacio">No hay tareas pendientes de practicantes.</p>'}`;
    s.querySelectorAll('[data-tarea]').forEach((li) => (li.onclick = () => modalTarea(lista.find((t) => t.id === li.dataset.tarea))));
    return;
  }
  if (p_esPracticante()) {
    const { data, error } = await sb.from('tareas').select('*').eq('asignada_a', uid).order('fecha_entrega');
    if (error) throw error;
    const abiertas = data.filter((t) => t.estado !== 'aprobada');
    const hechas = data.length - abiertas.length;
    s.innerHTML = `<div class="titulo-seccion"><h2>Mis tareas</h2><a class="btn-texto" href="#/tareas">Ver todas →</a></div>
      ${data.length ? `<div class="progreso" aria-label="${hechas} de ${data.length} aprobadas"><i style="width:${Math.round((hechas / data.length) * 100)}%"></i></div>
        <p class="ayuda">${hechas} de ${data.length} aprobadas</p>` : ''}
      ${abiertas.length ? `<ul class="lista">${abiertas.slice(0, 6).map((t) => filaTareaHTML(t, [], false)).join('')}</ul>` : '<p class="vacio">¡Todo al día! No tienes tareas pendientes.</p>'}`;
    s.querySelectorAll('[data-tarea]').forEach((li) => (li.onclick = () => modalTarea(data.find((t) => t.id === li.dataset.tarea))));
    return;
  }
  if (puede('ver_agenda')) {
    // Colaboradores: coberturas próximas para apuntarse
    const { data, error } = await sb.from('eventos').select('*').gte('fecha_inicio', hoyISO()).lte('fecha_inicio', sumarDias(hoyISO(), 45)).order('fecha_inicio');
    if (error) throw error;
    const abiertos = data.filter((e) => e.tipos?.includes('cobertura') && ['propuesto', 'confirmado'].includes(e.estado) && e.fecha_inicio >= hoyISO()).slice(0, 5);
    s.innerHTML = `<div class="titulo-seccion"><h2>Coberturas para apuntarte</h2></div>
      ${abiertos.length ? `<ul class="lista">${abiertos.map((e) => filaAgendaHTML({ clase: 'evento', id: e.id, dato: e })).join('')}</ul>` : '<p class="vacio">No hay coberturas abiertas en las próximas semanas.</p>'}`;
    enlazarFilasAgenda(s, []);
  }
}
const p_esPracticante = () => E.perfil?.rol === 'practicante';

async function portadaEntregas(s) {
  if (!puede('ver_agenda')) return;
  const uid = E.sesion.user.id;
  const limite = sumarDias(hoyISO(), 14);
  const gestiona = puede('gestionar_eventos');
  const consultas = [
    (() => { let q = sb.from('entregables').select('*, evento:eventos(nombre)').in('estado', ['pendiente', 'en_proceso']).lte('fecha_entrega', limite).order('fecha_entrega'); if (!gestiona) q = q.eq('responsable_id', uid); return q; })(),
    p_esPracticante() ? sb.from('tareas').select('*').eq('asignada_a', uid).neq('estado', 'aprobada').lte('fecha_entrega', limite) : null,
    puede('gestionar_redes') ? sb.from('publicaciones').select('*').neq('estado', 'publicado').gte('fecha', hoyISO()).lte('fecha', sumarDias(hoyISO(), 7)) : null,
    directorio(),
  ];
  const [re, rt, rp, dir] = await Promise.all(consultas);
  for (const r of [re, rt, rp]) if (r?.error) throw r.error;
  const filas = [];
  (re.data || []).filter((x) => x.fecha_entrega && ['pendiente', 'en_proceso'].includes(x.estado) && x.fecha_entrega <= limite && (gestiona || x.responsable_id === uid))
    .forEach((x) => filas.push({ fecha: x.fecha_entrega, html: `<li class="clic" data-evento="${x.evento_id}"><span class="marca evento"></span><span class="crece"><b>${esc(ENTREGAS[x.tipo])}: ${esc(x.evento?.nombre || 'Evento')}</b>
      <br><span class="sub">${gestiona ? esc(x.responsable_id ? nombreDe(dir, x.responsable_id) : 'Sin responsable') + ' · ' : ''}${cuandoEntrega(x.fecha_entrega)}</span></span>${chip(x.estado, EST_ENTREGA[x.estado])}</li>` }));
  (rt?.data || []).filter((t) => t.fecha_entrega && t.estado !== 'aprobada' && t.fecha_entrega <= limite)
    .forEach((t) => filas.push({ fecha: t.fecha_entrega, html: `<li class="clic" data-tarea="${t.id}"><span class="marca tarea"></span><span class="crece"><b>${esc(t.titulo)}</b><br><span class="sub">${cuandoEntrega(t.fecha_entrega)}</span></span>${chip(t.estado, EST_TAREA[t.estado])}</li>` }));
  (rp?.data || []).filter((x) => x.estado !== 'publicado' && x.fecha >= hoyISO() && x.fecha <= sumarDias(hoyISO(), 7))
    .forEach((x) => filas.push({ fecha: x.fecha, html: `<li class="clic" data-pub="${x.id}"><span class="marca redes"></span><span class="crece"><b>${esc(x.titulo)}</b><br><span class="sub">${esc(PLATAFORMAS[x.plataforma])} · ${cuandoEntrega(x.fecha)}</span></span>${chip(x.estado, EST_PUB[x.estado])}</li>` }));
  filas.sort((a, b) => a.fecha.localeCompare(b.fecha));
  s.innerHTML = `<div class="titulo-seccion"><h2>Próximas entregas</h2><span class="ayuda">Próximas 2 semanas</span></div>
    ${filas.length ? `<ul class="lista">${filas.slice(0, 8).map((f) => f.html).join('')}</ul>` : '<p class="vacio">No hay entregas próximas.</p>'}`;
  s.querySelectorAll('[data-evento]').forEach((li) => (li.onclick = () => modalEvento(li.dataset.evento)));
  s.querySelectorAll('[data-tarea]').forEach((li) => (li.onclick = () => modalTarea(rt.data.find((t) => t.id === li.dataset.tarea))));
  s.querySelectorAll('[data-pub]').forEach((li) => (li.onclick = () => modalPublicacion(rp.data.find((x) => x.id === li.dataset.pub))));
}

async function portadaNumeros(s) {
  if (!puede('ver_saldos') && !puede('ver_gastos') && !puede('ver_inventario')) return;
  if (!puede('ver_saldos') && !puede('ver_gastos')) return; // el staff de stand no necesita números
  const mes = hoyISO().slice(0, 7);
  const tarjetas = [];
  const [saldos, ventas, gastos, productos] = await Promise.all([
    puede('ver_saldos') ? calcularSaldos() : null,
    puede('ver_ventas') ? todas(() => sb.from('ventas').select('total,fecha').gte('fecha', new Date(mes + '-01T00:00:00').toISOString())) : null,
    puede('ver_gastos') ? todas(() => sb.from('gastos').select('monto,fecha').gte('fecha', mes + '-01')) : null,
    puede('ver_inventario') ? cargarCatalogo() : null,
  ]);
  if (saldos) tarjetas.push(['En caja', dinero(saldos.total), `Efectivo ${dinero(saldos.efectivo)} · Tarjeta ${dinero(saldos.tarjeta)}`]);
  if (ventas) { const vm = ventas.filter((x) => isoDia(x.fecha).startsWith(mes)); tarjetas.push(['Ventas del mes', dinero(vm.reduce((a, x) => a + +x.total, 0)), `${vm.length} venta(s)`]); }
  if (gastos) { const gm = gastos.filter((g) => g.fecha.startsWith(mes)); tarjetas.push(['Gastos del mes', dinero(gm.reduce((a, g) => a + +g.monto, 0)), `${gm.length} gasto(s)`]); }
  if (productos) tarjetas.push(['Merch disponible', productos.filter((x) => x.activo).reduce((a, x) => a + x.variantes.filter((y) => y.activo).reduce((b, y) => b + Math.max(0, y.disponibles), 0), 0) + ' piezas', '']);
  s.innerHTML = `<div class="titulo-seccion"><h2>Caja fuerte</h2>${verDinero() ? '<a class="btn-texto" href="#/dinero">Ver dinero →</a>' : ''}</div>
    <div class="numeros">${tarjetas.map(([t, c, sub]) => `<div><span class="etiqueta-cifra">${t}</span><b class="num">${c}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`).join('')}</div>`;
}

// =====================================================================
//  AGENDA (eventos, coberturas y calendario de redes)
// =====================================================================
async function vistaAgenda(v) {
  const gE = puede('gestionar_eventos');
  const gR = puede('gestionar_redes');
  v.innerHTML = `
    <p class="kicker">Eventos · coberturas · redes</p><h1>Agenda</h1>
    <div class="acciones" style="margin:14px 0">
      ${gE ? '<button class="btn rojo chico" id="nuevo-evento">+ Evento</button>' : ''}
      ${gR ? '<button class="btn azul chico" id="nueva-pub">+ Publicación</button>' : ''}
      ${!gE ? '<button class="btn rojo chico" id="proponer">+ Proponer un evento</button>' : ''}
      <button class="btn papel chico" id="exportar">Exportar a Excel</button>
    </div>
    <div id="propuestas"></div>
    <div id="medicion"></div>
    <div id="cal"></div>`;
  v.querySelector('#nuevo-evento')?.addEventListener('click', () => formEvento());
  v.querySelector('#nueva-pub')?.addEventListener('click', () => modalPublicacion());
  v.querySelector('#proponer')?.addEventListener('click', formPropuesta);
  {
    const { data: sols } = await sb.from('solicitudes_evento').select('*').order('creado_en', { ascending: false });
    const caja = v.querySelector('#propuestas');
    if (gE) {
      const pend = (sols || []).filter((x) => x.estado === 'pendiente');
      if (pend.length) { caja.innerHTML = `<div class="titulo-seccion"><h2>Eventos propuestos</h2><span class="sticker chico">${pend.length}</span></div><div id="lista-sols"></div>`; pintarSolicitudes(caja.querySelector('#lista-sols'), pend, await directorio()); }
    } else {
      const mias = (sols || []).filter((x) => x.propuesto_por === E.sesion.user.id).slice(0, 5);
      if (mias.length) caja.innerHTML = `<details class="desplegable"><summary>Mis propuestas (${mias.length})</summary><ul class="lista">${mias.map((x) => `<li><span class="crece"><b>${esc(x.nombre)}</b><br><span class="sub">${fechaDia(x.fecha)}${x.respuesta ? ' · ' + esc(x.respuesta) : ''}</span></span>${chip(x.estado === 'aceptada' ? 'aprobada' : x.estado === 'rechazada' ? 'rechazada' : 'pendiente', { pendiente: 'En revisión', aceptada: 'Aceptada', rechazada: 'No esta vez' }[x.estado])}</li>`).join('')}</ul></details>`;
    }
  }
  v.querySelector('#exportar').onclick = async () => {
    try {
      const [ev, pub, dir] = await Promise.all([todas(() => sb.from('eventos').select('*').order('fecha_inicio')), todas(() => sb.from('publicaciones').select('*').order('fecha')), directorio()]);
      await exportarExcel('MACHIN agenda', {
        Eventos: ev.map((e) => ({ Evento: e.nombre, Inicio: e.fecha_inicio, Fin: e.fecha_fin || '', Hora: e.hora || '', Lugar: e.lugar || '', Ciudad: e.ciudad || '',
          Tipo: (e.tipos || []).map((t) => TIPOS_EVENTO[t]).join(', '), Acreditacion: ACRED[e.acreditacion], Estado: EST_EVENTO[e.estado],
          'Publicado el': e.publicado_en || '', Drive: e.drive_url || '', Notas: e.notas || '' })),
        Redes: pub.map((p) => ({ Fecha: p.fecha, Hora: p.hora || '', Plataforma: PLATAFORMAS[p.plataforma], Formato: p.formato || '', Seccion: p.seccion || '',
          Titulo: p.titulo, Responsable: nombreDe(dir, p.responsable_id), Estado: EST_PUB[p.estado], Copy: p.copy || '', Drive: p.drive_url || '' })),
      });
    } catch (e) { aviso(errorTexto(e), true); }
  };
  if (gE) {
    const { data } = await sb.from('eventos').select('fecha_inicio,fecha_fin,publicado_en,estado').eq('estado', 'publicado');
    const medidos = (data || []).filter((e) => e.publicado_en);
    if (medidos.length) {
      const prom = medidos.reduce((a, e) => a + Math.max(0, diasEntre(e.fecha_fin || e.fecha_inicio, e.publicado_en)), 0) / medidos.length;
      v.querySelector('#medicion').innerHTML = `<p class="aviso-caja">Del evento a la publicación tardamos en promedio <b>${prom.toFixed(1)} días</b> (${medidos.length} evento(s) publicados).</p>`;
    }
  }
  await montarCalendario(v.querySelector('#cal'), { compacto: false });
}

async function modalEvento(id) {
  const [re, rent, rap, dir] = await Promise.all([
    sb.from('eventos').select('*').eq('id', id).maybeSingle(),
    sb.from('entregables').select('*').eq('evento_id', id).order('creado_en'),
    sb.from('apuntes').select('*').eq('evento_id', id).order('creado_en'),
    directorio(),
  ]);
  if (re.error || !re.data) return aviso(errorTexto(re.error || new Error('No se encontró el evento')), true);
  const e = re.data;
  const entregables = (rent.data || []).filter((x) => x.evento_id === id);
  const apuntes = (rap.data || []).filter((x) => x.evento_id === id);
  const uid = E.sesion.user.id;
  const gE = puede('gestionar_eventos');
  const cobertura = e.tipos?.includes('cobertura');
  const abierto = !['publicado', 'cancelado'].includes(e.estado);
  const misPapeles = apuntes.filter((a) => a.perfil_id === uid).map((a) => a.papel);
  const tardanza = e.publicado_en ? diasEntre(e.fecha_fin || e.fecha_inicio, e.publicado_en) : null;

  abrirModal(e.nombre, rangoDias(e.fecha_inicio, e.fecha_fin), `
    <p class="acciones" style="margin:0 0 12px">
      ${(e.tipos || []).map((t) => `<span class="sticker chico ${t === 'cobertura' ? '' : t === 'patrocinio' ? 'lila' : 'azul'}">${TIPOS_EVENTO[t]}</span>`).join('')}
      ${chip(e.estado, EST_EVENTO[e.estado])} ${e.acreditacion !== 'no_aplica' ? chip(e.acreditacion, 'Acreditación: ' + ACRED[e.acreditacion]) : ''}
    </p>
    <dl class="ficha">
      <dt>Cuándo</dt><dd>${esc(rangoDias(e.fecha_inicio, e.fecha_fin))}${e.hora ? ' · ' + esc(e.hora) : ''}</dd>
      <dt>Dónde</dt><dd>${esc([e.lugar, e.ciudad].filter(Boolean).join(', ') || 'Por confirmar')}</dd>
      ${e.notas ? `<dt>Notas</dt><dd>${esc(e.notas)}</dd>` : ''}
      ${tardanza != null ? `<dt>Publicado</dt><dd>${fechaDia(e.publicado_en)} · ${tardanza} día(s) después del evento</dd>` : ''}
    </dl>
    ${enlace(e.drive_url, 'Carpeta del evento en Drive')}
    ${gE ? `<div class="acciones" style="margin:12px 0">
      <label class="campo" style="margin:0;flex:1;min-width:160px"><span>Etapa</span><select id="estado-evento">${Object.entries(EST_EVENTO).map(([k, t]) => `<option value="${k}" ${e.estado === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <button class="btn papel chico" id="editar-evento">Editar</button>
      <button class="btn-texto" id="borrar-evento">Borrar</button></div>` : ''}

    ${cobertura ? `<h3 class="sub-h">Quién va</h3>
      ${apuntes.length ? `<ul class="lista">${apuntes.map((a) => `<li><span class="crece"><b>${esc(nombreDe(dir, a.perfil_id))}</b><br><span class="sub">${esc(ENTREGAS[a.papel])}</span></span>
        ${a.estado === 'confirmado' ? chip('aprobada', 'Confirmado') : chip('pendiente', 'Por confirmar')}
        ${gE && a.estado === 'apuntado' ? `<button class="btn azul chico" data-confirmar="${a.perfil_id}|${a.papel}">Confirmar</button>` : ''}
        ${(gE || (a.perfil_id === uid && a.estado === 'apuntado')) ? `<button class="btn-texto" data-quitar="${a.perfil_id}|${a.papel}">Quitar</button>` : ''}</li>`).join('')}</ul>`
        : '<p class="vacio">Nadie se ha apuntado todavía.</p>'}
      ${abierto ? `<p class="kicker" style="margin-top:12px">Apúntate para cubrirlo</p>
        <div class="acciones">${Object.entries(ENTREGAS).filter(([k]) => !misPapeles.includes(k)).map(([k, t]) => `<button class="btn papel chico" data-apuntar="${k}">+ ${t}</button>`).join('')}</div>
        <p class="ayuda">La dirección o coordinación confirma quién va.</p>` : ''}` : ''}

    ${cobertura || entregables.length ? `<h3 class="sub-h">Entregables</h3>
      ${entregables.length ? `<ul class="lista">${entregables.map((x) => {
        const puedeMover = gE || x.responsable_id === uid;
        return `<li style="flex-wrap:wrap"><span class="crece" style="min-width:170px"><b>${esc(ENTREGAS[x.tipo])}</b>
          <br><span class="sub">${esc(x.responsable_id ? nombreDe(dir, x.responsable_id) : 'Sin responsable')}${x.fecha_entrega ? ' · ' + cuandoEntrega(x.fecha_entrega) : ''}</span>
          ${x.link ? `<br>${enlace(x.link, 'Ver entrega')}` : ''}</span>
          ${puedeMover ? `<span class="acciones"><select data-estado-ent="${x.id}" aria-label="Estado">${Object.entries(EST_ENTREGA).map(([k, t]) => `<option value="${k}" ${x.estado === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
            <button class="btn-texto" data-link-ent="${x.id}">${x.link ? 'Cambiar link' : 'Agregar link'}</button>
            ${gE ? `<button class="btn-texto" data-borrar-ent="${x.id}">Quitar</button>` : ''}</span>` : chip(x.estado, EST_ENTREGA[x.estado])}
        </li>`;
      }).join('')}</ul>` : '<p class="vacio">Sin entregables todavía.</p>'}
      ${gE ? `<form id="nuevo-ent" class="fila-form">
        <select name="tipo" aria-label="Tipo">${Object.entries(ENTREGAS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select>
        <select name="resp" aria-label="Responsable"><option value="">Responsable…</option>${dir.map((p) => `<option value="${p.id}">${esc(p.nombre)}</option>`).join('')}</select>
        <input type="date" name="fecha" aria-label="Fecha de entrega" value="${sumarDias(e.fecha_fin || e.fecha_inicio, 7)}">
        <button class="btn rojo chico">+ Entregable</button></form>` : ''}` : ''}`, (m) => {
    const recargar = () => { modalEvento(id); };
    const recargarTodo = () => { cerrarModal(); recargarVista(); };
    m.querySelector('#estado-evento')?.addEventListener('change', async (ev) => {
      const { error } = await sb.from('eventos').update({ estado: ev.target.value }).eq('id', id);
      if (error) return aviso(errorTexto(error), true);
      aviso('Estado actualizado ✓'); recargarTodo();
    });
    m.querySelector('#editar-evento')?.addEventListener('click', () => formEvento(e));
    m.querySelector('#borrar-evento')?.addEventListener('click', async () => {
      if (!confirm(`¿Borrar "${e.nombre}"? También se borran sus entregables y apuntes.`)) return;
      const { error } = await sb.from('eventos').delete().eq('id', id);
      if (error) return aviso(errorTexto(error), true);
      aviso('Evento borrado'); recargarTodo();
    });
    m.querySelectorAll('[data-apuntar]').forEach((b) => (b.onclick = async () => {
      const { error } = await sb.from('apuntes').insert({ evento_id: id, perfil_id: uid, papel: b.dataset.apuntar });
      if (error) return aviso(errorTexto(error), true);
      aviso('¡Te apuntaste! ✓'); recargar();
    }));
    m.querySelectorAll('[data-quitar]').forEach((b) => (b.onclick = async () => {
      const [pid, papel] = b.dataset.quitar.split('|');
      const { error } = await sb.from('apuntes').delete().eq('evento_id', id).eq('perfil_id', pid).eq('papel', papel);
      if (error) return aviso(errorTexto(error), true);
      recargar();
    }));
    m.querySelectorAll('[data-confirmar]').forEach((b) => (b.onclick = async () => {
      const [pid, papel] = b.dataset.confirmar.split('|');
      const { error } = await sb.from('apuntes').update({ estado: 'confirmado' }).eq('evento_id', id).eq('perfil_id', pid).eq('papel', papel);
      if (error) return aviso(errorTexto(error), true);
      // Al confirmar, la persona queda como responsable del entregable de ese tipo
      const libre = entregables.find((x) => x.tipo === papel && !x.responsable_id);
      const ya = entregables.find((x) => x.tipo === papel && x.responsable_id === pid);
      if (libre) await sb.from('entregables').update({ responsable_id: pid }).eq('id', libre.id);
      else if (!ya) await sb.from('entregables').insert({ evento_id: id, tipo: papel, responsable_id: pid, fecha_entrega: sumarDias(e.fecha_fin || e.fecha_inicio, 7) });
      aviso('Confirmado ✓'); recargar();
    }));
    m.querySelectorAll('[data-estado-ent]').forEach((s) => (s.onchange = async () => {
      const { error } = await sb.from('entregables').update({ estado: s.value }).eq('id', s.dataset.estadoEnt);
      aviso(error ? errorTexto(error) : 'Entregable actualizado ✓', !!error);
    }));
    m.querySelectorAll('[data-link-ent]').forEach((b) => (b.onclick = async () => {
      const x = entregables.find((y) => y.id === b.dataset.linkEnt);
      const link = prompt('Pega el link de Drive de la entrega:', x?.link || '');
      if (link === null) return;
      const { error } = await sb.from('entregables').update({ link: link.trim() || null }).eq('id', b.dataset.linkEnt);
      if (error) return aviso(errorTexto(error), true);
      recargar();
    }));
    m.querySelectorAll('[data-borrar-ent]').forEach((b) => (b.onclick = async () => {
      const { error } = await sb.from('entregables').delete().eq('id', b.dataset.borrarEnt);
      if (error) return aviso(errorTexto(error), true);
      recargar();
    }));
    m.querySelector('#nuevo-ent')?.addEventListener('submit', async (ev) => {
      ev.preventDefault(); const f = ev.target;
      const { error } = await sb.from('entregables').insert({ evento_id: id, tipo: f.tipo.value, responsable_id: f.resp.value || null, fecha_entrega: f.fecha.value || null });
      if (error) return aviso(errorTexto(error), true);
      aviso('Entregable agregado ✓'); recargar();
    });
  });
}

async function formEvento(e, opciones = {}) {
  const nuevo = !e;
  const sol = opciones.solicitud;
  e ??= sol
    ? { nombre: sol.nombre, fecha_inicio: sol.fecha, lugar: sol.lugar, ciudad: sol.ciudad, tipos: ['cobertura'], acreditacion: 'no_aplica', estado: 'confirmado', notas: sol.notas }
    : { nombre: '', fecha_inicio: E.agenda?.sel || hoyISO(), tipos: ['cobertura'], acreditacion: 'no_aplica', estado: 'propuesto' };
  const [{ data: previos }, dir] = await Promise.all([sb.from('eventos').select('lugar,ciudad').limit(500), directorio()]);
  const lugares = [...new Set([...(previos || []).map((x) => x.lugar).filter(Boolean), 'Foro Dragón', 'KUP', 'Barrio Chino', 'Malgro', 'Edificio Bertha', 'Café Literario', 'CEART'])];
  const ciudades = [...new Set([...(previos || []).map((x) => x.ciudad).filter(Boolean), 'Mexicali', 'San Luis R.C.', 'Tijuana', 'Ensenada', 'Hermosillo', 'CDMX', 'Guadalajara', 'Monterrey'])];
  // Para cada tipo de cobertura, primero quienes hacen eso
  const opcionesResp = (tipo, elegido) => {
    const hace = { foto: 'fotografia', video: 'video', redaccion: 'redaccion', historias: null }[tipo];
    const orden = [...dir].sort((a, b) => Number(!(a.tipos || []).includes(hace)) - Number(!(b.tipos || []).includes(hace)) || a.nombre.localeCompare(b.nombre));
    return `<option value="">Sin asignar</option>${orden.map((p) => `<option value="${p.id}" ${elegido === p.id ? 'selected' : ''}>${esc(p.nombre)}${p.instagram ? ' · ' + esc(p.instagram) : ''}</option>`).join('')}`;
  };
  const preCob = sol ? sol.cobertura || [] : ['foto', 'historias'];
  abrirModal(nuevo ? (sol ? 'Aceptar propuesta' : 'Nuevo evento') : 'Editar evento', 'Ficha técnica de cobertura', `
    <form id="f">
      ${sol ? `<p class="aviso-caja">Lo propuso <b>${esc(nombreDe(dir, sol.propuesto_por))}</b>. Revisa los datos y guarda para pasarlo a la Agenda.${sol.link ? `<br>${enlace(sol.link, 'Ver info del evento')}` : ''}</p>` : ''}
      <label class="campo"><span>Evento</span><input type="text" name="nombre" required value="${esc(e.nombre)}" placeholder="Ej. Siddharta en Plaza Calafia"></label>
      <div class="dos-col">
        <label class="campo"><span>Fecha</span><input type="date" name="ini" required value="${esc(e.fecha_inicio)}"></label>
        <label class="campo"><span>Termina (si dura varios días)</span><input type="date" name="fin" value="${esc(e.fecha_fin || '')}"></label>
      </div>
      <div class="dos-col">
        <label class="campo"><span>Venue</span><input type="text" name="lugar" list="lugares" value="${esc(e.lugar || '')}"><datalist id="lugares">${lugares.map((x) => `<option value="${esc(x)}">`).join('')}</datalist></label>
        <label class="campo"><span>Ciudad</span><input type="text" name="ciudad" list="ciudades" value="${esc(e.ciudad || '')}"><datalist id="ciudades">${ciudades.map((x) => `<option value="${esc(x)}">`).join('')}</datalist></label>
      </div>
      <label class="campo"><span>Hora (opcional)</span><input type="text" name="hora" value="${esc(e.hora || '')}" placeholder="Ej. 9:00 p. m."></label>
      <fieldset class="campo"><legend>Tipo de evento</legend><div class="opciones">${Object.entries(TIPOS_EVENTO).map(([k, t]) => `
        <label class="opcion"><input type="checkbox" name="tipos" value="${k}" ${e.tipos?.includes(k) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
      ${nuevo ? `<fieldset class="campo" id="bloque-ent"><legend>Tipo de cobertura y responsable</legend>
        <small>Marca lo que se va a cubrir y elige quién. Le aparecerá en su portada.</small>
        <div class="cobertura-form">${Object.entries(ENTREGAS).map(([k, t]) => `<div class="fila-cob">
          <label class="opcion"><input type="checkbox" name="ent" value="${k}" ${preCob.includes(k) ? 'checked' : ''}><span>${t}</span></label>
          <select name="resp-${k}" aria-label="Responsable de ${t}">${opcionesResp(k, sol && (sol.cobertura || []).includes(k) ? sol.propuesto_por : '')}</select></div>`).join('')}</div>
      </fieldset>` : '<p class="ayuda">La cobertura y sus responsables se editan en la ficha del evento, en Entregables.</p>'}
      <div class="dos-col">
        <label class="campo"><span>Acreditación</span><select name="acred">${Object.entries(ACRED).map(([k, t]) => `<option value="${k}" ${e.acreditacion === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="campo"><span>Etapa</span><select name="estado">${Object.entries(EST_EVENTO).map(([k, t]) => `<option value="${k}" ${e.estado === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      </div>
      <label class="campo"><span>Drive (link de la carpeta, opcional)</span><input type="url" name="drive" value="${esc(e.drive_url || '')}" placeholder="https://drive.google.com/…"></label>
      <label class="campo"><span>Notas (opcional)</span><textarea name="notas" rows="2">${esc(e.notas || '')}</textarea></label>
      <button class="btn rojo bloque">${nuevo ? (sol ? 'Aceptar y pasar a la Agenda' : 'Crear evento') : 'Guardar cambios'}</button>
    </form>`, (m) => {
    const f = m.querySelector('#f');
    const verEnt = () => m.querySelector('#bloque-ent')?.classList.toggle('oculto', !f.querySelector('[name=tipos][value=cobertura]').checked);
    f.querySelectorAll('[name=tipos]').forEach((i) => (i.onchange = verEnt)); verEnt();
    f.querySelectorAll('.fila-cob select').forEach((s) => (s.onchange = () => { if (s.value) s.parentElement.querySelector('[name=ent]').checked = true; }));
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const boton = f.querySelector('button.btn.rojo'); boton.disabled = true;
      const datos = {
        nombre: f.nombre.value.trim(), fecha_inicio: f.ini.value, fecha_fin: f.fin.value && f.fin.value > f.ini.value ? f.fin.value : null,
        lugar: f.lugar.value.trim() || null, ciudad: f.ciudad.value.trim() || null, hora: f.hora.value.trim() || null,
        tipos: [...f.querySelectorAll('[name=tipos]:checked')].map((i) => i.value), acreditacion: f.acred.value, estado: f.estado.value,
        drive_url: f.drive.value.trim() || null, notas: f.notas.value.trim() || null,
      };
      if (!datos.tipos.length) datos.tipos = ['difundir'];
      const r = nuevo ? await sb.from('eventos').insert(datos).select('id').single() : await sb.from('eventos').update(datos).eq('id', e.id);
      if (r.error) { boton.disabled = false; return aviso(errorTexto(r.error), true); }
      if (nuevo && datos.tipos.includes('cobertura')) {
        const entrega = sumarDias(datos.fecha_fin || datos.fecha_inicio, 7);
        const ents = [...f.querySelectorAll('[name=ent]:checked')].map((i) => ({ evento_id: r.data.id, tipo: i.value, responsable_id: f[`resp-${i.value}`].value || null, fecha_entrega: entrega }));
        if (ents.length) await sb.from('entregables').insert(ents);
        const apuntes = ents.filter((x) => x.responsable_id).map((x) => ({ evento_id: r.data.id, perfil_id: x.responsable_id, papel: x.tipo, estado: 'confirmado' }));
        if (apuntes.length) await sb.from('apuntes').insert(apuntes);
      }
      if (sol) await sb.from('solicitudes_evento').update({ estado: 'aceptada', evento_id: r.data.id }).eq('id', sol.id);
      cerrarModal(); aviso(nuevo ? (sol ? 'Propuesta aceptada ✓ Ya está en la Agenda' : 'Evento creado ✓') : 'Cambios guardados ✓'); recargarVista();
    };
  });
}

async function modalPublicacion(p) {
  const editar = puede('gestionar_redes');
  const dir = await directorio();
  if (!editar) {
    if (!p) return;
    return abrirModal(p.titulo, `${PLATAFORMAS[p.plataforma]} · ${fechaDia(p.fecha)}`, `
      <p class="acciones" style="margin:0 0 12px">${chip(p.estado, EST_PUB[p.estado])}</p>
      <dl class="ficha"><dt>Formato</dt><dd>${esc(p.formato || '—')}</dd><dt>Sección</dt><dd>${esc(p.seccion || '—')}</dd>
      <dt>Responsable</dt><dd>${esc(p.responsable_id ? nombreDe(dir, p.responsable_id) : '—')}</dd>${p.hora ? `<dt>Hora</dt><dd>${esc(p.hora)}</dd>` : ''}</dl>
      ${p.copy ? `<p class="kicker">Texto</p><p style="white-space:pre-wrap">${esc(p.copy)}</p>` : ''}${enlace(p.drive_url, 'Material en Drive')}`);
  }
  const nueva = !p;
  p ??= { fecha: E.agenda?.sel && E.agenda.sel >= hoyISO() ? E.agenda.sel : hoyISO(), plataforma: 'instagram', estado: 'idea', responsable_id: E.sesion.user.id };
  const { data: eventos } = await sb.from('eventos').select('id,nombre,fecha_inicio').gte('fecha_inicio', sumarDias(hoyISO(), -60)).order('fecha_inicio');
  abrirModal(nueva ? 'Nueva publicación' : 'Publicación', 'Calendario de redes', `
    <form id="f">
      <label class="campo"><span>Título o tema</span><input type="text" name="titulo" required value="${esc(p.titulo || '')}" placeholder="Ej. Crónica Nortec en carrusel"></label>
      <div class="dos-col">
        <label class="campo"><span>Fecha</span><input type="date" name="fecha" required value="${esc(p.fecha)}"></label>
        <label class="campo"><span>Hora (opcional)</span><input type="time" name="hora" value="${esc(p.hora || '')}"></label>
      </div>
      <fieldset class="campo"><legend>Plataforma</legend><div class="opciones">${Object.entries(PLATAFORMAS).map(([k, t]) => `
        <label class="opcion"><input type="radio" name="plataforma" value="${k}" ${p.plataforma === k ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
      <div class="dos-col">
        <label class="campo"><span>Formato</span><select name="formato"><option value="">—</option>${FORMATOS.map((x) => `<option ${p.formato === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
        <label class="campo"><span>Sección</span><select name="seccion"><option value="">—</option>${SECCIONES.map((x) => `<option ${p.seccion === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      </div>
      <div class="dos-col">
        <label class="campo"><span>Estado</span><select name="estado">${Object.entries(EST_PUB).map(([k, t]) => `<option value="${k}" ${p.estado === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="campo"><span>Responsable</span><select name="resp"><option value="">—</option>${dir.map((x) => `<option value="${x.id}" ${p.responsable_id === x.id ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></label>
      </div>
      <label class="campo"><span>Evento relacionado (opcional)</span><select name="evento"><option value="">—</option>${(eventos || []).map((x) => `<option value="${x.id}" ${p.evento_id === x.id ? 'selected' : ''}>${esc(x.nombre)} · ${fechaDia(x.fecha_inicio)}</option>`).join('')}</select></label>
      <label class="campo"><span>Texto de la publicación (opcional)</span><textarea name="copy" rows="4">${esc(p.copy || '')}</textarea></label>
      <label class="campo"><span>Link del material en Drive (opcional)</span><input type="url" name="drive" value="${esc(p.drive_url || '')}"></label>
      <div class="acciones"><button class="btn azul" type="submit">${nueva ? 'Agregar al calendario' : 'Guardar'}</button>
        ${nueva ? '' : '<button class="btn-texto" type="button" id="borrar">Borrar</button>'}</div>
    </form>`, (m) => {
    const f = m.querySelector('#f');
    m.querySelector('#borrar')?.addEventListener('click', async () => {
      if (!confirm('¿Borrar esta publicación del calendario?')) return;
      const { error } = await sb.from('publicaciones').delete().eq('id', p.id);
      if (error) return aviso(errorTexto(error), true);
      cerrarModal(); aviso('Publicación borrada'); recargarVista();
    });
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const datos = { titulo: f.titulo.value.trim(), fecha: f.fecha.value, hora: f.hora.value || null, plataforma: f.plataforma.value,
        formato: f.formato.value || null, seccion: f.seccion.value || null, estado: f.estado.value, responsable_id: f.resp.value || null,
        evento_id: f.evento.value || null, copy: f.copy.value.trim() || null, drive_url: f.drive.value.trim() || null };
      const r = nueva ? await sb.from('publicaciones').insert(datos) : await sb.from('publicaciones').update(datos).eq('id', p.id);
      if (r.error) return aviso(errorTexto(r.error), true);
      cerrarModal(); aviso('Calendario actualizado ✓'); recargarVista();
    };
  });
}

// =====================================================================
//  PRACTICANTES Y TAREAS
// =====================================================================
const ORDEN_TAREA = { con_correcciones: 0, en_revision: 1, en_proceso: 2, pendiente: 3, aprobada: 4 };
const ordenarTareas = (a, b) => ORDEN_TAREA[a.estado] - ORDEN_TAREA[b.estado] || String(a.fecha_entrega || '9').localeCompare(String(b.fecha_entrega || '9'));

async function panelTareas(v) {
  const uid = E.sesion.user.id;
  const supervisa = puede('ver_practicantes');
  const asigna = puede('gestionar_tareas');

  if (!supervisa) {
    // ---- Vista del practicante ----
    const { data, error } = await sb.from('tareas').select('*').eq('asignada_a', uid);
    if (error) throw error;
    const mias = data.filter((t) => t.asignada_a === uid).sort(ordenarTareas);
    const hechas = mias.filter((t) => t.estado === 'aprobada').length;
    v.innerHTML = `
      ${programaHTML(E.perfil.puesto_practica)}
      <div class="titulo-seccion"><h2>Avance</h2><span class="ayuda">${hechas} de ${mias.length} aprobadas</span></div>
      ${mias.length ? `<div class="progreso"><i style="width:${Math.round((hechas / mias.length) * 100)}%"></i></div>` : ''}
      ${['con_correcciones', 'pendiente', 'en_proceso', 'en_revision', 'aprobada'].map((est) => {
        const g = mias.filter((t) => t.estado === est);
        return g.length ? `<p class="kicker" style="margin-top:18px">${EST_TAREA[est]} (${g.length})</p><ul class="lista">${g.map((t) => filaTareaHTML(t, [], false)).join('')}</ul>` : '';
      }).join('') || '<p class="vacio">Aún no tienes tareas. Cuando te asignen una, aparecerá aquí.</p>'}
      <p class="ayuda" style="margin-top:16px">Toca una tarea para ver qué hay que hacer, dejar comentarios, pegar tu link de Drive y enviarla a revisión.</p>`;
    v.querySelectorAll('[data-tarea]').forEach((li) => (li.onclick = () => modalTarea(mias.find((t) => t.id === li.dataset.tarea))));
    return;
  }

  // ---- Vista de quien supervisa ----
  const filtro = sessionStorage.getItem('machin_filtro_practicas') || 'todos';
  const [{ data: tareas, error }, dir] = await Promise.all([sb.from('tareas').select('*').order('fecha_entrega'), directorio()]);
  if (error) throw error;
  const practicantes = dir.filter((p) => p.rol === 'practicante' && (filtro === 'todos' || p.puesto_practica === filtro));
  const porRevisar = tareas.filter((t) => t.estado === 'en_revision' && (filtro === 'todos' || t.puesto === filtro));

  v.innerHTML = `
    ${!asigna ? '<p class="entradilla">Vista de solo lectura: aquí ves el avance de cada practicante.</p>' : ''}
    <div class="acciones" style="margin:14px 0">
      ${asigna ? '<button class="btn rojo chico" id="nueva">+ Tarea</button>' : ''}
      <button class="btn papel chico" id="exportar">Exportar a Excel</button>
    </div>
    <div class="filtros">${[['todos', 'Todos'], ...Object.entries(PUESTOS).map(([k, x]) => [k, x.nombre])].map(([k, t]) =>
      `<button data-filtro="${k}" class="${filtro === k ? 'activo' : ''}">${esc(t)}</button>`).join('')}</div>
    ${porRevisar.length ? `<div class="titulo-seccion"><h2>Por revisar</h2><span class="sticker chico lila">${porRevisar.length}</span></div>
      <ul class="lista">${porRevisar.map((t) => filaTareaHTML(t, dir, true)).join('')}</ul>` : ''}
    <div class="titulo-seccion"><h2>Practicantes</h2><span class="ayuda">${practicantes.length}</span></div>
    ${practicantes.length ? practicantes.map((p) => {
      const suyas = tareas.filter((t) => t.asignada_a === p.id).sort(ordenarTareas);
      const hechas = suyas.filter((t) => t.estado === 'aprobada').length;
      const puesto = PUESTOS[p.puesto_practica];
      return `<section class="practicante">
        <div class="producto-cabeza">${avatarHTML(p)}<div class="crece"><h3>${esc(p.nombre)}</h3>
          <span class="sticker chico ${puesto?.color || ''}">${esc(puesto?.nombre || 'Sin puesto')}</span> ${p.instagram ? `<span class="ayuda">${esc(p.instagram)}</span>` : ''}</div></div>
        <div class="progreso"><i style="width:${suyas.length ? Math.round((hechas / suyas.length) * 100) : 0}%"></i></div>
        <p class="ayuda">${hechas} de ${suyas.length} tareas aprobadas</p>
        ${suyas.length ? `<ul class="lista">${suyas.filter((t) => t.estado !== 'aprobada').map((t) => filaTareaHTML(t, dir, false)).join('')}</ul>
          ${hechas ? `<details class="desplegable"><summary>Aprobadas (${hechas})</summary><ul class="lista">${suyas.filter((t) => t.estado === 'aprobada').map((t) => filaTareaHTML(t, dir, false)).join('')}</ul></details>` : ''}` : '<p class="vacio">Sin tareas.</p>'}
      </section>`;
    }).join('') : `<p class="vacio">Todavía no hay practicantes aprobados${filtro !== 'todos' ? ' en este puesto' : ''}. Cuando creen su cuenta y la directora los apruebe, aparecerán aquí con 3 tareas de bienvenida.</p>`}
    <div class="titulo-seccion"><h2>Los puestos</h2></div>
    <div class="rejilla">${Object.keys(PUESTOS).filter((k) => filtro === 'todos' || k === filtro).map((k) => programaHTML(k, true)).join('')}</div>`;

  v.querySelectorAll('[data-filtro]').forEach((b) => (b.onclick = () => { sessionStorage.setItem('machin_filtro_practicas', b.dataset.filtro); recargarVista(); }));
  v.querySelectorAll('[data-tarea]').forEach((li) => (li.onclick = () => modalTarea(tareas.find((t) => t.id === li.dataset.tarea))));
  v.querySelector('#nueva')?.addEventListener('click', () => formTarea(null, dir));
  v.querySelector('#exportar').onclick = () => exportarExcel('MACHIN practicantes', {
    Tareas: tareas.map((t) => ({ Practicante: nombreDe(dir, t.asignada_a), Puesto: PUESTOS[t.puesto]?.nombre || '', Tarea: t.titulo,
      Estado: EST_TAREA[t.estado], Entrega: t.fecha_entrega || '', 'Actualizada': t.actualizado_en?.slice(0, 10) || '', Drive: t.drive_url || '' })),
  }).catch((e) => aviso(errorTexto(e), true));
}

async function modalTarea(t) {
  if (!t) return;
  const uid = E.sesion.user.id;
  const asigna = puede('gestionar_tareas');
  const mia = t.asignada_a === uid;
  const [rc, dir, re] = await Promise.all([
    sb.from('tarea_comentarios').select('*').eq('tarea_id', t.id).order('creado_en'),
    directorio(),
    t.evento_id ? sb.from('eventos').select('id,nombre,fecha_inicio').eq('id', t.evento_id).maybeSingle() : null,
  ]);
  const comentarios = (rc.data || []).filter((c) => c.tarea_id === t.id);
  const evento = re?.data;
  const botones = [];
  if (mia && ['pendiente', 'con_correcciones'].includes(t.estado)) botones.push(['en_proceso', 'Empezar', 'azul']);
  if (mia && ['pendiente', 'en_proceso', 'con_correcciones'].includes(t.estado)) botones.push(['en_revision', 'Enviar a revisión', 'rojo']);
  if (asigna && t.estado !== 'aprobada') botones.push(['aprobada', 'Aprobar', 'azul']);
  if (asigna && ['en_revision', 'aprobada'].includes(t.estado)) botones.push(['con_correcciones', 'Pedir correcciones', 'papel']);

  abrirModal(t.titulo, `${nombreDe(dir, t.asignada_a)}${t.puesto ? ' · ' + (PUESTOS[t.puesto]?.nombre || '') : ''}`, `
    <p class="acciones" style="margin:0 0 12px">${chip(t.estado, EST_TAREA[t.estado])}
      <span class="ayuda">${t.fecha_entrega ? 'Entrega: ' + cuandoEntrega(t.fecha_entrega) : 'Sin fecha de entrega'}</span></p>
    ${t.descripcion ? `<p style="white-space:pre-wrap">${esc(t.descripcion)}</p>` : ''}
    ${evento ? `<p><button class="btn-texto" id="ver-evento">Evento: ${esc(evento.nombre)} · ${fechaDia(evento.fecha_inicio)} →</button></p>` : ''}
    ${t.drive_url ? `<p>${enlace(t.drive_url, 'Ver entrega en Drive')}</p>` : ''}
    ${mia || asigna ? `<form id="f-link" class="fila-form"><input type="url" name="link" placeholder="Pega aquí el link de Drive de tu entrega" value="${esc(t.drive_url || '')}" aria-label="Link de Drive"><button class="btn papel chico">Guardar link</button></form>` : ''}
    ${botones.length ? `<div class="acciones" style="margin:14px 0">${botones.map(([k, txt, c]) => `<button class="btn ${c}" data-mover="${k}">${txt}</button>`).join('')}</div>` : ''}
    <h3 class="sub-h">Comentarios</h3>
    <div class="comentarios">${comentarios.length ? comentarios.map((c) => `<div class="comentario ${c.autor_id === uid ? 'mio' : ''}">
      <b>${esc(nombreDe(dir, c.autor_id))}</b> <span class="ayuda">${fechaCorta(c.creado_en)} ${hora(c.creado_en)}</span><p>${esc(c.texto)}</p></div>`).join('') : '<p class="vacio">Sin comentarios todavía.</p>'}</div>
    <form id="f-com"><label class="campo"><span>Escribe un comentario</span><textarea name="texto" rows="2" required placeholder="${asigna ? 'Retroalimentación, ajustes o dudas…' : 'Dudas, avances o notas para quien te supervisa…'}"></textarea></label>
      <button class="btn rojo chico">Comentar</button></form>
    ${asigna ? '<div class="acciones" style="margin-top:16px"><button class="btn papel chico" id="editar">Editar tarea</button><button class="btn-texto" id="borrar">Borrar</button></div>' : ''}`, (m) => {
    const refrescar = async () => {
      const { data } = await sb.from('tareas').select('*').eq('id', t.id).maybeSingle();
      modalTarea(data && data.id === t.id ? data : t);
    };
    m.querySelector('#ver-evento')?.addEventListener('click', () => modalEvento(evento.id));
    m.querySelectorAll('[data-mover]').forEach((b) => (b.onclick = async () => {
      if (b.dataset.mover === 'con_correcciones' && !m.querySelector('#f-com').texto.value.trim()) {
        m.querySelector('#f-com').texto.focus();
        return aviso('Escribe en comentarios qué hay que corregir y vuelve a presionar.', true);
      }
      if (b.dataset.mover === 'con_correcciones') await sb.from('tarea_comentarios').insert({ tarea_id: t.id, autor_id: uid, texto: m.querySelector('#f-com').texto.value.trim() });
      const { error } = await sb.from('tareas').update({ estado: b.dataset.mover }).eq('id', t.id);
      if (error) return aviso(errorTexto(error), true);
      aviso({ en_proceso: '¡A darle! ✓', en_revision: 'Enviada a revisión ✓', aprobada: 'Tarea aprobada ✓', con_correcciones: 'Se pidieron correcciones' }[b.dataset.mover]);
      cerrarModal(); recargarVista();
    }));
    m.querySelector('#f-link')?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const { error } = await sb.from('tareas').update({ drive_url: ev.target.link.value.trim() || null }).eq('id', t.id);
      if (error) return aviso(errorTexto(error), true);
      aviso('Link guardado ✓'); t.drive_url = ev.target.link.value.trim() || null; refrescar();
    });
    m.querySelector('#f-com').onsubmit = async (ev) => {
      ev.preventDefault();
      const texto = ev.target.texto.value.trim(); if (!texto) return;
      const { error } = await sb.from('tarea_comentarios').insert({ tarea_id: t.id, autor_id: uid, texto });
      if (error) return aviso(errorTexto(error), true);
      refrescar();
    };
    m.querySelector('#editar')?.addEventListener('click', () => formTarea(t, dir));
    m.querySelector('#borrar')?.addEventListener('click', async () => {
      if (!confirm('¿Borrar esta tarea y sus comentarios?')) return;
      const { error } = await sb.from('tareas').delete().eq('id', t.id);
      if (error) return aviso(errorTexto(error), true);
      cerrarModal(); aviso('Tarea borrada'); recargarVista();
    });
  });
}

async function formTarea(t, dir) {
  const nueva = !t;
  t ??= { fecha_entrega: sumarDias(hoyISO(), 7) };
  const practicantes = dir.filter((p) => p.rol === 'practicante');
  const { data: eventos } = await sb.from('eventos').select('id,nombre,fecha_inicio').gte('fecha_inicio', sumarDias(hoyISO(), -30)).order('fecha_inicio');
  abrirModal(nueva ? 'Nueva tarea' : 'Editar tarea', 'Practicantes', `
    <form id="f">
      <label class="campo"><span>Tarea</span><input type="text" name="titulo" required value="${esc(t.titulo || '')}" placeholder="Ej. Crónica de Siddharta"></label>
      <label class="campo"><span>Qué hay que hacer</span><textarea name="desc" rows="4" placeholder="Explica el entregable, el formato y cualquier referencia.">${esc(t.descripcion || '')}</textarea></label>
      <label class="campo"><span>Para</span><select name="para" required>
        ${nueva ? `<optgroup label="Todo un puesto">${Object.entries(PUESTOS).map(([k, x]) => `<option value="puesto:${k}">Todos en ${esc(x.nombre)}</option>`).join('')}</optgroup>` : ''}
        <optgroup label="Una persona">${practicantes.map((p) => `<option value="${p.id}" ${t.asignada_a === p.id ? 'selected' : ''}>${esc(p.nombre)} · ${esc(PUESTOS[p.puesto_practica]?.nombre || '')}</option>`).join('')}</optgroup>
      </select></label>
      ${!practicantes.length ? '<p class="ayuda">Aún no hay practicantes aprobados. Si eliges "Todos en…", la tarea no se crea hasta que haya alguien en ese puesto.</p>' : ''}
      <div class="dos-col">
        <label class="campo"><span>Fecha de entrega</span><input type="date" name="fecha" value="${esc(t.fecha_entrega || '')}"></label>
        <label class="campo"><span>Evento (opcional)</span><select name="evento"><option value="">—</option>${(eventos || []).map((x) => `<option value="${x.id}" ${t.evento_id === x.id ? 'selected' : ''}>${esc(x.nombre)} · ${fechaDia(x.fecha_inicio)}</option>`).join('')}</select></label>
      </div>
      <label class="campo"><span>Link de Drive con material o referencias (opcional)</span><input type="url" name="drive" value="${esc(t.drive_url || '')}"></label>
      <button class="btn rojo bloque">${nueva ? 'Asignar tarea' : 'Guardar cambios'}</button>
    </form>`, (m) => {
    const f = m.querySelector('#f');
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const base = { titulo: f.titulo.value.trim(), descripcion: f.desc.value.trim() || null, fecha_entrega: f.fecha.value || null,
        evento_id: f.evento.value || null, drive_url: f.drive.value.trim() || null };
      let r;
      if (!nueva) {
        const p = practicantes.find((x) => x.id === f.para.value);
        r = await sb.from('tareas').update({ ...base, asignada_a: f.para.value, puesto: p?.puesto_practica || t.puesto }).eq('id', t.id);
      } else {
        const destino = f.para.value.startsWith('puesto:')
          ? practicantes.filter((p) => p.puesto_practica === f.para.value.slice(7))
          : practicantes.filter((p) => p.id === f.para.value);
        if (!destino.length) return aviso('No hay practicantes en ese puesto todavía.', true);
        r = await sb.from('tareas').insert(destino.map((p) => ({ ...base, asignada_a: p.id, puesto: p.puesto_practica })));
      }
      if (r.error) return aviso(errorTexto(r.error), true);
      cerrarModal(); aviso(nueva ? 'Tarea asignada ✓' : 'Tarea actualizada ✓'); recargarVista();
    };
  });
}

// =====================================================================
//  VENDER
// =====================================================================
async function vistaVender(v) {
  const productos = (await cargarCatalogo()).filter((p) => p.activo);
  const indice = new Map(productos.flatMap((p) => p.variantes.map((va) => [va.id, { ...va, prod: p.nombre }])));
  for (const id of [...E.carrito.keys()]) if (!indice.has(id)) E.carrito.delete(id);
  const canales = JSON.parse(localStorage.getItem('machin_canales') || '[]');
  const canalActual = sessionStorage.getItem('machin_canal') || canales[0] || '';

  v.innerHTML = `
    <p><a class="btn-texto" href="#/inicio">← Volver</a></p><p class="kicker">Stand MACHIN</p><h1>Registrar venta</h1>
    <label class="campo" style="margin-top:14px"><span>Evento o canal de venta</span>
      <input type="text" id="canal" list="lista-canales" placeholder="Ej. Bazar navideño, Expo Vinyl, Instagram" value="${esc(canalActual)}">
      <datalist id="lista-canales">${canales.map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
    </label>
    ${puede('ver_ventas') ? `<div class="pasada">
      <label class="interruptor"><input type="checkbox" id="pasada-on" ${E.pasada.on ? 'checked' : ''}><span>Registrar una venta pasada (otra fecha)</span></label>
      <div id="pasada-campos" ${E.pasada.on ? '' : 'hidden'}>
        <div class="fila-campos">
          <label class="campo"><span>Fecha de la venta</span><input type="date" id="pasada-fecha" max="${hoyISO()}" value="${esc(E.pasada.fecha || hoyISO())}"></label>
          <label class="campo"><span>Hora (aprox.)</span><input type="time" id="pasada-hora" value="${esc(E.pasada.hora || '12:00')}"></label>
        </div>
        <label class="interruptor"><input type="checkbox" id="pasada-descontar" ${E.pasada.descontar ? 'checked' : ''}><span>Restar las piezas del inventario</span></label>
        <p class="ayuda" style="margin-top:4px">Déjalo prendido si capturaste tu inventario antes de esa venta: las piezas se restan. Apágalo solo si la venta es de antes de capturar tus existencias, para no restarlas dos veces.</p>
      </div></div>` : ''}
    <p class="ayuda">Toca una pieza para agregarla. Cada toque suma una.</p>
    <div id="catalogo"></div>
    <div class="titulo-seccion"><h2>Mis ventas de hoy</h2></div>
    <div id="mis-ventas"></div>
    <div class="barra-cobro" id="barra"></div>`;

  const canalInput = v.querySelector('#canal');
  canalInput.oninput = () => sessionStorage.setItem('machin_canal', canalInput.value);

  // Venta pasada (solo dirección)
  const pasadaActiva = () => puede('ver_ventas') && E.pasada.on;
  const sinLimite = () => pasadaActiva() && !E.pasada.descontar;
  const limite = (va) => (sinLimite() ? 9999 : va.disponibles);
  const fechaPasada = () => {
    if (!pasadaActiva()) return null;
    const [a, m, d] = (E.pasada.fecha || hoyISO()).split('-').map(Number);
    const [h, mi] = (E.pasada.hora || '12:00').split(':').map(Number);
    return new Date(a, m - 1, d, h || 0, mi || 0);
  };
  if (puede('ver_ventas')) {
    const on = v.querySelector('#pasada-on'), campos = v.querySelector('#pasada-campos');
    on.onchange = () => { E.pasada.on = on.checked; campos.hidden = !on.checked; pintarCatalogo(); pintarBarra(); };
    v.querySelector('#pasada-fecha').onchange = (e) => (E.pasada.fecha = e.target.value);
    v.querySelector('#pasada-hora').onchange = (e) => (E.pasada.hora = e.target.value);
    v.querySelector('#pasada-descontar').onchange = (e) => { E.pasada.descontar = e.target.checked; pintarCatalogo(); };
  }

  const pintarCatalogo = () => {
    v.querySelector('#catalogo').innerHTML = productos.map((p) => {
      // Las piezas únicas ya vendidas (AFTERFLASH) no se muestran
      const vars = p.variantes.filter((va) => va.activo && (sinLimite() || !(p.categoria === 'postcard' && va.disponibles <= 0)));
      if (!vars.length) return '';
      return `<section class="producto"><div class="producto-cabeza"><h3>${esc(p.nombre)}</h3></div>
        <div class="variantes-grid">${vars.map((va) => {
          const en = E.carrito.get(va.id) || 0;
          const quedan = va.disponibles - en;
          return `<button class="variante-btn" data-var="${va.id}" ${limite(va) - en <= 0 ? 'disabled' : ''}>
            ${en ? `<span class="en-carrito">${en}</span>` : ''}
            <b>${puntoColor(va.color)}${esc(va.etiqueta)}</b>
            <span class="sub num">${dinero(va.precio_venta)}</span>
            <span class="sub num ${claseStock(quedan)}">${quedan <= 0 ? 'Agotado' : `Quedan ${quedan}`}</span>
          </button>`;
        }).join('')}</div></section>`;
    }).join('') || '<p class="vacio">Todavía no hay piezas activas en el inventario.</p>';
    v.querySelectorAll('[data-var]').forEach((b) => (b.onclick = () => {
      E.carrito.set(b.dataset.var, (E.carrito.get(b.dataset.var) || 0) + 1);
      pintarCatalogo(); pintarBarra();
    }));
  };

  const totalCarrito = () => [...E.carrito].reduce((a, [id, n]) => a + n * indice.get(id).precio_venta, 0);
  const piezasCarrito = () => [...E.carrito.values()].reduce((a, n) => a + n, 0);

  const pintarBarra = () => {
    const barra = v.querySelector('#barra');
    const n = piezasCarrito();
    barra.classList.toggle('oculto', n === 0);
    barra.innerHTML = `<div class="dentro"><div class="crece"><div class="etiqueta-cifra">${n} pieza(s)</div>
      <div class="cifra chica num">${dinero(totalCarrito())}</div></div>
      <button class="btn papel chico" id="vaciar">Vaciar</button><button class="btn rojo" id="cobrar">Cobrar</button></div>`;
    barra.querySelector('#vaciar').onclick = () => { E.carrito.clear(); pintarCatalogo(); pintarBarra(); };
    barra.querySelector('#cobrar').onclick = abrirCobro;
  };

  const abrirCobro = () => {
    const filas = () => [...E.carrito].map(([id, n]) => {
      const va = indice.get(id);
      return `<li><span class="crece"><b>${esc(va.prod)}</b><br><span class="sub">${esc(va.etiqueta)} · ${dinero(va.precio_venta)}</span></span>
        <span class="contador"><button type="button" data-menos="${id}" aria-label="Quitar uno">−</button><output>${n}</output>
        <button type="button" data-mas="${id}" aria-label="Agregar uno" ${n >= limite(va) ? 'disabled' : ''}>+</button></span></li>`;
    }).join('');
    const fp = fechaPasada();
    abrirModal('Cobrar', canalInput.value || 'Venta', `
      ${fp ? `<div class="aviso-pasada"><b>Venta pasada:</b> ${esc(fechaLarga(fp))} · ${hora(fp)}${E.pasada.descontar ? '' : '<br>No se restarán piezas del inventario.'}</div>` : ''}
      <ul class="lista" id="items">${filas()}</ul>
      <div class="tarjeta negra" style="margin:14px 0"><div class="etiqueta-cifra">Total a cobrar</div><div class="cifra num" id="total">${dinero(totalCarrito())}</div></div>
      <fieldset class="campo"><legend>Método de pago</legend><div class="opciones">
        <label class="opcion"><input type="radio" name="metodo" value="efectivo" checked><span>Efectivo</span></label>
        <label class="opcion"><input type="radio" name="metodo" value="tarjeta"><span>Tarjeta o transferencia</span></label>
      </div></fieldset>
      <label class="campo"><span>Nota (opcional)</span><input type="text" id="nota"></label>
      <button class="btn rojo bloque" id="confirmar">Registrar venta</button>`, (m) => {
      const refrescar = () => {
        if (!E.carrito.size) { cerrarModal(); pintarCatalogo(); pintarBarra(); return; }
        m.querySelector('#items').innerHTML = filas();
        m.querySelector('#total').textContent = dinero(totalCarrito());
        enlazar(); pintarCatalogo(); pintarBarra();
      };
      const enlazar = () => {
        m.querySelectorAll('[data-menos]').forEach((b) => (b.onclick = () => {
          const n = E.carrito.get(b.dataset.menos) - 1;
          n > 0 ? E.carrito.set(b.dataset.menos, n) : E.carrito.delete(b.dataset.menos); refrescar();
        }));
        m.querySelectorAll('[data-mas]').forEach((b) => (b.onclick = () => { E.carrito.set(b.dataset.mas, E.carrito.get(b.dataset.mas) + 1); refrescar(); }));
      };
      enlazar();
      m.querySelector('#confirmar').onclick = async (ev) => {
        ev.target.disabled = true;
        const items = [...E.carrito].map(([variante_id, cantidad]) => ({ variante_id, cantidad }));
        const canal = canalInput.value.trim();
        const metodo = m.querySelector('[name=metodo]:checked').value;
        const fecha = fechaPasada();
        if (fecha && fecha > new Date()) { ev.target.disabled = false; return aviso('La fecha de la venta no puede ser futura.', true); }
        const { data: ventaId, error } = await sb.rpc('registrar_venta', {
          p_canal: canal, p_metodo: metodo, p_items: items, p_nota: m.querySelector('#nota').value,
          p_fecha: fecha ? fecha.toISOString() : null, p_descontar: fecha ? E.pasada.descontar : true,
        });
        if (error) { ev.target.disabled = false; return aviso(errorTexto(error), true); }
        if (canal) localStorage.setItem('machin_canales', JSON.stringify([canal, ...canales.filter((c) => c !== canal)].slice(0, 12)));
        // Datos para el recibo (se arman aquí mismo, sin otra consulta)
        const venta = {
          id: ventaId, fecha: (fecha || new Date()).toISOString(), canal, metodo, total: totalCarrito(),
          vendedor: { nombre: E.perfil?.nombre },
          venta_items: [...E.carrito].map(([vid, n]) => {
            const va = indice.get(vid);
            return { cantidad: n, precio_unitario: va.precio_venta, variante: { etiqueta: va.etiqueta, producto: { nombre: va.prod } } };
          }),
        };
        E.carrito.clear(); aviso(fecha ? `Venta del ${fechaCorta(fecha)} registrada ✓ (la ves en Caja)` : 'Venta registrada ✓'); recargarVista();
        modalRecibo(venta, true);
      };
    });
  };

  // Mis ventas de hoy
  const { data: mias, error } = await sb.from('ventas')
    .select('id, fecha, canal, metodo, total, venta_items(cantidad, precio_unitario, variante:variantes(etiqueta, producto:productos(nombre)))')
    .eq('vendedor_id', E.sesion.user.id).gte('fecha', inicioDeHoy().toISOString()).order('fecha', { ascending: false });
  if (error) throw error;
  v.querySelector('#mis-ventas').innerHTML = mias.length ? `<ul class="lista">${mias.map((x) => `
    <li><span class="num" style="font-weight:800">${hora(x.fecha)}</span>
      <span class="crece">${x.venta_items.map((i) => `${i.cantidad} × ${esc(i.variante?.producto?.nombre)} · ${esc(i.variante?.etiqueta)}`).join('<br>')}
      <br><span class="sub">${esc(x.canal || 'Sin canal')} · ${x.metodo === 'efectivo' ? 'Efectivo' : 'Tarjeta'}</span></span>
      <span style="text-align:right"><span class="num" style="font-weight:800">${dinero(x.total)}</span><br><button class="btn-texto" data-recibo="${x.id}">Recibo</button></span></li>`).join('')}</ul>
      <p class="ayuda">¿Te equivocaste en una venta? Avísale a la dirección para corregirla.</p>`
    : '<p class="vacio">Aún no registras ventas hoy.</p>';
  v.querySelectorAll('#mis-ventas [data-recibo]').forEach((b) => (b.onclick = () =>
    modalRecibo({ ...mias.find((x) => x.id === b.dataset.recibo), vendedor: { nombre: E.perfil?.nombre } })));

  pintarCatalogo(); pintarBarra();
}

// =====================================================================
//  MERCH (inventario, precios y costos)
// =====================================================================
async function vistaMerch(v) {
  const productos = (await cargarCatalogo()).filter((p) => p.activo);
  const editar = puede('editar_inventario');
  const conCostos = puede('ver_costos');
  const cats = ['todo', ...new Set(productos.map((p) => p.categoria))];
  if (!cats.includes(E.filtroMerch)) E.filtroMerch = 'todo';
  const visibles = productos.filter((p) => E.filtroMerch === 'todo' || p.categoria === E.filtroMerch);
  const activas = (p) => p.variantes.filter((x) => x.activo);
  const piezas = (p) => activas(p).reduce((a, x) => a + Math.max(0, x.disponibles), 0);
  const total = productos.reduce((a, p) => a + piezas(p), 0);
  const valorVenta = productos.reduce((a, p) => a + activas(p).reduce((b, x) => b + Math.max(0, x.disponibles) * x.precio_venta, 0), 0);
  const ganancia = productos.reduce((a, p) => a + activas(p).reduce((b, x) => b + (x.costo == null ? 0 : Math.max(0, x.disponibles) * (x.precio_venta - x.costo)), 0), 0);
  const porAgotarse = productos.flatMap((p) => activas(p).filter((x) => x.disponibles > 0 && x.disponibles <= 2 && p.categoria !== 'postcard').map((x) => `${p.nombre} · ${x.etiqueta}`));

  v.innerHTML = `
    <p class="kicker">Merch oficial</p><h1>Inventario</h1>
    <div class="numeros" style="margin:14px 0">
      <div><span class="etiqueta-cifra">Piezas disponibles</span><b class="num">${total}</b></div>
      <div><span class="etiqueta-cifra">Valen a precio de venta</span><b class="num">${dinero(valorVenta)}</b></div>
      ${conCostos ? `<div><span class="etiqueta-cifra">Ganancia si se vende todo</span><b class="num">${dinero(ganancia)}</b><small>Solo piezas con costo capturado</small></div>` : ''}
    </div>
    ${porAgotarse.length ? `<p class="aviso-caja"><b>Por agotarse:</b> ${porAgotarse.slice(0, 3).map(esc).join(' · ')}${porAgotarse.length > 3 ? ` y ${porAgotarse.length - 3} más (ábrelos abajo)` : ''}</p>` : ''}
    <div class="acciones" style="margin-bottom:14px">
      ${editar ? '<button class="btn rojo chico" id="nuevo-producto">+ Producto</button>' : ''}
      <button class="btn papel chico" id="exportar">Exportar a Excel</button>
      ${editar ? '<button class="btn papel chico" id="historial">Historial de piezas</button>' : ''}
    </div>
    <div class="filtros">${cats.map((c) => `<button data-cat="${c}" class="${c === E.filtroMerch ? 'activo' : ''}">${c === 'todo' ? 'Todo' : CATEGORIAS[c]}</button>`).join('')}</div>
    <div class="productos">${visibles.map((p) => {
      const vars = activas(p);
      const n = piezas(p);
      return `<section class="producto tarjeta-producto">
        <div class="producto-cabeza">
          <div class="crece"><span class="sticker chico ${p.categoria === 'sticker' ? 'lila' : p.categoria === 'llavero' ? 'azul' : p.categoria === 'postcard' ? 'negro' : ''}">${CATEGORIAS[p.categoria]}</span>
            <h3 style="margin-top:6px">${esc(p.nombre)}</h3>
            <span class="ayuda">${vars.length} variante(s) · ${dinero(Math.min(...vars.map((x) => +x.precio_venta)) || 0)}${new Set(vars.map((x) => +x.precio_venta)).size > 1 ? ' en adelante' : ''}</span></div>
          <div class="disponibles ${claseStock(n)}"><b class="num">${n}</b><span>disponibles</span></div>
        </div>
        <details class="desplegable">
          <summary>Ver variantes${conCostos ? ', precios y costos' : ' y precios'}</summary>
          <div class="tabla-wrap"><table>
            <thead><tr><th>Variante</th><th class="der">Disp.</th><th class="der">Precio</th>
            ${conCostos ? '<th class="der">Costo</th><th class="der">Ganancia</th>' : ''}</tr></thead>
            <tbody>${vars.map((x) => `<tr>
              <td>${puntoColor(x.color)}${esc(x.etiqueta)}</td>
              <td class="der num ${claseStock(x.disponibles)}">${x.disponibles}</td>
              <td class="der num">${dinero(x.precio_venta)}</td>
              ${conCostos ? `<td class="der num">${x.costo == null ? '—' : dinero(x.costo)}</td>
                <td class="der num">${x.costo == null ? '—' : dinero(x.precio_venta - x.costo)}</td>` : ''}
            </tr>`).join('') || `<tr><td colspan="5" class="ayuda">Sin variantes.</td></tr>`}</tbody>
          </table></div>
          ${editar ? `<div class="acciones" style="margin-top:10px">
            <button class="btn chico" data-capturar="${p.id}">Capturar piezas</button>
            <button class="btn papel chico" data-precios="${p.id}">Precios${conCostos ? ' y costos' : ''}</button>
            <button class="btn papel chico" data-variante="${p.id}">+ Variante</button></div>` : ''}
        </details></section>`;
    }).join('') || '<p class="vacio">No hay productos en esta categoría.</p>'}</div>`;

  v.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => { E.filtroMerch = b.dataset.cat; recargarVista(); }));
  v.querySelector('#exportar').onclick = () => exportarExcel('MACHIN inventario', {
    Inventario: productos.flatMap((p) => activas(p).map((x) => ({
      Producto: p.nombre, Categoria: CATEGORIAS[p.categoria], Variante: x.etiqueta, Disponibles: x.disponibles,
      'Precio de venta': +x.precio_venta,
      ...(conCostos ? { 'Costo de producción': x.costo, 'Ganancia por pieza': x.costo == null ? null : x.precio_venta - x.costo } : {}),
    }))),
  }).catch((e) => aviso(errorTexto(e), true));
  v.querySelector('#nuevo-producto')?.addEventListener('click', modalNuevoProducto);
  v.querySelector('#historial')?.addEventListener('click', () => modalHistorial(productos));
  v.querySelectorAll('[data-capturar]').forEach((b) => (b.onclick = () => modalCaptura(productos.find((p) => p.id === b.dataset.capturar))));
  v.querySelectorAll('[data-precios]').forEach((b) => (b.onclick = () => modalPrecios(productos.find((p) => p.id === b.dataset.precios))));
  v.querySelectorAll('[data-variante]').forEach((b) => (b.onclick = () => modalVariante(productos.find((p) => p.id === b.dataset.variante))));
}

function modalCaptura(p) {
  const vars = p.variantes.filter((x) => x.activo);
  abrirModal(p.nombre, 'Capturar piezas', `
    <fieldset class="campo"><legend>¿Qué vas a registrar?</legend><div class="opciones">
      <label class="opcion"><input type="radio" name="modo" value="entrada" checked><span>Entraron piezas</span></label>
      <label class="opcion"><input type="radio" name="modo" value="conteo"><span>Conteo real</span></label>
      <label class="opcion"><input type="radio" name="modo" value="cortesia"><span>Cortesía / regalo</span></label>
    </div><small id="explica"></small></fieldset>
    <ul class="lista">${vars.map((x) => `<li><span class="crece">${puntoColor(x.color)}${esc(x.etiqueta)}<br><span class="sub">Hoy: ${x.disponibles}</span></span>
      <input type="number" inputmode="numeric" min="0" step="1" data-id="${x.id}" data-hoy="${x.disponibles}" style="width:90px" placeholder="0"></li>`).join('')}</ul>
    <label class="campo" style="margin-top:14px"><span>Nota (opcional)</span><input type="text" id="nota" placeholder="Ej. Lote de diciembre, regalo a banda…"></label>
    <button class="btn rojo bloque" id="guardar">Guardar</button>`, (m) => {
    const textos = {
      entrada: 'Escribe cuántas piezas NUEVAS llegaron. Se suman a lo que ya hay.',
      conteo: 'Escribe cuántas piezas hay en realidad. La app ajusta la diferencia. Deja vacío lo que no contaste.',
      cortesia: 'Escribe cuántas piezas se regalaron. Se restan sin contar como venta.',
    };
    const modo = () => m.querySelector('[name=modo]:checked').value;
    const explicar = () => (m.querySelector('#explica').textContent = textos[modo()]);
    m.querySelectorAll('[name=modo]').forEach((r) => (r.onchange = explicar)); explicar();
    m.querySelector('#guardar').onclick = async (ev) => {
      const nota = m.querySelector('#nota').value.trim() || null;
      const filas = [];
      m.querySelectorAll('[data-id]').forEach((i) => {
        if (i.value === '') return;
        const n = parseInt(i.value, 10); if (isNaN(n) || n < 0) return;
        const hoy = +i.dataset.hoy;
        if (modo() === 'entrada' && n > 0) filas.push({ variante_id: i.dataset.id, tipo: 'entrada', cantidad: n, nota });
        if (modo() === 'cortesia' && n > 0) filas.push({ variante_id: i.dataset.id, tipo: 'cortesia', cantidad: -n, nota });
        if (modo() === 'conteo' && n !== hoy) filas.push({ variante_id: i.dataset.id, tipo: 'ajuste', cantidad: n - hoy, nota: nota || 'Conteo real' });
      });
      if (!filas.length) return aviso('No hay cambios que guardar', true);
      ev.target.disabled = true;
      const { error } = await sb.from('movimientos_inventario').insert(filas);
      if (error) { ev.target.disabled = false; return aviso(errorTexto(error), true); }
      cerrarModal(); aviso('Piezas actualizadas ✓'); recargarVista();
    };
  });
}

function modalVariante(p) {
  const esCamiseta = p.categoria === 'camiseta';
  const conColor = ['llavero', 'sticker'].includes(p.categoria);
  const esPostcard = p.categoria === 'postcard';
  abrirModal(p.nombre, 'Nueva variante', `
    <form id="f">
      ${esCamiseta ? `<label class="campo"><span>Talla</span><input type="text" name="talla" placeholder="Ej. XXL"></label>` : ''}
      ${conColor ? `<div class="dos-col"><label class="campo"><span>Diseño (1–7)</span><input type="number" name="diseno" min="1" max="20"></label>
        <label class="campo"><span>Color</span><select name="color"><option value="">—</option>${Object.keys(COLORES).map((c) => `<option value="${c}">${c[0].toUpperCase() + c.slice(1)}</option>`).join('')}</select></label></div>` : ''}
      ${esPostcard ? `<div class="dos-col"><label class="campo"><span>Edición</span><input type="text" name="edicion" placeholder="Ej. Expo Vinyl"></label>
        <label class="campo"><span>Piezas en la edición</span><input type="number" name="piezas" min="1" max="200" placeholder="20"></label></div>
        <p class="ayuda">Se crea una pieza numerada por cada número (1/20, 2/20…), con 1 disponible cada una.</p>` : ''}
      ${esPostcard ? '' : `<label class="campo"><span>Nombre de la variante</span><input type="text" name="etiqueta" required placeholder="Se llena solo, puedes cambiarlo"></label>`}
      <div class="dos-col">
        <label class="campo"><span>Precio de venta</span><input type="number" name="precio" min="0" step="0.5" required value="${p.variantes[0]?.precio_venta ?? ''}"></label>
        ${puede('ver_costos') ? `<label class="campo"><span>Costo de producción</span><input type="number" name="costo" min="0" step="0.5"></label>` : ''}
      </div>
      <button class="btn rojo bloque">Agregar</button>
    </form>`, (m) => {
    const f = m.querySelector('#f');
    const autollenar = () => {
      if (!f.etiqueta) return;
      if (esCamiseta && f.talla.value) f.etiqueta.value = `Talla ${f.talla.value.toUpperCase()}`;
      if (conColor && (f.diseno.value || f.color.value)) f.etiqueta.value = [f.diseno.value && `Diseño ${f.diseno.value}`, f.color.value && f.color.value[0].toUpperCase() + f.color.value.slice(1)].filter(Boolean).join(' · ');
    };
    f.querySelectorAll('input,select').forEach((i) => i.addEventListener('input', autollenar));
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const boton = f.querySelector('button'); boton.disabled = true;
      try {
        const base = { producto_id: p.id, precio_venta: parseFloat(f.precio.value) || 0 };
        let filas;
        if (esPostcard) {
          const n = parseInt(f.piezas.value, 10); const ed = f.edicion.value.trim();
          if (!n || !ed) throw new Error('Escribe la edición y el número de piezas');
          filas = Array.from({ length: n }, (_, i) => ({ ...base, etiqueta: `${ed} ${i + 1}/${n}`, edicion: ed, numero: i + 1, orden: i + 1 }));
        } else {
          filas = [{ ...base, etiqueta: f.etiqueta.value.trim(), talla: f.talla?.value.trim().toUpperCase() || null,
            diseno: f.diseno?.value ? +f.diseno.value : null, color: f.color?.value || null, orden: 100 + p.variantes.length }];
        }
        const { data, error } = await sb.from('variantes').insert(filas).select('id');
        if (error) throw /duplicate/i.test(error.message) ? new Error('Ya existe una variante con ese nombre') : error;
        if (esPostcard) {
          const { error: e2 } = await sb.from('movimientos_inventario').insert(data.map((d) => ({ variante_id: d.id, tipo: 'entrada', cantidad: 1, nota: 'Pieza única' })));
          if (e2) throw e2;
        }
        if (f.costo?.value) {
          const { error: e3 } = await sb.from('costos').upsert(data.map((d) => ({ variante_id: d.id, costo_produccion: parseFloat(f.costo.value) })));
          if (e3) throw e3;
        }
        cerrarModal(); aviso('Variante agregada ✓'); recargarVista();
      } catch (e) { boton.disabled = false; aviso(errorTexto(e), true); }
    };
  });
}

function modalNuevoProducto() {
  abrirModal('Nuevo producto', 'Merch', `
    <form id="f">
      <label class="campo"><span>Categoría</span><select name="categoria">${Object.entries(CATEGORIAS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
      <label class="campo"><span>Nombre</span><input type="text" name="nombre" required placeholder="Ej. Tote bag MACHIN"></label>
      <p class="ayuda">Después agrega sus variantes (tallas, colores o piezas) con “+ Variante”.</p>
      <button class="btn rojo bloque">Crear producto</button>
    </form>`, (m) => {
    const f = m.querySelector('#f');
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const { error } = await sb.from('productos').insert({ categoria: f.categoria.value, nombre: f.nombre.value.trim() });
      if (error) return aviso(/duplicate/i.test(error.message) ? 'Ya existe un producto con ese nombre' : errorTexto(error), true);
      cerrarModal(); aviso('Producto creado ✓'); recargarVista();
    };
  });
}

async function modalHistorial(productos) {
  const nombres = new Map(productos.flatMap((p) => p.variantes.map((x) => [x.id, `${p.nombre} · ${x.etiqueta}`])));
  const { data, error } = await sb.from('movimientos_inventario').select('*').order('fecha', { ascending: false }).limit(300);
  if (error) return aviso(errorTexto(error), true);
  const tipos = { entrada: 'Entrada', venta: 'Venta', cortesia: 'Cortesía', ajuste: 'Ajuste' };
  abrirModal('Historial de piezas', 'Últimos 300 movimientos', data.length ? `<ul class="lista">${data.map((x) => `
    <li><span class="crece"><b>${esc(nombres.get(x.variante_id) || '—')}</b><br><span class="sub">${fechaCorta(x.fecha)} ${hora(x.fecha)} · ${tipos[x.tipo]}${x.nota ? ' · ' + esc(x.nota) : ''}</span></span>
    <span class="num ${x.cantidad < 0 ? 'cero' : ''}">${x.cantidad > 0 ? '+' : ''}${x.cantidad}</span>
    ${!x.venta_id ? `<button class="btn-texto" data-borrar="${x.id}" aria-label="Deshacer">Deshacer</button>` : ''}</li>`).join('')}</ul>
    <p class="ayuda">Las ventas se corrigen desde Caja.</p>` : '<p class="vacio">Sin movimientos todavía.</p>', (m) => {
    m.querySelectorAll('[data-borrar]').forEach((b) => (b.onclick = async () => {
      if (!confirm('¿Deshacer este movimiento?')) return;
      const { error: e } = await sb.from('movimientos_inventario').delete().eq('id', b.dataset.borrar);
      if (e) return aviso(errorTexto(e), true);
      cerrarModal(); aviso('Movimiento deshecho'); recargarVista();
    }));
  });
}

// =====================================================================
//  RECIBO DE COMPRA (imagen PNG para mandar por DM)
//  Se dibuja en el celular, no se guarda en ningún servidor.
// =====================================================================
const folioDe = (id) => 'MCH-' + String(id || '').replace(/-/g, '').slice(-6).toUpperCase();
const RECIBO_IG = '@revista.machin';

let logoRecibo;
function cargarLogoRecibo() {
  logoRecibo ??= new Promise((ok) => {
    const img = new Image();
    img.onload = () => ok(img); img.onerror = () => ok(null);
    img.src = 'logo-horizontal.png';
  });
  return logoRecibo;
}

// Parte un texto en renglones que quepan en el ancho dado
function renglones(ctx, texto, ancho) {
  const palabras = String(texto || '').split(/\s+/);
  const out = []; let linea = '';
  for (const p of palabras) {
    const prueba = linea ? linea + ' ' + p : p;
    if (ctx.measureText(prueba).width > ancho && linea) { out.push(linea); linea = p; } else linea = prueba;
  }
  if (linea) out.push(linea);
  return out;
}

function dibujarRecibo(ctx, venta, para, logo) {
  const W = 1080, M = 84, DER = W - M;
  const TIT = '"Bebas Neue", "Arial Narrow", sans-serif';
  const TXT = '"Archivo", system-ui, sans-serif';
  const f = (peso, tam, fam = TXT) => (ctx.font = `${peso} ${tam}px ${fam}`);
  const linea = (y) => { ctx.save(); ctx.setLineDash([14, 10]); ctx.lineWidth = 3; ctx.strokeStyle = '#111';
    ctx.beginPath(); ctx.moveTo(M, y); ctx.lineTo(DER, y); ctx.stroke(); ctx.restore(); };

  // Fondo papel y marco
  ctx.fillStyle = '#F3EFE6'; ctx.fillRect(0, 0, W, ctx.canvas.height);
  ctx.textBaseline = 'alphabetic';
  let y = 92;

  // Logo
  if (logo) { const lw = 720, lh = lw * logo.height / logo.width; ctx.drawImage(logo, (W - lw) / 2, y, lw, lh); y += lh + 52; }
  else { f(400, 110, TIT); ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.fillText('REVISTA MACHIN', W / 2, y + 90); ctx.textAlign = 'left'; y += 150; }

  // Cinta roja tipo sticker
  ctx.save(); ctx.translate(W / 2, y + 62); ctx.rotate(-0.018);
  ctx.fillStyle = '#111'; ctx.fillRect(-W / 2 + M + 10, -52, W - 2 * M, 116);
  ctx.fillStyle = '#EA5746'; ctx.fillRect(-W / 2 + M, -62, W - 2 * M, 116);
  ctx.strokeStyle = '#111'; ctx.lineWidth = 5; ctx.strokeRect(-W / 2 + M, -62, W - 2 * M, 116);
  f(400, 104, TIT); ctx.fillStyle = '#FFFDF8'; ctx.textAlign = 'center'; ctx.fillText('RECIBO DE COMPRA', 0, 32);
  ctx.restore(); ctx.textAlign = 'left';
  y += 196;

  // Sticker azul "Merch oficial"
  ctx.save(); ctx.translate(DER - 120, y - 30); ctx.rotate(0.12);
  ctx.fillStyle = '#2F65C7'; ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(-118, -34, 236, 68, 34); ctx.fill(); ctx.stroke();
  f(400, 44, TIT); ctx.fillStyle = '#FFFDF8'; ctx.textAlign = 'center'; ctx.fillText('MERCH OFICIAL', 0, 15);
  ctx.restore(); ctx.textAlign = 'left';

  // Datos de la venta
  const d = new Date(venta.fecha || Date.now());
  const fecha = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  const datos = [
    ['Folio', folioDe(venta.id)],
    ['Fecha', `${fecha} · ${hora(d)}`],
    venta.canal ? ['Evento', venta.canal] : null,
    para ? ['Para', para] : null,
    venta.vendedor?.nombre ? ['Te atendió', primerNombre(venta.vendedor.nombre)] : null,
  ].filter(Boolean);
  for (const [k, val] of datos) {
    f(800, 26); ctx.fillStyle = '#6B665D'; ctx.fillText(k.toUpperCase(), M, y);
    f(500, 32); ctx.fillStyle = '#111';
    const rs = renglones(ctx, val, DER - M - 230);
    rs.forEach((r, i) => ctx.fillText(r, M + 230, y + i * 42));
    y += 42 * rs.length + 12;
  }
  y += 14; linea(y); y += 66;

  // Productos
  for (const it of venta.venta_items || []) {
    const sub = it.cantidad * it.precio_unitario;
    f(700, 36); ctx.fillStyle = '#111';
    const rs = renglones(ctx, it.variante?.producto?.nombre || 'Producto', DER - M - 230);
    rs.forEach((r, i) => ctx.fillText(r, M, y + i * 44));
    ctx.textAlign = 'right'; ctx.fillText(dinero(sub), DER, y); ctx.textAlign = 'left';
    y += 44 * (rs.length - 1) + 42;
    f(400, 29); ctx.fillStyle = '#6B665D';
    ctx.fillText(`${it.variante?.etiqueta || ''}${it.variante?.etiqueta ? '  ·  ' : ''}${it.cantidad} × ${dinero(it.precio_unitario)}`, M, y);
    y += 64;
  }
  y -= 10; linea(y); y += 34;

  // Total
  ctx.fillStyle = '#111'; ctx.fillRect(M, y, DER - M, 150);
  f(400, 64, TIT); ctx.fillStyle = '#FFFDF8'; ctx.fillText('TOTAL', M + 36, y + 98);
  f(400, 112, TIT); ctx.textAlign = 'right'; ctx.fillText(dinero(venta.total), DER - 36, y + 114); ctx.textAlign = 'left';
  y += 150 + 58;
  f(500, 30); ctx.fillStyle = '#111';
  ctx.fillText(`Pagado con ${venta.metodo === 'efectivo' ? 'efectivo' : 'tarjeta o transferencia'}`, M, y);
  y += 96;

  // Cierre
  ctx.textAlign = 'center';
  f(400, 58, TIT); ctx.fillStyle = '#111'; ctx.fillText('GRACIAS POR APOYAR LO INDEPENDIENTE', W / 2, y, DER - M);
  y += 64;
  f(400, 64, TIT); ctx.fillStyle = '#EA5746'; ctx.fillText(RECIBO_IG, W / 2, y);
  y += 58;
  f(400, 23); ctx.fillStyle = '#6B665D'; ctx.fillText('Comprobante de compra. No es un comprobante fiscal.', W / 2, y);
  ctx.textAlign = 'left';
  y += 76;

  // Marco
  ctx.strokeStyle = '#111'; ctx.lineWidth = 8; ctx.strokeRect(30, 30, W - 60, y - 60);
  return y;
}

async function crearRecibo(venta, para) {
  await Promise.all([
    document.fonts.load('400 60px "Bebas Neue"'),
    document.fonts.load('700 32px "Archivo"'), document.fonts.load('500 32px "Archivo"'), document.fonts.load('800 26px "Archivo"'),
  ]).catch(() => {});
  const logo = await cargarLogoRecibo();
  const borrador = document.createElement('canvas'); borrador.width = 1080; borrador.height = 6000;
  const alto = Math.ceil(dibujarRecibo(borrador.getContext('2d'), venta, para, logo));
  const lienzo = document.createElement('canvas'); lienzo.width = 1080; lienzo.height = alto;
  dibujarRecibo(lienzo.getContext('2d'), venta, para, logo);
  return new Promise((ok) => lienzo.toBlob(ok, 'image/png'));
}

function modalRecibo(venta, recienVendida = false) {
  if (!venta) return;
  const folio = folioDe(venta.id);
  const nombreArchivo = `Recibo MACHIN ${folio}.png`;
  let blob = null, url = null;
  abrirModal(recienVendida ? 'Venta registrada' : 'Recibo de compra', folio, `
    ${recienVendida ? '<p class="ayuda" style="margin-top:0">¿Quieres mandarle su recibo por DM a quien compró?</p>' : ''}
    <label class="campo"><span>Para (opcional): usuario de Instagram o nombre</span>
      <input type="text" id="para" placeholder="@usuario" autocomplete="off" autocapitalize="none"></label>
    <div class="recibo-vista"><img id="recibo-img" alt="Vista previa del recibo"></div>
    <div class="acciones" style="margin-top:14px">
      <button class="btn rojo" id="compartir" hidden>Compartir</button>
      <button class="btn azul" id="descargar">Descargar imagen</button>
      ${recienVendida ? '<button class="btn papel" data-cerrar>Listo</button>' : ''}
    </div>
    <p class="ayuda">En el celular: usa <b>Compartir</b> y elige Instagram, o descarga la imagen y mándala por DM. También puedes mantener presionada la imagen para guardarla.</p>`, (m) => {
    m.querySelectorAll('[data-cerrar]').forEach((b) => (b.onclick = cerrarModal));
    const img = m.querySelector('#recibo-img');
    const paraInput = m.querySelector('#para');
    const btnCompartir = m.querySelector('#compartir');
    let turno = 0, timer;
    const pintar = async () => {
      const mio = ++turno;
      const b = await crearRecibo(venta, paraInput.value.trim());
      if (mio !== turno || !b) return;
      if (url) URL.revokeObjectURL(url);
      blob = b; url = URL.createObjectURL(b); img.src = url;
      try { btnCompartir.hidden = !(navigator.canShare && navigator.canShare({ files: [new File([b], nombreArchivo, { type: 'image/png' })] })); } catch { btnCompartir.hidden = true; }
    };
    paraInput.oninput = () => { clearTimeout(timer); timer = setTimeout(pintar, 350); };
    m.querySelector('#descargar').onclick = () => {
      if (!blob) return;
      const a = document.createElement('a'); a.href = url; a.download = nombreArchivo;
      document.body.appendChild(a); a.click(); a.remove();
    };
    btnCompartir.onclick = async () => {
      if (!blob) return;
      try { await navigator.share({ files: [new File([blob], nombreArchivo, { type: 'image/png' })], title: 'Recibo MACHIN' }); }
      catch (e) { if (e?.name !== 'AbortError') aviso('No se pudo compartir. Usa “Descargar imagen”.', true); }
    };
    pintar();
  });
}

function modalPrecios(p) {
  const conCostos = puede('ver_costos');
  const vars = p.variantes.filter((x) => x.activo);
  abrirModal(p.nombre, 'Precios y costos', `
    <p class="ayuda">${conCostos ? 'El costo es lo que te cuesta producir cada pieza. La ganancia se calcula sola: precio menos costo.' : 'Precio de venta de cada variante.'}</p>
    ${vars.length > 1 ? `<div class="fila-form" style="margin-bottom:8px"><span class="ayuda" style="margin:0">Poner a todas:</span>
      <input type="number" min="0" step="0.5" inputmode="decimal" id="todo-precio" placeholder="Precio" style="width:100px">
      ${conCostos ? '<input type="number" min="0" step="0.5" inputmode="decimal" id="todo-costo" placeholder="Costo" style="width:100px">' : ''}</div>` : ''}
    <ul class="lista">${vars.map((x) => `<li style="flex-wrap:wrap">
      <span class="crece" style="min-width:130px">${puntoColor(x.color)}<b>${esc(x.etiqueta)}</b>${conCostos ? `<br><span class="sub">Ganancia: <span data-gan="${x.id}">${x.costo == null ? '—' : dinero(x.precio_venta - x.costo)}</span></span>` : ''}</span>
      <label class="campo" style="margin:0;width:100px"><span>Precio</span><input type="number" min="0" step="0.5" inputmode="decimal" data-precio="${x.id}" value="${x.precio_venta}"></label>
      ${conCostos ? `<label class="campo" style="margin:0;width:100px"><span>Costo</span><input type="number" min="0" step="0.5" inputmode="decimal" data-costo="${x.id}" value="${x.costo ?? ''}"></label>` : ''}
    </li>`).join('')}</ul>
    <button class="btn rojo bloque" id="guardar" style="margin-top:12px">Guardar</button>`, (m) => {
    const calcular = (id) => {
      const g = m.querySelector(`[data-gan="${id}"]`); if (!g) return;
      const pr = parseFloat(m.querySelector(`[data-precio="${id}"]`).value); const co = m.querySelector(`[data-costo="${id}"]`).value;
      g.textContent = co === '' || isNaN(pr) ? '—' : dinero(pr - parseFloat(co));
    };
    vars.forEach((x) => m.querySelectorAll(`[data-precio="${x.id}"],[data-costo="${x.id}"]`).forEach((i) => (i.oninput = () => calcular(x.id))));
    m.querySelector('#todo-precio')?.addEventListener('input', (e) => { vars.forEach((x) => { m.querySelector(`[data-precio="${x.id}"]`).value = e.target.value; calcular(x.id); }); });
    m.querySelector('#todo-costo')?.addEventListener('input', (e) => { vars.forEach((x) => { m.querySelector(`[data-costo="${x.id}"]`).value = e.target.value; calcular(x.id); }); });
    m.querySelector('#guardar').onclick = async (ev) => {
      ev.target.disabled = true;
      try {
        for (const x of vars) {
          const precio = parseFloat(m.querySelector(`[data-precio="${x.id}"]`).value) || 0;
          if (precio !== +x.precio_venta) {
            const { error } = await sb.from('variantes').update({ precio_venta: precio }).eq('id', x.id);
            if (error) throw error;
          }
        }
        if (conCostos) {
          const costos = vars.map((x) => ({ x, val: m.querySelector(`[data-costo="${x.id}"]`).value }))
            .filter(({ x, val }) => val !== '' && +val !== x.costo)
            .map(({ x, val }) => ({ variante_id: x.id, costo_produccion: parseFloat(val), actualizado_en: new Date().toISOString() }));
          if (costos.length) { const { error } = await sb.from('costos').upsert(costos); if (error) throw error; }
        }
        cerrarModal(); aviso('Guardado ✓'); recargarVista();
      } catch (e) { ev.target.disabled = false; aviso(errorTexto(e), true); }
    };
  });
}

// =====================================================================
//  DINERO (resumen, ventas, gastos y cortes por evento)
// =====================================================================
async function vistaDinero(v) {
  const pestanas = [
    ['resumen', 'Resumen', puede('ver_ventas') || puede('ver_saldos')],
    ['ventas', 'Ventas', puede('ver_ventas')],
    ['gastos', 'Gastos', puede('ver_gastos')],
    ['cortes', 'Cortes', puede('ver_ventas')],
  ].filter((x) => x[2]);
  let tab = sessionStorage.getItem('machin_dinero_tab');
  if (location.hash.includes('gastos')) tab = 'gastos';
  if (!pestanas.some((x) => x[0] === tab)) tab = pestanas[0][0];
  v.innerHTML = `
    <p class="kicker">${puede('ver_saldos') ? 'Solo dirección' : 'Dinero de MACHIN'}</p><h1>Dinero</h1>
    ${pestanas.length > 1 ? `<div class="pestanas-seccion" role="tablist">${pestanas.map(([k, t]) => `<button role="tab" data-tab="${k}" class="${k === tab ? 'activo' : ''}">${t}</button>`).join('')}</div>` : ''}
    <div id="panel"><div class="cargando" style="min-height:30vh"><p>Cargando…</p></div></div>`;
  v.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { sessionStorage.setItem('machin_dinero_tab', b.dataset.tab); history.replaceState(null, '', '#/dinero'); recargarVista(); }));
  const panel = v.querySelector('#panel');
  await { resumen: dineroResumen, ventas: dineroVentas, gastos: dineroGastos, cortes: dineroCortes }[tab](panel);
}

const mesesRecientes = (n = 6) => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); return isoDia(d).slice(0, 7); });
const mesCorto = (m) => new Intl.DateTimeFormat('es-MX', { month: 'short', year: '2-digit' }).format(dia(m + '-15'));
const finDeMes = (m) => { const d = dia(m + '-01'); return isoDia(new Date(d.getFullYear(), d.getMonth() + 1, 1)); };

async function dineroResumen(c) {
  const mes = sessionStorage.getItem('machin_mes_dinero') || hoyISO().slice(0, 7);
  const ini = new Date(mes + '-01T00:00:00');
  const fin = new Date(finDeMes(mes) + 'T00:00:00');
  const enMes = (f) => isoDia(f).startsWith(mes);
  const [ventas, gastos, saldos, rf, rc, rco] = await Promise.all([
    puede('ver_ventas') ? todas(() => sb.from('ventas').select('id,fecha,canal,metodo,total,venta_items(cantidad,variante_id)').gte('fecha', ini.toISOString()).lt('fecha', fin.toISOString())) : [],
    puede('ver_gastos') ? todas(() => sb.from('gastos').select('*').gte('fecha', mes + '-01').lt('fecha', finDeMes(mes))) : [],
    puede('ver_saldos') ? calcularSaldos() : null,
    puede('ver_gastos') ? sb.from('gastos_fijos').select('*').order('dia_pago') : { data: [] },
    puede('ver_saldos') ? sb.from('caja_movimientos').select('*').order('fecha', { ascending: false }).limit(40) : { data: [] },
    puede('ver_costos') ? sb.from('costos').select('*') : { data: [] },
  ]);
  const vm = ventas.filter((x) => enMes(x.fecha));
  const gm = gastos.filter((g) => g.fecha.startsWith(mes));
  const entro = vm.reduce((a, x) => a + +x.total, 0);
  const salio = gm.reduce((a, g) => a + +g.monto, 0);
  const costos = new Map((rco.data || []).map((x) => [x.variante_id, +x.costo_produccion]));
  const costoVendido = vm.reduce((a, x) => a + (x.venta_items || []).reduce((b, i) => b + (costos.get(i.variante_id) || 0) * i.cantidad, 0), 0);
  const fijos = (rf.data || []).filter((f) => f.activo);
  const pagados = new Set(gm.filter((g) => g.fijo_id).map((g) => g.fijo_id));
  const movCaja = rc.data || [];
  const nombresMov = { saldo_inicial: 'Saldo inicial', deposito: 'Depósito a tarjeta', retiro: 'Retiro', ajuste: 'Ajuste' };
  const timeline = [
    ...vm.map((x) => ({ f: x.fecha, t: `Venta · ${x.canal || 'Sin canal'}`, s: x.metodo === 'efectivo' ? 'Efectivo' : 'Tarjeta', m: +x.total })),
    ...gm.map((g) => ({ f: g.fecha + 'T12:00', t: g.concepto, s: g.categoria, m: -g.monto })),
    ...movCaja.filter((x) => enMes(x.fecha)).map((x) => ({ f: x.fecha, t: nombresMov[x.tipo], s: x.nota || '', m: null, x })),
  ].sort((a, b) => String(b.f).localeCompare(String(a.f)));

  c.innerHTML = `
    <div class="filtros">${mesesRecientes().map((m) => `<button data-mes="${m}" class="${m === mes ? 'activo' : ''}">${mesCorto(m)}</button>`).join('')}</div>
    <h2 style="margin-top:6px">${esc(nombreMes(mes))}</h2>
    <div class="estado-cuenta">
      ${puede('ver_ventas') ? `<div class="fila"><span><b>Entró</b><small>${vm.length} venta(s) de merch</small></span><b class="num">+ ${dinero(entro)}</b></div>` : ''}
      ${puede('ver_gastos') ? `<div class="fila"><span><b>Salió</b><small>${gm.length} gasto(s)</small></span><b class="num">− ${dinero(salio)}</b></div>` : ''}
      ${puede('ver_ventas') && puede('ver_gastos') ? `<div class="fila total ${entro - salio < 0 ? 'negativo' : ''}"><span><b>Quedó</b><small>Lo que entró menos lo que salió</small></span><b class="num">${dinero(entro - salio)}</b></div>` : ''}
    </div>
    ${puede('ver_costos') && vm.length ? `<p class="ayuda">Ganancia del merch vendido este mes (precio menos costo de producción): <b>${dinero(entro - costoVendido)}</b>.</p>` : ''}

    ${saldos ? `<div class="titulo-seccion"><h2>Dónde está el dinero hoy</h2></div>
      <div class="rejilla">
        <div class="tarjeta"><div class="etiqueta-cifra">Efectivo</div><div class="cifra num">${dinero(saldos.efectivo)}</div></div>
        <div class="tarjeta azul"><div class="etiqueta-cifra">Tarjeta y transferencias</div><div class="cifra num">${dinero(saldos.tarjeta)}</div></div>
        <div class="tarjeta negra"><div class="etiqueta-cifra">Total</div><div class="cifra num">${dinero(saldos.total)}</div></div>
      </div>
      <div class="acciones" style="margin-top:12px">
        <button class="btn azul chico" id="deposito">Deposité efectivo a la tarjeta</button>
        <button class="btn papel chico" id="mov-caja">Saldo inicial o ajuste</button>
      </div>` : ''}

    ${fijos.length ? `<div class="titulo-seccion"><h2>Pagos fijos de ${esc(mesCorto(mes))}</h2><span class="ayuda">${pagados.size} de ${fijos.length} pagados</span></div>
      <ul class="lista">${fijos.map((f) => `<li><span class="crece"><b>${esc(f.concepto)}</b><br><span class="sub">Día ${f.dia_pago} · ${f.metodo === 'efectivo' ? 'Efectivo' : 'Tarjeta'}</span></span>
        <span class="num" style="font-weight:800">${dinero(f.monto)}</span>
        ${pagados.has(f.id) ? chip('aprobada', 'Pagado') : puede('registrar_gastos') ? `<button class="btn rojo chico" data-pagar="${f.id}">Marcar pagado</button>` : chip('pendiente', 'Pendiente')}</li>`).join('')}</ul>` : ''}

    <div class="titulo-seccion"><h2>Movimientos del mes</h2></div>
    ${timeline.length ? `<ul class="lista">${timeline.slice(0, 25).map((x) => `<li><span class="crece"><b>${esc(x.t)}</b><br><span class="sub">${fechaCorta(x.f)}${x.s ? ' · ' + esc(x.s) : ''}</span></span>
      ${x.x ? `<span class="num" style="text-align:right">Ef. ${dinero(x.x.efectivo)}<br>Tar. ${dinero(x.x.tarjeta)}</span><button class="btn-texto" data-borrar-mov="${x.x.id}">Borrar</button>`
        : `<span class="num ${x.m < 0 ? 'cero' : ''}" style="font-weight:800">${x.m < 0 ? '− ' : '+ '}${dinero(Math.abs(x.m))}</span>`}</li>`).join('')}</ul>
      ${timeline.length > 25 ? '<p class="ayuda">Mostrando los 25 más recientes. Ve todo en Ventas y Gastos.</p>' : ''}` : '<p class="vacio">Sin movimientos este mes.</p>'}`;

  c.querySelectorAll('[data-mes]').forEach((b) => (b.onclick = () => { sessionStorage.setItem('machin_mes_dinero', b.dataset.mes); recargarVista(); }));
  c.querySelectorAll('[data-pagar]').forEach((b) => (b.onclick = () => pagarFijo(fijos.find((f) => f.id === b.dataset.pagar), mes)));
  enlazarCaja(c);
}

function pagarFijo(f, mes) {
  const fecha = mes === hoyISO().slice(0, 7) ? hoyISO() : `${mes}-${String(Math.min(f.dia_pago, 28)).padStart(2, '0')}`;
  abrirModal(f.concepto, 'Pago fijo', `
    <form id="f"><div class="dos-col">
      <label class="campo"><span>Monto</span><input type="number" name="monto" min="0" step="0.5" value="${f.monto}" required></label>
      <label class="campo"><span>Fecha de pago</span><input type="date" name="fecha" value="${fecha}" required></label></div>
      <fieldset class="campo"><legend>Se pagó con</legend><div class="opciones">
        <label class="opcion"><input type="radio" name="metodo" value="tarjeta" ${f.metodo === 'tarjeta' ? 'checked' : ''}><span>Tarjeta</span></label>
        <label class="opcion"><input type="radio" name="metodo" value="efectivo" ${f.metodo === 'efectivo' ? 'checked' : ''}><span>Efectivo</span></label></div></fieldset>
      <button class="btn rojo bloque">Registrar pago</button></form>`, (m) => {
    m.querySelector('#f').onsubmit = async (ev) => {
      ev.preventDefault(); const x = ev.target;
      const { error } = await sb.from('gastos').insert({ concepto: f.concepto, monto: parseFloat(x.monto.value), fecha: x.fecha.value, categoria: f.categoria, metodo: x.metodo.value, fijo_id: f.id, nota: 'Pago fijo' });
      if (error) return aviso(errorTexto(error), true);
      cerrarModal(); aviso('Pago registrado ✓'); recargarVista();
    };
  });
}

async function dineroVentas(c) {
  const periodo = sessionStorage.getItem('machin_periodo') || 'mes';
  const desde = (() => {
    const d = inicioDeHoy();
    if (periodo === 'hoy') return d;
    if (periodo === '7') { d.setDate(d.getDate() - 6); return d; }
    if (periodo === 'mes') { d.setDate(1); return d; }
    return null;
  })();
  const ventas = await todas(() => {
    let q = sb.from('ventas').select('id, fecha, canal, metodo, total, nota, vendedor:perfiles(nombre), venta_items(cantidad, precio_unitario, variante_id, variante:variantes(etiqueta, producto:productos(nombre)))').order('fecha', { ascending: false });
    if (desde) q = q.gte('fecha', desde.toISOString());
    return q;
  });
  let costos = new Map();
  if (puede('ver_costos')) { const { data } = await sb.from('costos').select('*'); costos = new Map((data || []).map((x) => [x.variante_id, +x.costo_produccion])); }
  const lista = desde ? ventas.filter((x) => new Date(x.fecha) >= desde) : ventas;
  const ingresos = lista.reduce((a, x) => a + +x.total, 0);
  const piezas = lista.reduce((a, x) => a + x.venta_items.reduce((b, i) => b + i.cantidad, 0), 0);
  let costoVendido = 0, sinCosto = 0;
  lista.forEach((x) => x.venta_items.forEach((i) => { costos.has(i.variante_id) ? (costoVendido += costos.get(i.variante_id) * i.cantidad) : (sinCosto += i.cantidad); }));
  c.innerHTML = `
    <div class="filtros">${[['hoy', 'Hoy'], ['7', '7 días'], ['mes', 'Este mes'], ['todo', 'Todo']].map(([k, t]) => `<button data-periodo="${k}" class="${k === periodo ? 'activo' : ''}">${t}</button>`).join('')}</div>
    <div class="rejilla">
      <div class="tarjeta roja"><div class="etiqueta-cifra">Ingresos</div><div class="cifra num">${dinero(ingresos)}</div><div>${lista.length} venta(s) · ${piezas} pieza(s)</div></div>
      ${puede('ver_costos') ? `<div class="tarjeta lila"><div class="etiqueta-cifra">Ganancia estimada</div><div class="cifra num">${dinero(ingresos - costoVendido)}</div>
        <div>${sinCosto ? `${sinCosto} pieza(s) sin costo capturado` : 'Ingresos menos costo de producción'}</div></div>` : ''}
    </div>
    <div class="titulo-seccion"><h2>Detalle</h2><button class="btn papel chico" id="exportar">Exportar a Excel</button></div>
    ${lista.length ? `<ul class="lista">${lista.map((x) => `<li>
      <span class="crece">${x.venta_items.map((i) => `${i.cantidad} × ${esc(i.variante?.producto?.nombre)} · ${esc(i.variante?.etiqueta)}`).join('<br>')}
      <br><span class="sub">${fechaCorta(x.fecha)} ${hora(x.fecha)} · ${esc(x.canal || 'Sin canal')} · ${esc(x.vendedor?.nombre || '—')} · ${x.metodo === 'efectivo' ? 'Efectivo' : 'Tarjeta'}${x.nota ? ' · ' + esc(x.nota) : ''}</span></span>
      <span style="text-align:right"><span class="num" style="font-weight:800">${dinero(x.total)}</span><br><button class="btn-texto" data-recibo="${x.id}">Recibo</button> · <button class="btn-texto" data-anular="${x.id}">Anular</button></span></li>`).join('')}</ul>
      <p class="ayuda">Anular una venta la borra y regresa las piezas al inventario.</p>` : '<p class="vacio">Sin ventas en este periodo.</p>'}`;
  c.querySelectorAll('[data-periodo]').forEach((b) => (b.onclick = () => { sessionStorage.setItem('machin_periodo', b.dataset.periodo); recargarVista(); }));
  c.querySelectorAll('[data-recibo]').forEach((b) => (b.onclick = () => modalRecibo(lista.find((x) => x.id === b.dataset.recibo))));
  c.querySelectorAll('[data-anular]').forEach((b) => (b.onclick = async () => {
    if (!confirm('¿Anular esta venta? Se borrará y las piezas regresan al inventario.')) return;
    const { error } = await sb.from('ventas').delete().eq('id', b.dataset.anular);
    if (error) return aviso(errorTexto(error), true);
    aviso('Venta anulada'); recargarVista();
  }));
  c.querySelector('#exportar').onclick = () => exportarExcel('MACHIN ventas', {
    Ventas: lista.flatMap((x) => x.venta_items.map((i) => ({
      Fecha: new Date(x.fecha).toLocaleString('es-MX'), 'Evento o canal': x.canal || 'Sin canal', Vendio: x.vendedor?.nombre || '',
      Metodo: x.metodo, Producto: i.variante?.producto?.nombre, Variante: i.variante?.etiqueta, Cantidad: i.cantidad,
      'Precio unitario': +i.precio_unitario, Subtotal: i.cantidad * i.precio_unitario,
      ...(puede('ver_costos') ? { 'Costo unitario': costos.get(i.variante_id) ?? null } : {}),
    }))),
  }).catch((e) => aviso(errorTexto(e), true));
}

async function dineroCortes(c) {
  const ventas = await todas(() => sb.from('ventas').select('id, fecha, canal, metodo, total, vendedor:perfiles(nombre), venta_items(cantidad, variante_id, variante:variantes(etiqueta, producto:productos(nombre)))').order('fecha', { ascending: false }));
  let costos = new Map();
  if (puede('ver_costos')) { const { data } = await sb.from('costos').select('*'); costos = new Map((data || []).map((x) => [x.variante_id, +x.costo_produccion])); }
  const canales = [...new Set(ventas.map((x) => x.canal || 'Sin canal'))];
  let canal = sessionStorage.getItem('machin_canal_caja');
  if (!canales.includes(canal)) canal = canales[0];
  if (!canal) { c.innerHTML = '<p class="vacio">Todavía no hay ventas. Cuando vendas en un evento, aquí verás su corte de caja.</p>'; return; }
  const lista = ventas.filter((x) => (x.canal || 'Sin canal') === canal);
  const personas = {};
  const prods = {};
  lista.forEach((x) => {
    const p = x.vendedor?.nombre || '—';
    personas[p] ??= { efectivo: 0, tarjeta: 0 };
    personas[p][x.metodo] += +x.total;
    x.venta_items.forEach((i) => { const k = `${i.variante?.producto?.nombre} · ${i.variante?.etiqueta}`; prods[k] = (prods[k] || 0) + i.cantidad; });
  });
  const tot = Object.values(personas).reduce((a, x) => ({ efectivo: a.efectivo + x.efectivo, tarjeta: a.tarjeta + x.tarjeta }), { efectivo: 0, tarjeta: 0 });
  const ingresos = tot.efectivo + tot.tarjeta;
  const costo = lista.reduce((a, x) => a + x.venta_items.reduce((b, i) => b + (costos.get(i.variante_id) || 0) * i.cantidad, 0), 0);
  const fechas = lista.map((x) => isoDia(x.fecha)).sort();
  c.innerHTML = `
    <label class="campo"><span>Evento o canal</span><select id="canal-caja">${canales.map((x) => `<option ${x === canal ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
    <p class="ayuda">${lista.length} venta(s) · ${fechas.length ? rangoDias(fechas[0], fechas[fechas.length - 1]) : ''}</p>
    <div class="estado-cuenta">
      <div class="fila"><span><b>Efectivo</b><small>Lo que debe haber en la caja</small></span><b class="num">${dinero(tot.efectivo)}</b></div>
      <div class="fila"><span><b>Tarjeta y transferencias</b></span><b class="num">${dinero(tot.tarjeta)}</b></div>
      <div class="fila total"><span><b>Total vendido</b></span><b class="num">${dinero(ingresos)}</b></div>
    </div>
    ${puede('ver_costos') ? `<p class="ayuda">Ganancia estimada del evento: <b>${dinero(ingresos - costo)}</b>.</p>` : ''}
    <h2>Por persona</h2>
    <div class="tabla-wrap"><table>
      <thead><tr><th>Persona</th><th class="der">Efectivo</th><th class="der">Tarjeta</th><th class="der">Total</th></tr></thead>
      <tbody>${Object.entries(personas).map(([p, x]) => `<tr><td>${esc(p)}</td><td class="der num">${dinero(x.efectivo)}</td><td class="der num">${dinero(x.tarjeta)}</td><td class="der num">${dinero(x.efectivo + x.tarjeta)}</td></tr>`).join('')}
      <tr class="fila-total"><td>Total</td><td class="der num">${dinero(tot.efectivo)}</td><td class="der num">${dinero(tot.tarjeta)}</td><td class="der num">${dinero(ingresos)}</td></tr></tbody></table></div>
    <h2>Lo que se vendió</h2>
    <ul class="lista">${Object.entries(prods).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<li><span class="crece">${esc(k)}</span><span class="num" style="font-weight:800">${n}</span></li>`).join('')}</ul>
    <button class="btn papel chico" id="exportar" style="margin-top:14px">Exportar corte a Excel</button>`;
  c.querySelector('#canal-caja').onchange = (e) => { sessionStorage.setItem('machin_canal_caja', e.target.value); recargarVista(); };
  c.querySelector('#exportar').onclick = () => exportarExcel(`MACHIN corte ${canal}`, {
    Corte: Object.entries(personas).map(([p, x]) => ({ Persona: p, Efectivo: x.efectivo, Tarjeta: x.tarjeta, Total: x.efectivo + x.tarjeta })),
    Piezas: Object.entries(prods).map(([k, n]) => ({ Pieza: k, Vendidas: n })),
  }).catch((e) => aviso(errorTexto(e), true));
}

function enlazarCaja(v) {
  v.querySelector('#deposito')?.addEventListener('click', () => abrirModal('Depósito', 'Efectivo → tarjeta', `
    <form id="f"><p class="ayuda">Cuando depositas efectivo en la cuenta. No es venta ni gasto: solo mueve el dinero de una caja a otra.</p>
    <label class="campo"><span>Monto depositado</span><input type="number" name="monto" min="0.5" step="0.5" required inputmode="decimal"></label>
    <label class="campo"><span>Fecha</span><input type="date" name="fecha" value="${hoyISO()}" required></label>
    <label class="campo"><span>Nota (opcional)</span><input type="text" name="nota"></label>
    <button class="btn azul bloque">Registrar depósito</button></form>`, (m) => {
    m.querySelector('#f').onsubmit = async (ev) => {
      ev.preventDefault(); const f = ev.target; const monto = parseFloat(f.monto.value);
      const { error } = await sb.from('caja_movimientos').insert({ tipo: 'deposito', efectivo: -monto, tarjeta: monto, nota: f.nota.value || null, fecha: new Date(f.fecha.value + 'T12:00').toISOString() });
      if (error) return aviso(errorTexto(error), true);
      cerrarModal(); aviso('Depósito registrado ✓'); recargarVista();
    };
  }));
  v.querySelector('#mov-caja')?.addEventListener('click', () => abrirModal('Saldo inicial o ajuste', 'Caja', `
    <form id="f"><p class="ayuda"><b>Saldo inicial:</b> lo que había en efectivo y en la cuenta el día que empiezas a usar la app. Después, cada venta y cada gasto se suman o restan solos.<br><b>Ajuste:</b> para cuadrar con el banco (puede ser negativo).</p>
    <label class="campo"><span>Tipo</span><select name="tipo"><option value="saldo_inicial">Saldo inicial</option><option value="ajuste">Ajuste</option><option value="retiro">Retiro</option></select></label>
    <div class="dos-col"><label class="campo"><span>Efectivo</span><input type="number" name="efectivo" step="0.5" value="0" inputmode="decimal"></label>
    <label class="campo"><span>Tarjeta</span><input type="number" name="tarjeta" step="0.5" value="0" inputmode="decimal"></label></div>
    <label class="campo"><span>Fecha</span><input type="date" name="fecha" value="${hoyISO()}" required></label>
    <label class="campo"><span>Nota (opcional)</span><input type="text" name="nota"></label>
    <button class="btn rojo bloque">Guardar</button></form>`, (m) => {
    m.querySelector('#f').onsubmit = async (ev) => {
      ev.preventDefault(); const f = ev.target;
      let ef = parseFloat(f.efectivo.value) || 0, ta = parseFloat(f.tarjeta.value) || 0;
      if (f.tipo.value === 'retiro') { ef = -Math.abs(ef); ta = -Math.abs(ta); }
      const { error } = await sb.from('caja_movimientos').insert({ tipo: f.tipo.value, efectivo: ef, tarjeta: ta, nota: f.nota.value || null, fecha: new Date(f.fecha.value + 'T12:00').toISOString() });
      if (error) return aviso(errorTexto(error), true);
      cerrarModal(); aviso('Guardado ✓'); recargarVista();
    };
  }));
  v.querySelectorAll('[data-borrar-mov]').forEach((b) => (b.onclick = async () => {
    if (!confirm('¿Borrar este movimiento de caja?')) return;
    const { error } = await sb.from('caja_movimientos').delete().eq('id', b.dataset.borrarMov);
    if (error) return aviso(errorTexto(error), true);
    aviso('Movimiento borrado'); recargarVista();
  }));
}

async function dineroGastos(c) {
  const mes = sessionStorage.getItem('machin_mes_gastos') || hoyISO().slice(0, 7);
  const [gastos, { data: fijos }] = await Promise.all([
    todas(() => sb.from('gastos').select('*').order('fecha', { ascending: false })),
    sb.from('gastos_fijos').select('*').order('dia_pago'),
  ]);
  const meses = [...new Set([...mesesRecientes(3), ...gastos.map((g) => g.fecha.slice(0, 7))])].sort().reverse();
  const lista = mes === 'todo' ? gastos : gastos.filter((g) => g.fecha.startsWith(mes));
  const total = lista.reduce((a, g) => a + +g.monto, 0);
  const porCat = {};
  lista.forEach((g) => (porCat[g.categoria] = (porCat[g.categoria] || 0) + +g.monto));
  const editar = puede('registrar_gastos');
  const fijosActivos = (fijos || []).filter((f) => f.activo);
  const totalFijo = fijosActivos.reduce((a, f) => a + +f.monto, 0);

  c.innerHTML = `
    <div class="acciones" style="margin:4px 0 14px">
      ${editar ? '<button class="btn rojo" id="nuevo">+ Registrar gasto</button>' : ''}
      <button class="btn papel chico" id="exportar">Exportar a Excel</button>
    </div>
    <details class="desplegable" ${fijosActivos.length ? '' : 'open'}>
      <summary>Gastos fijos · ${dinero(totalFijo)} al mes</summary>
      <p class="ayuda">Pagos que se repiten cada mes, como la verificación de Instagram. En Resumen marcas cuándo se pagaron.</p>
      ${(fijos || []).length ? `<ul class="lista">${fijos.map((f) => `<li style="${f.activo ? '' : 'opacity:.55'}"><span class="crece"><b>${esc(f.concepto)}</b>
        <br><span class="sub">Día ${f.dia_pago} de cada mes · ${esc(f.categoria)} · ${f.metodo === 'efectivo' ? 'Efectivo' : 'Tarjeta'}${f.activo ? '' : ' · Pausado'}</span></span>
        <span class="num" style="font-weight:800">${dinero(f.monto)}</span>
        ${editar ? `<button class="btn-texto" data-fijo="${f.id}">Editar</button>` : ''}</li>`).join('')}</ul>` : '<p class="vacio">Sin gastos fijos.</p>'}
      ${editar ? '<button class="btn papel chico" id="nuevo-fijo">+ Gasto fijo</button>' : ''}
    </details>
    <div class="filtros" style="margin-top:16px">${[...meses, 'todo'].map((m) => `<button data-mes="${m}" class="${m === mes ? 'activo' : ''}">${m === 'todo' ? 'Todo' : mesCorto(m)}</button>`).join('')}</div>
    <div class="rejilla">
      <div class="tarjeta negra"><div class="etiqueta-cifra">Total del periodo</div><div class="cifra num">${dinero(total)}</div><div>${lista.length} gasto(s)</div></div>
      ${Object.keys(porCat).length ? `<div class="tarjeta"><div class="etiqueta-cifra">Por categoría</div>
        ${Object.entries(porCat).sort((a, b) => b[1] - a[1]).map(([k, m]) => `<div style="display:flex;justify-content:space-between;gap:8px"><span>${esc(k)}</span><b class="num">${dinero(m)}</b></div>`).join('')}</div>` : ''}
    </div>
    <h2>Detalle</h2>
    ${lista.length ? `<ul class="lista">${lista.map((g) => `<li><span class="crece"><b>${esc(g.concepto)}</b>${g.fijo_id ? ' <span class="sticker chico papel">Fijo</span>' : ''}
      <br><span class="sub">${fechaCorta(g.fecha + 'T12:00')} · ${esc(g.categoria)} · ${g.metodo === 'efectivo' ? 'Efectivo' : 'Tarjeta'}${g.nota ? ' · ' + esc(g.nota) : ''}</span></span>
      <span class="num" style="font-weight:800">${dinero(g.monto)}</span>
      ${editar ? `<button class="btn-texto" data-borrar="${g.id}">Borrar</button>` : ''}</li>`).join('')}</ul>` : '<p class="vacio">Sin gastos en este periodo.</p>'}`;

  c.querySelectorAll('[data-mes]').forEach((b) => (b.onclick = () => { sessionStorage.setItem('machin_mes_gastos', b.dataset.mes); recargarVista(); }));
  c.querySelector('#exportar').onclick = () => exportarExcel('MACHIN gastos', {
    Gastos: lista.map((g) => ({ Fecha: g.fecha, Concepto: g.concepto, Categoria: g.categoria, Monto: +g.monto, Metodo: g.metodo, Fijo: g.fijo_id ? 'Sí' : '', Nota: g.nota || '' })),
    'Gastos fijos': (fijos || []).map((f) => ({ Concepto: f.concepto, Monto: +f.monto, Dia: f.dia_pago, Categoria: f.categoria, Metodo: f.metodo, Activo: f.activo ? 'Sí' : 'No' })),
  }).catch((e) => aviso(errorTexto(e), true));
  c.querySelectorAll('[data-borrar]').forEach((b) => (b.onclick = async () => {
    if (!confirm('¿Borrar este gasto?')) return;
    const { error } = await sb.from('gastos').delete().eq('id', b.dataset.borrar);
    if (error) return aviso(errorTexto(error), true);
    aviso('Gasto borrado'); recargarVista();
  }));
  c.querySelector('#nuevo-fijo')?.addEventListener('click', () => formFijo());
  c.querySelectorAll('[data-fijo]').forEach((b) => (b.onclick = () => formFijo(fijos.find((f) => f.id === b.dataset.fijo))));
  c.querySelector('#nuevo')?.addEventListener('click', () => abrirModal('Registrar gasto', 'Gastos', `
    <form id="f">
      <label class="campo"><span>Concepto</span><input type="text" name="concepto" required placeholder="Ej. Impresión de stickers"></label>
      <div class="dos-col">
        <label class="campo"><span>Monto</span><input type="number" name="monto" min="0" step="0.5" required inputmode="decimal"></label>
        <label class="campo"><span>Fecha</span><input type="date" name="fecha" value="${hoyISO()}" required></label>
      </div>
      <label class="campo"><span>Categoría</span><select name="categoria">${CAT_GASTOS.map((x) => `<option>${x}</option>`).join('')}</select></label>
      <fieldset class="campo"><legend>Se pagó con</legend><div class="opciones">
        <label class="opcion"><input type="radio" name="metodo" value="tarjeta" checked><span>Tarjeta</span></label>
        <label class="opcion"><input type="radio" name="metodo" value="efectivo"><span>Efectivo</span></label></div></fieldset>
      <label class="campo"><span>Nota (opcional)</span><input type="text" name="nota"></label>
      <label class="interruptor"><input type="checkbox" name="fijo"><span>Se repite cada mes (guardarlo también como gasto fijo)</span></label>
      <button class="btn rojo bloque" style="margin-top:12px">Guardar gasto</button>
    </form>`, (m) => {
    m.querySelector('#f').onsubmit = async (ev) => {
      ev.preventDefault(); const f = ev.target;
      const base = { concepto: f.concepto.value.trim(), monto: parseFloat(f.monto.value), categoria: f.categoria.value, metodo: f.metodo.value };
      let fijo_id = null;
      if (f.fijo.checked) {
        const r = await sb.from('gastos_fijos').insert({ ...base, dia_pago: Number(f.fecha.value.slice(8, 10)) }).select('id').single();
        if (r.error) return aviso(errorTexto(r.error), true);
        fijo_id = r.data?.id || null;
      }
      const { error } = await sb.from('gastos').insert({ ...base, fecha: f.fecha.value, nota: f.nota.value.trim() || null, fijo_id });
      if (error) return aviso(errorTexto(error), true);
      cerrarModal(); aviso('Gasto registrado ✓'); recargarVista();
    };
  }));
}

function formFijo(f) {
  const nuevo = !f;
  f ??= { concepto: '', monto: '', dia_pago: 1, categoria: 'Plataformas y suscripciones', metodo: 'tarjeta', activo: true };
  abrirModal(nuevo ? 'Nuevo gasto fijo' : 'Editar gasto fijo', 'Se paga cada mes', `
    <form id="f">
      <label class="campo"><span>Concepto</span><input type="text" name="concepto" required value="${esc(f.concepto)}" placeholder="Ej. Google Drive"></label>
      <div class="dos-col">
        <label class="campo"><span>Monto al mes</span><input type="number" name="monto" min="0" step="0.5" required value="${f.monto}"></label>
        <label class="campo"><span>Día de pago</span><input type="number" name="dia" min="1" max="31" required value="${f.dia_pago}"></label>
      </div>
      <label class="campo"><span>Categoría</span><select name="categoria">${CAT_GASTOS.map((x) => `<option ${f.categoria === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <fieldset class="campo"><legend>Se paga con</legend><div class="opciones">
        <label class="opcion"><input type="radio" name="metodo" value="tarjeta" ${f.metodo === 'tarjeta' ? 'checked' : ''}><span>Tarjeta</span></label>
        <label class="opcion"><input type="radio" name="metodo" value="efectivo" ${f.metodo === 'efectivo' ? 'checked' : ''}><span>Efectivo</span></label></div></fieldset>
      ${nuevo ? '' : `<label class="interruptor"><input type="checkbox" name="activo" ${f.activo ? 'checked' : ''}><span>Activo (desmárcalo si ya no se paga)</span></label>`}
      <div class="acciones" style="margin-top:12px"><button class="btn rojo" type="submit">Guardar</button>${nuevo ? '' : '<button class="btn-texto" type="button" id="borrar">Borrar</button>'}</div>
    </form>`, (m) => {
    const x = m.querySelector('#f');
    m.querySelector('#borrar')?.addEventListener('click', async () => {
      if (!confirm('¿Borrar este gasto fijo? Los pagos que ya registraste se quedan.')) return;
      const { error } = await sb.from('gastos_fijos').delete().eq('id', f.id);
      if (error) return aviso(errorTexto(error), true);
      cerrarModal(); recargarVista();
    });
    x.onsubmit = async (ev) => {
      ev.preventDefault();
      const datos = { concepto: x.concepto.value.trim(), monto: parseFloat(x.monto.value), dia_pago: Number(x.dia.value), categoria: x.categoria.value, metodo: x.metodo.value, activo: nuevo ? true : x.activo.checked };
      const r = nuevo ? await sb.from('gastos_fijos').insert(datos) : await sb.from('gastos_fijos').update(datos).eq('id', f.id);
      if (r.error) return aviso(errorTexto(r.error), true);
      cerrarModal(); aviso('Gasto fijo guardado ✓'); recargarVista();
    };
  });
}

// =====================================================================
//  EQUIPO (aprobar, roles, permisos, desactivar) · solo directora
// =====================================================================
const pideTexto = (p) => {
  if (!p.rol_solicitado) return '';
  if (p.rol_solicitado === 'practicante') return `Practicante · ${PUESTOS[p.puesto_solicitado]?.nombre || 'sin departamento'}`;
  return ROLES[p.rol_solicitado] || p.rol_solicitado;
};

async function vistaEquipo(v) {
  const { data, error } = await sb.from('perfiles').select('*').order('nombre');
  if (error) throw error;
  const grupos = {
    pendiente: data.filter((p) => p.estado === 'pendiente'),
    activo: data.filter((p) => p.estado === 'activo'),
    desactivado: data.filter((p) => p.estado === 'desactivado'),
  };
  const fila = (p) => {
    const pendiente = p.estado === 'pendiente';
    return `<li>${avatarHTML(p)}<span class="crece"><b>${esc(p.nombre || p.email)}</b>${p.id === E.sesion.user.id ? ' <span class="ayuda">(tú)</span>' : ''}
      <br><span class="sub">${pendiente ? (p.rol_solicitado ? 'Pide: ' + esc(pideTexto(p)) : 'Aún no elige su papel') : esc(puestoDe(p))}${!pendiente && p.tipos?.length ? ' · ' + p.tipos.map((t) => TIPOS[t]).join(', ') : ''}${p.instagram ? ' · ' + esc(p.instagram) : ''}</span>
      ${pendiente && !p.perfil_completo ? '<br><span class="sub">Aún no completa su perfil</span>' : ''}</span>
      <button class="btn ${pendiente ? 'rojo' : 'papel'} chico" data-editar="${p.id}">${pendiente ? 'Revisar' : 'Editar'}</button></li>`;
  };
  v.innerHTML = `
    <p class="kicker">Personas en MACHIN</p><h1>Equipo</h1>
    <p class="entradilla">Comparte el link de la app con quien se integre. Cada persona crea su cuenta, elige su papel y tú lo confirmas aquí. Los practicantes reciben 3 tareas de bienvenida al aprobarlos.</p>
    <div class="acciones"><button class="btn papel chico" id="exportar">Exportar a Excel</button></div>
    <div class="titulo-seccion"><h2>Por aprobar</h2><span class="sticker ${grupos.pendiente.length ? '' : 'papel'} chico">${grupos.pendiente.length}</span></div>
    ${grupos.pendiente.length ? `<ul class="lista">${grupos.pendiente.map(fila).join('')}</ul>` : '<p class="vacio">Nadie esperando aprobación.</p>'}
    <div class="titulo-seccion"><h2>Activos</h2><span class="ayuda">${grupos.activo.length}</span></div>
    <ul class="lista">${grupos.activo.map(fila).join('')}</ul>
    <div class="titulo-seccion"><h2>Quién ve qué</h2></div>
    <div id="accesos"><p class="ayuda">Cargando accesos…</p></div>
    ${grupos.desactivado.length ? `<div class="titulo-seccion"><h2>Desactivados</h2><span class="ayuda">${grupos.desactivado.length}</span></div>
      <ul class="lista" style="opacity:.7">${grupos.desactivado.map(fila).join('')}</ul>` : ''}`;

  v.querySelector('#exportar').onclick = () => exportarExcel('MACHIN equipo', {
    Equipo: data.map((p) => ({ Nombre: p.nombre, Correo: p.email, Instagram: p.instagram || '', Telefono: p.telefono || '',
      Rol: ROLES[p.rol], Puesto: p.puesto_practica ? PUESTOS[p.puesto_practica].nombre : '', Tipos: (p.tipos || []).map((t) => TIPOS[t]).join(', '),
      Estado: p.estado, 'Alta': p.creado_en?.slice(0, 10), 'Aprobado': p.aprobado_en?.slice(0, 10) || '' })),
  }).catch((e) => aviso(errorTexto(e), true));
  v.querySelectorAll('[data-editar]').forEach((b) => (b.onclick = () => modalPersona(data.find((p) => p.id === b.dataset.editar))));
  await pintarQuienVeQue(v.querySelector('#accesos'), data);
}

function modalPersona(p) {
  const soyYo = p.id === E.sesion.user.id;
  const pendiente = p.estado === 'pendiente';
  const rolInicial = pendiente && p.rol_solicitado ? p.rol_solicitado : p.rol;
  const puestoInicial = p.puesto_practica || p.puesto_solicitado || '';
  abrirModal(p.nombre || p.email, pendiente ? 'Revisar perfil' : 'Editar persona', `
    <div style="display:flex;gap:14px;align-items:center;margin-bottom:14px">${avatarHTML(p, 'grande')}
      <div><div>${esc(p.email)}</div><div>${esc(p.instagram || '')}</div><div>${esc(p.telefono || '')}</div></div></div>
    ${p.rol_solicitado ? `<p class="aviso-caja">Pidió entrar como: <b>${esc(pideTexto(p))}</b>${p.tipos?.length ? ` (${p.tipos.map((t) => TIPOS[t]).join(', ')})` : ''}</p>` : ''}
    <form id="f">
      <label class="campo"><span>Rol</span><select name="rol" ${soyYo ? 'disabled' : ''}>
        ${Object.entries(ROL_OPCION).filter(([k]) => k !== 'directora' || p.rol === 'directora').map(([k, t]) => `<option value="${k}" ${rolInicial === k ? 'selected' : ''}>${t}</option>`).join('')}
      </select><small id="ayuda-rol"></small></label>
      <label class="campo" id="campo-puesto"><span>Puesto de prácticas</span><select name="puesto"><option value="">—</option>
        ${Object.entries(PUESTOS).map(([k, x]) => `<option value="${k}" ${puestoInicial === k ? 'selected' : ''}>${x.nombre}</option>`).join('')}</select></label>
      <fieldset class="campo" id="campo-tipos"><legend>Tipo de colaboración</legend><div class="opciones">
        ${Object.entries(TIPOS).map(([k, t]) => `<label class="opcion"><input type="checkbox" name="tipos" value="${k}" ${p.tipos?.includes(k) ? 'checked' : ''}><span>${t}</span></label>`).join('')}
      </div><small>“Staff de stand” puede registrar ventas y ver piezas y precios. Nada más de dinero.</small></fieldset>
      ${p.rol === 'directora' ? '' : `<details class="desplegable"><summary>Accesos extra (también los cambias en la tabla “Quién ve qué”)</summary>
        ${Object.entries(PERMISOS).map(([k, t]) => `<label style="display:flex;gap:10px;align-items:center;padding:4px 0"><input type="checkbox" name="permisos" value="${k}" ${p.permisos_extra?.includes(k) ? 'checked' : ''} style="width:20px;height:20px"> ${t}</label>`).join('')}
      </details>`}
      <div class="acciones" style="margin-top:14px">
        <button class="btn rojo" type="submit" name="accion" value="${p.estado === 'activo' ? 'guardar' : 'aprobar'}">${p.estado === 'activo' ? 'Guardar' : pendiente ? 'Aprobar' : 'Reactivar'}</button>
        ${!soyYo && p.estado !== 'desactivado' ? `<button class="btn papel" type="submit" name="accion" value="desactivar">${pendiente ? 'Rechazar' : 'Desactivar'}</button>` : ''}
      </div>
      ${!soyYo && p.estado === 'activo' ? '<p class="ayuda">Desactivar le quita el acceso al instante y conserva su historial. Recuerda quitarle también el acceso a las carpetas de Drive.</p>' : ''}
    </form>`, (m) => {
    const f = m.querySelector('#f');
    const actualizar = () => {
      m.querySelector('#campo-puesto').classList.toggle('oculto', f.rol.value !== 'practicante');
      m.querySelector('#campo-tipos').classList.toggle('oculto', f.rol.value === 'practicante');
      m.querySelector('#ayuda-rol').textContent = ROL_AYUDA[f.rol.value] || '';
    };
    f.rol.onchange = actualizar; actualizar();
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const accion = ev.submitter?.value || 'guardar';
      if (accion === 'desactivar' && !confirm(`¿Quitarle el acceso a ${p.nombre || p.email}?`)) return;
      if (accion !== 'desactivar' && f.rol.value === 'practicante' && !f.puesto.value) return aviso('Elige el puesto de prácticas.', true);
      const datos = {
        tipos: f.rol.value === 'practicante' ? [] : [...f.querySelectorAll('[name=tipos]:checked')].map((i) => i.value),
        permisos_extra: [...f.querySelectorAll('[name=permisos]:checked')].map((i) => i.value),
      };
      datos.permisos_quitados = (p.permisos_quitados || []).filter((k) => !datos.permisos_extra.includes(k));
      if (!soyYo) {
        datos.rol = f.rol.value;
        datos.puesto_practica = f.rol.value === 'practicante' ? (f.puesto.value || null) : null;
        datos.estado = accion === 'desactivar' ? 'desactivado' : 'activo';
      }
      const { error } = await sb.from('perfiles').update(datos).eq('id', p.id);
      if (error) return aviso(errorTexto(error), true);
      cerrarModal();
      aviso(accion === 'aprobar' ? (datos.rol === 'practicante' ? 'Aprobado ✓ Ya tiene sus 3 tareas de bienvenida' : 'Perfil aprobado ✓') : accion === 'desactivar' ? 'Acceso desactivado' : 'Cambios guardados ✓');
      if (soyYo) await cargarPerfil();
      recargarVista();
    };
  });
}

// =====================================================================
//  MI PERFIL
// =====================================================================
async function vistaPerfil(v) {
  const p = E.perfil;
  const puesto = p.rol === 'practicante' && p.puesto_practica ? PUESTOS[p.puesto_practica] : null;
  const puedo = [...E.permisos].filter((k) => PUEDES[k]);
  v.innerHTML = `<p class="kicker">Tu ficha</p><h1>Perfil</h1>
    <p class="acciones" style="margin:10px 0 18px"><span class="sticker ${puesto?.color || ''}">${esc(puesto ? puesto.nombre : ROLES[p.rol])}</span>
      ${(p.tipos || []).map((t) => `<span class="sticker papel chico">${esc(TIPOS[t])}</span>`).join('')}<span class="ayuda">${esc(p.email || '')}</span></p>
    ${puesto ? programaHTML(p.puesto_practica) : ''}
    <div class="tarjeta" style="margin-top:16px"><p class="kicker">Lo que puedes hacer en la app</p>
      <ul class="puedes">${puedo.length ? puedo.map((k) => `<li>${esc(PUEDES[k])}</li>`).join('') : '<li>Ver tu portada</li>'}</ul>
      <p class="ayuda" style="margin:6px 0 0">${p.rol === 'directora' ? 'Tienes acceso total.' : 'Si necesitas otro acceso, pídeselo a la dirección.'}</p></div>
    <div class="tarjeta" style="max-width:560px;margin-top:16px">${formPerfilHTML(p)}</div>
    <div class="acciones" style="margin-top:22px">
      <button class="btn papel" id="contrasena">Cambiar contraseña</button>
      <button class="btn" id="salir">Cerrar sesión</button>
    </div>`;
  montarFormPerfil(v, recargarVista);
  v.querySelector('#salir').onclick = () => sb.auth.signOut();
  v.querySelector('#contrasena').onclick = () => abrirModal('Cambiar contraseña', 'Tu cuenta', `
    <form id="f"><label class="campo"><span>Contraseña nueva</span><input type="password" name="p" minlength="6" required autocomplete="new-password"></label>
    <button class="btn rojo bloque">Guardar</button></form>`, (m) => {
    m.querySelector('#f').onsubmit = async (ev) => {
      ev.preventDefault();
      const { error } = await sb.auth.updateUser({ password: new FormData(ev.target).get('p') });
      if (error) return aviso(errorTexto(error), true);
      cerrarModal(); aviso('Contraseña actualizada ✓');
    };
  });
}

// =====================================================================
//  COLABORADORES y PROPUESTAS DE EVENTOS
// =====================================================================
const esColaborador = (p) => p.rol === 'colaborador' || (p.tipos || []).some((t) => ['fotografia', 'video', 'redaccion'].includes(t));

async function datosCobertura() {
  const { data, error } = await sb.from('entregables').select('*, evento:eventos(id,nombre,fecha_inicio,fecha_fin,estado)').order('fecha_entrega');
  if (error) throw error;
  return (data || []).filter((x) => x.responsable_id);
}

// Portada: quién trae coberturas y entregas en las próximas 2 semanas
async function portadaCobertura(s) {
  if (!puede('ver_colaboradores')) return;
  const [ents, dir] = await Promise.all([datosCobertura(), directorio()]);
  const limite = sumarDias(hoyISO(), 14);
  const vivos = ents.filter((x) => ['pendiente', 'en_proceso'].includes(x.estado) && ((x.fecha_entrega && x.fecha_entrega <= limite) || (x.evento?.fecha_inicio && x.evento.fecha_inicio <= limite && x.evento.fecha_inicio >= hoyISO())));
  const porPersona = {};
  vivos.forEach((x) => (porPersona[x.responsable_id] ??= []).push(x));
  const personas = Object.entries(porPersona).sort((a, b) => b[1].length - a[1].length);
  s.innerHTML = `<div class="titulo-seccion"><h2>En cobertura</h2><a class="btn-texto" href="#/colaboradores">Colaboradores →</a></div>
    ${personas.length ? `<div class="cobertura">${personas.slice(0, 8).map(([id, xs]) => {
      const p = dir.find((y) => y.id === id) || { nombre: '—' };
      const atrasadas = xs.filter((x) => x.fecha_entrega && x.fecha_entrega < hoyISO()).length;
      return `<div class="persona-cob">${avatarHTML(p)}<div class="crece"><b>${esc(p.nombre)}</b>${atrasadas ? ` <span class="chip rojo">${atrasadas} atrasada(s)</span>` : ''}
        <ul>${xs.slice(0, 3).map((x) => `<li class="clic" data-evento="${x.evento_id}">${esc(ENTREGAS[x.tipo])} · ${esc(x.evento?.nombre || 'Evento')} · ${x.fecha_entrega ? cuandoEntrega(x.fecha_entrega) : 'sin fecha'}</li>`).join('')}
        ${xs.length > 3 ? `<li class="ayuda">y ${xs.length - 3} más</li>` : ''}</ul></div></div>`;
    }).join('')}</div>` : '<p class="vacio">Nadie tiene coberturas ni entregas en las próximas 2 semanas.</p>'}`;
  s.querySelectorAll('[data-evento]').forEach((li) => (li.onclick = () => modalEvento(li.dataset.evento)));
}

async function vistaColaboradores(v) {
  const [ents, dir, rs] = await Promise.all([datosCobertura(), directorio(), sb.from('solicitudes_evento').select('*').order('creado_en', { ascending: false })]);
  if (rs.error) throw rs.error;
  const colaboradores = dir.filter(esColaborador);
  const pendientes = (rs.data || []).filter((x) => x.estado === 'pendiente');
  const hoy = hoyISO();
  v.innerHTML = `
    <p class="kicker">Fotografía · video · redacción</p><h1>Colaboradores</h1>
    <p class="entradilla">Quién cubre qué, sus entregas pendientes y su historial. Asígnalos como responsables al crear un evento en la Agenda.</p>
    <div class="acciones" style="margin:14px 0"><button class="btn papel chico" id="exportar">Exportar a Excel</button></div>
    ${puede('gestionar_eventos') ? `<div class="titulo-seccion"><h2>Eventos propuestos</h2><span class="sticker chico ${pendientes.length ? '' : 'papel'}">${pendientes.length}</span></div><div id="solicitudes"></div>` : ''}
    <div class="titulo-seccion"><h2>El equipo</h2><span class="ayuda">${colaboradores.length}</span></div>
    <div class="rejilla-personas">${colaboradores.map((p) => {
      const suyos = ents.filter((x) => x.responsable_id === p.id);
      const proximos = suyos.filter((x) => ['pendiente', 'en_proceso'].includes(x.estado));
      const atrasadas = proximos.filter((x) => x.fecha_entrega && x.fecha_entrega < hoy).length;
      const cubiertos = new Set(suyos.filter((x) => ['entregado', 'publicado'].includes(x.estado)).map((x) => x.evento_id)).size;
      return `<section class="ficha-colab">
        <div class="producto-cabeza" style="justify-content:flex-start;align-items:center">${avatarHTML(p)}<div class="crece"><h3>${esc(p.nombre)}</h3>
          ${p.instagram ? `<span class="ayuda">${esc(p.instagram)}</span>` : ''}</div></div>
        <p class="acciones" style="margin:6px 0">${p.rol !== 'colaborador' ? `<span class="sticker chico negro">${esc(puestoDe(p))}</span>` : ''}${(p.tipos || []).map((t) => `<span class="sticker chico papel">${esc(TIPOS[t])}</span>`).join('')}</p>
        <div class="mini-cifras"><span><b>${proximos.length}</b> por entregar</span><span class="${atrasadas ? 'cero' : ''}"><b>${atrasadas}</b> atrasada(s)</span><span><b>${cubiertos}</b> cubiertos</span></div>
        ${proximos.length ? `<ul class="lista">${proximos.slice(0, 3).map((x) => `<li class="clic" data-evento="${x.evento_id}"><span class="crece"><b>${esc(x.evento?.nombre || 'Evento')}</b><br><span class="sub">${esc(ENTREGAS[x.tipo])} · ${x.fecha_entrega ? cuandoEntrega(x.fecha_entrega) : 'sin fecha'}</span></span>${chip(x.estado, EST_ENTREGA[x.estado])}</li>`).join('')}</ul>` : '<p class="ayuda">Sin coberturas pendientes.</p>'}
        <button class="btn-texto" data-ficha="${p.id}">Ver historial →</button>
      </section>`;
    }).join('') || '<p class="vacio">Todavía no hay colaboradores aprobados.</p>'}</div>`;
  if (puede('gestionar_eventos')) pintarSolicitudes(v.querySelector('#solicitudes'), pendientes, dir);
  v.querySelectorAll('[data-evento]').forEach((li) => (li.onclick = () => modalEvento(li.dataset.evento)));
  v.querySelectorAll('[data-ficha]').forEach((b) => (b.onclick = () => {
    const p = dir.find((x) => x.id === b.dataset.ficha);
    const suyos = ents.filter((x) => x.responsable_id === p.id).sort((a, c) => String(c.evento?.fecha_inicio).localeCompare(String(a.evento?.fecha_inicio)));
    abrirModal(p.nombre, 'Historial de coberturas', suyos.length ? `<ul class="lista">${suyos.map((x) => `<li class="clic" data-evento="${x.evento_id}"><span class="crece"><b>${esc(x.evento?.nombre || 'Evento')}</b>
      <br><span class="sub">${x.evento?.fecha_inicio ? fechaDia(x.evento.fecha_inicio) + ' · ' : ''}${esc(ENTREGAS[x.tipo])}</span></span>${chip(x.estado, EST_ENTREGA[x.estado])}</li>`).join('')}</ul>`
      : '<p class="vacio">Todavía no tiene coberturas asignadas.</p>', (m) => m.querySelectorAll('[data-evento]').forEach((li) => (li.onclick = () => modalEvento(li.dataset.evento))));
  }));
  v.querySelector('#exportar').onclick = () => exportarExcel('MACHIN colaboradores', {
    Colaboradores: colaboradores.map((p) => ({ Nombre: p.nombre, Instagram: p.instagram || '', Puesto: puestoDe(p), Tipos: (p.tipos || []).map((t) => TIPOS[t]).join(', ') })),
    Coberturas: ents.map((x) => ({ Evento: x.evento?.nombre || '', Fecha: x.evento?.fecha_inicio || '', Responsable: nombreDe(dir, x.responsable_id), Entregable: ENTREGAS[x.tipo], Estado: EST_ENTREGA[x.estado], Entrega: x.fecha_entrega || '' })),
  }).catch((e) => aviso(errorTexto(e), true));
}

function pintarSolicitudes(cont, pendientes, dir) {
  if (!cont) return;
  cont.innerHTML = pendientes.length ? `<ul class="lista">${pendientes.map((x) => `<li style="flex-wrap:wrap"><span class="crece" style="min-width:200px"><b>${esc(x.nombre)}</b>
    <br><span class="sub">${fechaDia(x.fecha)} · ${esc([x.lugar, x.ciudad].filter(Boolean).join(', ') || 'Lugar por confirmar')} · Propone ${esc(nombreDe(dir, x.propuesto_por))}${x.cobertura?.length ? ' · Cubriría: ' + x.cobertura.map((t) => ENTREGAS[t]).join(', ') : ''}</span>
    ${x.notas ? `<br><span class="sub">“${esc(x.notas)}”</span>` : ''}${x.link ? `<br>${enlace(x.link, 'Ver info del evento')}` : ''}</span>
    <span class="acciones"><button class="btn azul chico" data-aceptar="${x.id}">Aceptar</button><button class="btn-texto" data-rechazar="${x.id}">Rechazar</button></span></li>`).join('')}</ul>`
    : '<p class="vacio">No hay eventos propuestos por revisar.</p>';
  cont.querySelectorAll('[data-aceptar]').forEach((b) => (b.onclick = () => {
    const x = pendientes.find((y) => y.id === b.dataset.aceptar);
    formEvento(null, { solicitud: x });
  }));
  cont.querySelectorAll('[data-rechazar]').forEach((b) => (b.onclick = async () => {
    const motivo = prompt('¿Quieres dejarle un motivo? (opcional)', '');
    if (motivo === null) return;
    const { error } = await sb.from('solicitudes_evento').update({ estado: 'rechazada', respuesta: motivo.trim() || null }).eq('id', b.dataset.rechazar);
    if (error) return aviso(errorTexto(error), true);
    aviso('Propuesta rechazada'); recargarVista();
  }));
}

function formPropuesta() {
  abrirModal('Proponer un evento', 'Agenda', `
    <form id="f">
      <p class="ayuda">¿Viste un evento que MACHIN debería cubrir? Propónlo. La dirección lo revisa y, si se acepta, aparece en la Agenda contigo como responsable.</p>
      <label class="campo"><span>Evento</span><input type="text" name="nombre" required placeholder="Ej. Tocada de Los Blenders"></label>
      <div class="dos-col">
        <label class="campo"><span>Fecha</span><input type="date" name="fecha" required min="${hoyISO()}"></label>
        <label class="campo"><span>Ciudad</span><input type="text" name="ciudad" value="Mexicali"></label>
      </div>
      <label class="campo"><span>Lugar</span><input type="text" name="lugar" placeholder="Ej. Foro Dragón"></label>
      <label class="campo"><span>Link con la info (opcional)</span><input type="url" name="link" placeholder="https://instagram.com/…"></label>
      <fieldset class="campo"><legend>¿Qué cubrirías tú?</legend><div class="opciones">${Object.entries(ENTREGAS).map(([k, t]) => `<label class="opcion"><input type="checkbox" name="cob" value="${k}"><span>${t}</span></label>`).join('')}</div></fieldset>
      <label class="campo"><span>¿Por qué vale la pena? (opcional)</span><textarea name="notas" rows="2"></textarea></label>
      <button class="btn rojo bloque">Enviar propuesta</button>
    </form>`, (m) => {
    m.querySelector('#f').onsubmit = async (ev) => {
      ev.preventDefault(); const f = ev.target;
      const { error } = await sb.from('solicitudes_evento').insert({ propuesto_por: E.sesion.user.id, nombre: f.nombre.value.trim(), fecha: f.fecha.value, lugar: f.lugar.value.trim() || null,
        ciudad: f.ciudad.value.trim() || null, link: f.link.value.trim() || null, notas: f.notas.value.trim() || null, cobertura: [...f.querySelectorAll('[name=cob]:checked')].map((i) => i.value) });
      if (error) return aviso(errorTexto(error), true);
      cerrarModal(); aviso('Propuesta enviada ✓ Te avisamos en la Agenda'); recargarVista();
    };
  });
}

// =====================================================================
//  CHAT (grupo de prácticas y mensajes uno a uno)
// =====================================================================
const canalDM = (a, b) => 'dm:' + [a, b].sort().join(':');

async function contarNoLeidos() {
  if (!puede('usar_chat')) return { total: 0, porCanal: {} };
  const uid = E.sesion.user.id;
  const desde = new Date(Date.now() - 30 * 864e5).toISOString();
  const [rm, rl] = await Promise.all([
    sb.from('mensajes').select('canal,autor_id,creado_en').gte('creado_en', desde).order('creado_en', { ascending: false }).limit(500),
    sb.from('chat_lecturas').select('*').eq('perfil_id', uid),
  ]);
  const leido = new Map((rl.data || []).map((x) => [x.canal, x.leido_en]));
  const porCanal = {};
  (rm.data || []).forEach((m) => {
    if (m.autor_id === uid) return;
    if (m.creado_en > (leido.get(m.canal) || '')) porCanal[m.canal] = (porCanal[m.canal] || 0) + 1;
  });
  return { total: Object.values(porCanal).reduce((a, n) => a + n, 0), porCanal };
}

async function marcarLeido(canal) {
  await sb.from('chat_lecturas').upsert({ perfil_id: E.sesion.user.id, canal, leido_en: new Date().toISOString() });
}

async function panelChat(c) {
  const uid = E.sesion.user.id;
  const { data: miembros, error } = await sb.rpc('chat_miembros');
  if (error) throw error;
  const otros = (miembros || []).filter((p) => p.id !== uid);
  E.canal ??= 'grupo';
  let ultimo = '';
  let noLeidos = (await contarNoLeidos()).porCanal;
  const titulo = (canal) => {
    if (canal === 'grupo') return 'Grupo de prácticas';
    const otro = otros.find((p) => canal === canalDM(uid, p.id));
    return otro ? otro.nombre : 'Conversación';
  };
  c.innerHTML = `
    <div class="chat">
      <div class="canales filtros" id="canales"></div>
      <section class="hilo">
        <header><h3 id="titulo-hilo"></h3><span class="ayuda" id="miembros-hilo"></span></header>
        <div class="mensajes" id="msgs" aria-live="polite"></div>
        <form id="enviar" class="redactar">
          <textarea name="texto" rows="1" placeholder="Escribe un mensaje…" aria-label="Mensaje" maxlength="4000"></textarea>
          <button class="btn rojo">Enviar</button>
        </form>
      </section>
    </div>
    <p class="ayuda">Los mensajes llegan solos mientras tienes la app abierta. No llegan notificaciones al celular: para algo urgente, usen WhatsApp.</p>`;
  const pintarCanales = () => {
    const lista = [['grupo', 'Grupo de prácticas'], ...otros.map((p) => [canalDM(uid, p.id), p.nombre])];
    c.querySelector('#canales').innerHTML = lista.map(([k, t]) => `<button data-canal="${k}" class="${E.canal === k ? 'activo' : ''}">${k === 'grupo' ? '# ' : ''}${esc(t)}${noLeidos[k] && E.canal !== k ? ` <span class="globo">${noLeidos[k]}</span>` : ''}</button>`).join('');
    c.querySelectorAll('[data-canal]').forEach((b) => (b.onclick = () => { E.canal = b.dataset.canal; ultimo = ''; cargar(true); }));
  };
  const cargar = async (cambio = false) => {
    if (!c.isConnected) return;
    const canal = E.canal;
    const { data, error: e } = await sb.from('mensajes').select('*').eq('canal', canal).order('creado_en', { ascending: true }).limit(300);
    if (e) { c.querySelector('#msgs').innerHTML = `<p class="error">${esc(errorTexto(e))}</p>`; return; }
    const lista = (data || []).filter((m) => m.canal === canal);
    const firma = lista.length + ':' + (lista[lista.length - 1]?.id || '');
    if (!cambio && firma === ultimo) return;
    ultimo = firma;
    if (cambio) { noLeidos[canal] = 0; }
    c.querySelector('#titulo-hilo').textContent = titulo(canal);
    c.querySelector('#miembros-hilo').textContent = canal === 'grupo' ? `${(miembros || []).length} personas: practicantes y quien los acompaña` : 'Solo ustedes dos';
    const caja = c.querySelector('#msgs');
    let diaPrevio = '';
    caja.innerHTML = lista.length ? lista.map((m) => {
      const d = isoDia(m.creado_en);
      const sep = d !== diaPrevio ? `<p class="dia-chat">${esc(fechaDia(d))}</p>` : '';
      diaPrevio = d;
      const autor = (miembros || []).find((p) => p.id === m.autor_id);
      return `${sep}<div class="burbuja ${m.autor_id === uid ? 'mia' : ''}">
        ${m.autor_id === uid ? '' : `<b>${esc(autor?.nombre || 'Alguien')}</b>`}<p>${esc(m.texto)}</p><span>${hora(m.creado_en)}</span></div>`;
    }).join('') : '<p class="vacio">Todavía no hay mensajes. ¡Escribe el primero!</p>';
    caja.scrollTop = caja.scrollHeight;
    pintarCanales();
    marcarLeido(canal);
  };
  const form = c.querySelector('#enviar');
  const area = form.texto;
  area.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.shiftKey && !matchMedia('(pointer: coarse)').matches) { ev.preventDefault(); form.requestSubmit(); } });
  area.addEventListener('input', () => { area.style.height = 'auto'; area.style.height = Math.min(area.scrollHeight, 140) + 'px'; });
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const texto = area.value.trim(); if (!texto) return;
    area.value = ''; area.style.height = 'auto';
    const { error: e } = await sb.from('mensajes').insert({ canal: E.canal, autor_id: uid, texto });
    if (e) { area.value = texto; return aviso(errorTexto(e), true); }
    cargar();
  };
  pintarCanales();
  await cargar(true);
  // Revisa mensajes nuevos cada 4 segundos mientras el chat está en pantalla
  const reloj = setInterval(async () => {
    if (!c.isConnected) return clearInterval(reloj);
    if (document.hidden) return;
    await cargar();
    const n = await contarNoLeidos();
    noLeidos = n.porCanal; pintarCanales();
  }, 4000);
}

// Globo de mensajes sin leer en el menú
async function avisarNoLeidos() {
  if (!puede('usar_chat')) return;
  try {
    const { total } = await contarNoLeidos();
    const a = app.querySelector('.indice a[href="#/tareas"]');
    if (a && total) a.insertAdjacentHTML('beforeend', ` <span class="globo">${total > 99 ? '99+' : total}</span>`);
  } catch (e) { console.error(e); }
}

// =====================================================================
//  PRÁCTICAS: horas y reportes semanales
// =====================================================================
const lunesDe = (s) => { const d = dia(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return isoDia(d); };
const EST_HORAS = { pendiente: 'Por validar', validada: 'Validada', rechazada: 'Rechazada' };
TONO.validada = 'verde'; TONO.rechazada = 'gris'; TONO.enviado = 'lila'; TONO.revisado = 'verde';

// Lo que la app sabe de la semana de una persona (se muestra junto al reporte)
async function resumenSemana(perfilId, lunes) {
  const fin = sumarDias(lunes, 7);
  const [rt, rh, re] = await Promise.all([
    sb.from('tareas').select('*').eq('asignada_a', perfilId),
    sb.from('horas').select('*').eq('perfil_id', perfilId).gte('fecha', lunes).lt('fecha', fin),
    sb.from('entregables').select('*, evento:eventos(nombre)').eq('responsable_id', perfilId),
  ]);
  const enSemana = (f) => f && isoDia(f) >= lunes && isoDia(f) < fin;
  const tareas = (rt.data || []).filter((t) => t.asignada_a === perfilId);
  const movidas = tareas.filter((t) => enSemana(t.actualizado_en));
  const aprobadas = movidas.filter((t) => t.estado === 'aprobada');
  const enviadas = movidas.filter((t) => t.estado === 'en_revision');
  const horas = (rh.data || []).filter((h) => h.perfil_id === perfilId && h.fecha >= lunes && h.fecha < fin);
  const coberturas = (re.data || []).filter((x) => x.responsable_id === perfilId && enSemana(x.fecha_entrega));
  const pendientes = tareas.filter((t) => t.estado !== 'aprobada' && t.fecha_entrega && t.fecha_entrega < fin);
  return `<div class="resumen-auto">
    <p class="kicker">Lo que registró la app esta semana</p>
    <div class="mini-cifras"><span><b>${horas.reduce((a, h) => a + +h.horas, 0)}</b> horas</span><span><b>${aprobadas.length}</b> tareas aprobadas</span><span><b>${enviadas.length}</b> enviadas a revisión</span><span><b>${coberturas.length}</b> entregas de cobertura</span></div>
    ${movidas.length ? `<ul>${movidas.map((t) => `<li>${esc(t.titulo)} · ${esc(EST_TAREA[t.estado])}</li>`).join('')}</ul>` : ''}
    ${coberturas.length ? `<ul>${coberturas.map((x) => `<li>${esc(ENTREGAS[x.tipo])} · ${esc(x.evento?.nombre || 'Evento')} · ${esc(EST_ENTREGA[x.estado])}</li>`).join('')}</ul>` : ''}
    ${pendientes.length ? `<p class="ayuda" style="margin:6px 0 0">Pendientes con fecha vencida o de esta semana: ${pendientes.map((t) => esc(t.titulo)).join(' · ')}</p>` : ''}
  </div>`;
}

const CAMPOS_REPORTE = [
  ['actividades', '¿Qué hiciste esta semana?'], ['logros', 'Logros o lo que más te gustó'],
  ['dificultades', 'Dificultades o dudas'], ['ideas', 'Ideas y sugerencias para MACHIN'], ['libre', 'Algo más que quieras contar'],
];

async function panelMisPracticas(c) {
  const uid = E.sesion.user.id;
  const [rp, rh, rr] = await Promise.all([
    sb.from('practicas').select('*').eq('perfil_id', uid).maybeSingle(),
    sb.from('horas').select('*').eq('perfil_id', uid).order('fecha', { ascending: false }),
    sb.from('reportes_semanales').select('*').eq('perfil_id', uid).order('semana', { ascending: false }),
  ]);
  const pr = rp.data && rp.data.perfil_id === uid ? rp.data : null;
  const horas = (rh.data || []).filter((h) => h.perfil_id === uid);
  const reportes = (rr.data || []).filter((r) => r.perfil_id === uid);
  const validadas = horas.filter((h) => h.estado === 'validada').reduce((a, h) => a + +h.horas, 0);
  const porValidar = horas.filter((h) => h.estado === 'pendiente').reduce((a, h) => a + +h.horas, 0);
  const req = pr?.horas_requeridas ? +pr.horas_requeridas : null;
  const semanas = Array.from({ length: 4 }, (_, i) => sumarDias(lunesDe(hoyISO()), -7 * i));
  E.semanaRep = semanas.includes(E.semanaRep) ? E.semanaRep : semanas[0];
  const rep = reportes.find((r) => r.semana === E.semanaRep);
  c.innerHTML = `
    <div class="titulo-seccion"><h2>Mis horas</h2>${pr?.inicio ? `<span class="ayuda">${fechaDia(pr.inicio)}${pr.fin ? ' al ' + fechaDia(pr.fin) : ''}</span>` : ''}</div>
    <div class="numeros">
      <div><span class="etiqueta-cifra">Validadas</span><b class="num">${validadas} h</b>${req ? `<small>de ${req} h requeridas</small>` : '<small>Aún no se registran tus horas requeridas</small>'}</div>
      <div><span class="etiqueta-cifra">Por validar</span><b class="num">${porValidar} h</b></div>
      ${req ? `<div><span class="etiqueta-cifra">Te faltan</span><b class="num">${Math.max(0, req - validadas)} h</b></div>` : ''}
    </div>
    ${req ? `<div class="progreso"><i style="width:${Math.min(100, Math.round((validadas / req) * 100))}%"></i></div>` : ''}
    <form id="f-horas" class="fila-form">
      <input type="date" name="fecha" value="${hoyISO()}" max="${hoyISO()}" aria-label="Fecha" required>
      <input type="number" name="horas" min="0.5" max="24" step="0.5" placeholder="Horas" aria-label="Horas" required style="flex:0 1 90px">
      <input type="text" name="actividad" placeholder="¿Qué hiciste?" aria-label="Actividad" required>
      <button class="btn rojo chico">+ Registrar horas</button>
    </form>
    ${horas.length ? `<details class="desplegable"><summary>Mi registro de horas (${horas.length})</summary><ul class="lista">${horas.map((h) => `<li><span class="crece"><b>${esc(h.actividad)}</b><br><span class="sub">${fechaDia(h.fecha)}</span></span>
      <span class="num" style="font-weight:800">${+h.horas} h</span>${chip(h.estado, EST_HORAS[h.estado])}${h.estado === 'pendiente' ? `<button class="btn-texto" data-borrar-h="${h.id}">Borrar</button>` : ''}</li>`).join('')}</ul></details>` : ''}

    <div class="titulo-seccion"><h2>Reporte semanal</h2></div>
    <div class="filtros">${semanas.map((s, i) => {
      const r = reportes.find((x) => x.semana === s);
      return `<button data-semana="${s}" class="${s === E.semanaRep ? 'activo' : ''}">${i === 0 ? 'Esta semana' : 'Sem. ' + fechaDia(s).replace(/^\w+\.?,?\s*/, '')}${r ? ' ✓' : ''}</button>`;
    }).join('')}</div>
    <div id="resumen-auto"><p class="ayuda">Cargando lo de la semana…</p></div>
    ${rep?.estado === 'revisado' ? `<div class="tarjeta"><p class="kicker">Tu reporte · ${chip('revisado', 'Revisado')}</p>
        ${CAMPOS_REPORTE.filter(([k]) => rep[k]).map(([k, t]) => `<p><b>${t}</b><br><span style="white-space:pre-wrap">${esc(rep[k])}</span></p>`).join('')}
        ${rep.comentario ? `<div class="aviso-caja"><b>Comentario de quien te supervisa:</b><br>${esc(rep.comentario)}</div>` : ''}</div>`
      : `<form id="f-rep" class="tarjeta">
        <p class="kicker">Tu reporte ${rep ? '· ' + chip('enviado', 'Enviado, puedes editarlo') : ''}</p>
        ${CAMPOS_REPORTE.map(([k, t]) => `<label class="campo"><span>${t}</span><textarea name="${k}" rows="${k === 'actividades' ? 4 : 2}">${esc(rep?.[k] || '')}</textarea></label>`).join('')}
        <button class="btn rojo bloque">${rep ? 'Guardar cambios' : 'Enviar reporte'}</button></form>`}
    ${reportes.length ? `<details class="desplegable"><summary>Reportes anteriores (${reportes.length})</summary><ul class="lista">${reportes.map((r) => `<li><span class="crece"><b>Semana del ${fechaDia(r.semana)}</b>${r.comentario ? `<br><span class="sub">Comentario: ${esc(r.comentario)}</span>` : ''}</span>${chip(r.estado, r.estado === 'revisado' ? 'Revisado' : 'Enviado')}</li>`).join('')}</ul></details>` : ''}`;

  resumenSemana(uid, E.semanaRep).then((h) => { const x = c.querySelector('#resumen-auto'); if (x) x.innerHTML = h; }).catch(console.error);
  c.querySelectorAll('[data-semana]').forEach((b) => (b.onclick = () => { E.semanaRep = b.dataset.semana; panelMisPracticas(c); }));
  c.querySelector('#f-horas').onsubmit = async (ev) => {
    ev.preventDefault(); const f = ev.target;
    const { error } = await sb.from('horas').insert({ perfil_id: uid, fecha: f.fecha.value, horas: parseFloat(f.horas.value), actividad: f.actividad.value.trim() });
    if (error) return aviso(errorTexto(error), true);
    aviso('Horas registradas ✓ Quedan por validar'); panelMisPracticas(c);
  };
  c.querySelectorAll('[data-borrar-h]').forEach((b) => (b.onclick = async () => {
    if (!confirm('¿Borrar este registro de horas?')) return;
    const { error } = await sb.from('horas').delete().eq('id', b.dataset.borrarH);
    if (error) return aviso(errorTexto(error), true);
    panelMisPracticas(c);
  }));
  c.querySelector('#f-rep')?.addEventListener('submit', async (ev) => {
    ev.preventDefault(); const f = ev.target;
    const datos = Object.fromEntries(CAMPOS_REPORTE.map(([k]) => [k, f[k].value.trim() || null]));
    if (!datos.actividades) return aviso('Cuéntanos al menos qué hiciste esta semana.', true);
    const r = rep ? await sb.from('reportes_semanales').update(datos).eq('id', rep.id)
      : await sb.from('reportes_semanales').insert({ ...datos, perfil_id: uid, semana: E.semanaRep });
    if (r.error) return aviso(errorTexto(r.error), true);
    aviso(rep ? 'Reporte actualizado ✓' : 'Reporte enviado ✓'); panelMisPracticas(c);
  });
}

async function panelPracticasSupervisor(c) {
  const asigna = puede('gestionar_tareas');
  const [dir, rp, rh, rr] = await Promise.all([
    directorio(),
    sb.from('practicas').select('*'),
    sb.from('horas').select('*').order('fecha', { ascending: false }),
    sb.from('reportes_semanales').select('*').order('semana', { ascending: false }),
  ]);
  const practicantes = dir.filter((p) => p.rol === 'practicante');
  const horas = rh.data || [];
  const reportes = rr.data || [];
  const porValidar = horas.filter((h) => h.estado === 'pendiente');
  const sinRevisar = reportes.filter((r) => r.estado === 'enviado');
  c.innerHTML = `
    <div class="acciones" style="margin:4px 0 14px"><button class="btn papel chico" id="exportar">Exportar horas y reportes a Excel</button></div>
    ${porValidar.length || sinRevisar.length ? `<p class="aviso-caja"><b>${porValidar.length}</b> registro(s) de horas por validar · <b>${sinRevisar.length}</b> reporte(s) por revisar.</p>` : ''}
    ${practicantes.length ? practicantes.map((p) => {
      const pr = (rp.data || []).find((x) => x.perfil_id === p.id) || {};
      const suyas = horas.filter((h) => h.perfil_id === p.id);
      const val = suyas.filter((h) => h.estado === 'validada').reduce((a, h) => a + +h.horas, 0);
      const pend = suyas.filter((h) => h.estado === 'pendiente');
      const reps = reportes.filter((r) => r.perfil_id === p.id);
      const req = pr.horas_requeridas ? +pr.horas_requeridas : null;
      return `<section class="practicante">
        <div class="producto-cabeza" style="justify-content:flex-start;align-items:center">${avatarHTML(p)}<div class="crece"><h3>${esc(p.nombre)}</h3>
          <span class="sticker chico ${PUESTOS[p.puesto_practica]?.color || ''}">${esc(PUESTOS[p.puesto_practica]?.nombre || '')}</span></div></div>
        <p style="margin:8px 0 2px"><b class="num">${val} h</b> validadas${req ? ` de <b>${req} h</b>` : ''}${pend.length ? ` · ${pend.reduce((a, h) => a + +h.horas, 0)} h por validar` : ''}</p>
        ${req ? `<div class="progreso"><i style="width:${Math.min(100, Math.round((val / req) * 100))}%"></i></div>` : '<p class="ayuda">Sin horas requeridas registradas.</p>'}
        ${asigna ? `<form class="fila-form" data-practica="${p.id}">
          <input type="number" name="req" min="1" step="1" placeholder="Horas requeridas" value="${req ?? ''}" aria-label="Horas requeridas" style="flex:0 1 150px">
          <input type="date" name="inicio" value="${pr.inicio || ''}" aria-label="Inicio"><input type="date" name="fin" value="${pr.fin || ''}" aria-label="Fin">
          <button class="btn papel chico">Guardar</button></form>` : ''}
        ${pend.length ? `<p class="kicker" style="margin-top:12px">Horas por validar</p><ul class="lista">${pend.map((h) => `<li style="flex-wrap:wrap"><span class="crece"><b>${esc(h.actividad)}</b><br><span class="sub">${fechaDia(h.fecha)} · ${+h.horas} h</span></span>
          ${asigna ? `<span class="acciones"><button class="btn azul chico" data-validar="${h.id}">Validar</button><button class="btn-texto" data-rechazar-h="${h.id}">Rechazar</button></span>` : chip('pendiente', 'Por validar')}</li>`).join('')}</ul>` : ''}
        <p class="kicker" style="margin-top:12px">Reportes semanales</p>
        ${reps.length ? `<ul class="lista">${reps.slice(0, 6).map((r) => `<li class="clic" data-reporte="${r.id}"><span class="crece"><b>Semana del ${fechaDia(r.semana)}</b><br><span class="sub">${esc((r.actividades || '').slice(0, 90))}${(r.actividades || '').length > 90 ? '…' : ''}</span></span>${chip(r.estado, r.estado === 'revisado' ? 'Revisado' : 'Por revisar')}</li>`).join('')}</ul>` : '<p class="ayuda">Todavía no envía reportes.</p>'}
      </section>`;
    }).join('') : '<p class="vacio">Todavía no hay practicantes aprobados.</p>'}`;

  c.querySelectorAll('[data-practica]').forEach((f) => (f.onsubmit = async (ev) => {
    ev.preventDefault();
    const { error } = await sb.from('practicas').upsert({ perfil_id: f.dataset.practica, horas_requeridas: f.req.value ? parseFloat(f.req.value) : null, inicio: f.inicio.value || null, fin: f.fin.value || null });
    if (error) return aviso(errorTexto(error), true);
    aviso('Datos de prácticas guardados ✓'); panelPracticasSupervisor(c);
  }));
  const mover = (estado) => async (b) => {
    const { error } = await sb.from('horas').update({ estado }).eq('id', b.dataset.validar || b.dataset.rechazarH);
    if (error) return aviso(errorTexto(error), true);
    aviso(estado === 'validada' ? 'Horas validadas ✓' : 'Horas rechazadas'); panelPracticasSupervisor(c);
  };
  c.querySelectorAll('[data-validar]').forEach((b) => (b.onclick = () => mover('validada')(b)));
  c.querySelectorAll('[data-rechazar-h]').forEach((b) => (b.onclick = () => mover('rechazada')(b)));
  c.querySelectorAll('[data-reporte]').forEach((li) => (li.onclick = () => modalReporte(reportes.find((r) => r.id === li.dataset.reporte), dir, () => panelPracticasSupervisor(c))));
  c.querySelector('#exportar').onclick = () => exportarExcel('MACHIN practicas', {
    Horas: horas.map((h) => ({ Practicante: nombreDe(dir, h.perfil_id), Fecha: h.fecha, Horas: +h.horas, Actividad: h.actividad, Estado: EST_HORAS[h.estado] })),
    Reportes: reportes.map((r) => ({ Practicante: nombreDe(dir, r.perfil_id), Semana: r.semana, Actividades: r.actividades || '', Logros: r.logros || '', Dificultades: r.dificultades || '', Ideas: r.ideas || '', Otro: r.libre || '', Estado: r.estado, Comentario: r.comentario || '' })),
  }).catch((e) => aviso(errorTexto(e), true));
}

async function modalReporte(r, dir, alGuardar) {
  const asigna = puede('gestionar_tareas');
  const auto = await resumenSemana(r.perfil_id, r.semana);
  abrirModal(`Semana del ${fechaDia(r.semana)}`, nombreDe(dir, r.perfil_id), `
    ${auto}
    <p class="kicker" style="margin-top:14px">Su reporte</p>
    ${CAMPOS_REPORTE.filter(([k]) => r[k]).map(([k, t]) => `<p><b>${t}</b><br><span style="white-space:pre-wrap">${esc(r[k])}</span></p>`).join('') || '<p class="vacio">Reporte vacío.</p>'}
    ${asigna ? `<form id="f"><label class="campo"><span>Tu comentario</span><textarea name="comentario" rows="3">${esc(r.comentario || '')}</textarea></label>
      <button class="btn rojo bloque">${r.estado === 'revisado' ? 'Guardar comentario' : 'Marcar como revisado'}</button></form>`
      : r.comentario ? `<div class="aviso-caja"><b>Comentario:</b> ${esc(r.comentario)}</div>` : ''}`, (m) => {
    m.querySelector('#f')?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const { error } = await sb.from('reportes_semanales').update({ estado: 'revisado', comentario: ev.target.comentario.value.trim() || null }).eq('id', r.id);
      if (error) return aviso(errorTexto(error), true);
      cerrarModal(); aviso('Reporte revisado ✓'); alGuardar?.();
    });
  });
}

// =====================================================================
//  PRACTICANTES: pestañas Tareas · Chat · Prácticas
// =====================================================================
async function vistaTareas(v) {
  const sup = puede('ver_practicantes');
  const esPrac = E.perfil?.rol === 'practicante';
  const tabs = [
    ['tareas', sup ? 'Tareas' : 'Mis tareas', sup || esPrac],
    ['chat', 'Chat', puede('usar_chat')],
    ['practicas', sup ? 'Horas y reportes' : 'Horas y reporte', sup || esPrac],
  ].filter((x) => x[2]);
  let tab = sessionStorage.getItem('machin_tab_prac');
  if (!tabs.some((x) => x[0] === tab)) tab = tabs[0][0];
  v.innerHTML = `
    <p class="kicker">Prácticas profesionales UABC</p><h1>${sup ? 'Practicantes' : 'Mis prácticas'}</h1>
    ${tabs.length > 1 ? `<div class="pestanas-seccion" role="tablist">${tabs.map(([k, t]) => `<button role="tab" data-tab="${k}" class="${k === tab ? 'activo' : ''}">${t}</button>`).join('')}</div>` : ''}
    <div id="panel"><div class="cargando" style="min-height:30vh"><p>Cargando…</p></div></div>`;
  v.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { sessionStorage.setItem('machin_tab_prac', b.dataset.tab); recargarVista(); }));
  if (tab !== 'chat' && puede('usar_chat')) contarNoLeidos().then(({ total }) => { if (total) v.querySelector('[data-tab=chat]')?.insertAdjacentHTML('beforeend', ` <span class="globo">${total}</span>`); }).catch(() => {});
  const panel = v.querySelector('#panel');
  if (tab === 'chat') return panelChat(panel);
  if (tab === 'practicas') return sup ? panelPracticasSupervisor(panel) : panelMisPracticas(panel);
  return panelTareas(panel);
}

// =====================================================================
//  EQUIPO: tabla "Quién ve qué" (prender y apagar accesos)
// =====================================================================
const COLUMNAS_ACCESO = [
  ['Agenda y equipo', [['ver_agenda', 'Agenda'], ['gestionar_eventos', 'Editar agenda'], ['gestionar_redes', 'Redes'], ['ver_colaboradores', 'Colaboradores'], ['ver_practicantes', 'Practicantes'], ['gestionar_tareas', 'Asignar tareas'], ['usar_chat', 'Chat']]],
  ['Merch', [['registrar_ventas', 'Vender'], ['ver_inventario', 'Ver merch'], ['ver_costos', 'Costos'], ['editar_inventario', 'Editar merch']]],
  ['Dinero', [['ver_gastos', 'Gastos'], ['registrar_gastos', 'Registrar gastos'], ['ver_ventas', 'Ventas'], ['ver_saldos', 'Saldos']]],
];

async function pintarQuienVeQue(cont, personas) {
  const { data, error } = await sb.rpc('permisos_equipo');
  if (error) { cont.innerHTML = `<p class="error">${esc(errorTexto(error))}</p>`; return; }
  const efectivos = new Map((data || []).map((x) => [x.id, new Set(x.permisos || [])]));
  const filas = personas.filter((p) => p.estado === 'activo' && p.rol !== 'directora');
  const cols = COLUMNAS_ACCESO.flatMap(([, c]) => c);
  cont.innerHTML = filas.length ? `
    <div class="tabla-wrap accesos"><table>
      <thead><tr><th rowspan="2">Persona</th>${COLUMNAS_ACCESO.map(([g, c]) => `<th colspan="${c.length}" class="grupo">${g}</th>`).join('')}</tr>
        <tr>${cols.map(([, t]) => `<th class="vertical"><span>${t}</span></th>`).join('')}</tr></thead>
      <tbody>${filas.map((p) => `<tr><th scope="row"><b>${esc(p.nombre || p.email)}</b><br><span class="sub">${esc(puestoDe(p))}</span></th>
        ${cols.map(([k, t]) => `<td><input type="checkbox" aria-label="${esc(t)} para ${esc(p.nombre)}" data-persona="${p.id}" data-permiso="${k}" ${efectivos.get(p.id)?.has(k) ? 'checked' : ''}></td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>
    <p class="ayuda">Cada rol trae sus accesos de base. Aquí los prendes o apagas por persona; el cambio aplica al instante. Tú siempre tienes acceso a todo.</p>`
    : '<p class="vacio">Cuando apruebes a alguien, aquí podrás ver y cambiar sus accesos.</p>';
  cont.querySelectorAll('[data-permiso]').forEach((c) => (c.onchange = async () => {
    const p = personas.find((x) => x.id === c.dataset.persona);
    const k = c.dataset.permiso;
    const extra = new Set(p.permisos_extra || []);
    const quitados = new Set(p.permisos_quitados || []);
    if (c.checked) { quitados.delete(k); extra.add(k); } else { extra.delete(k); quitados.add(k); }
    c.disabled = true;
    const { error: e } = await sb.from('perfiles').update({ permisos_extra: [...extra], permisos_quitados: [...quitados] }).eq('id', p.id);
    c.disabled = false;
    if (e) { c.checked = !c.checked; return aviso(errorTexto(e), true); }
    p.permisos_extra = [...extra]; p.permisos_quitados = [...quitados];
    aviso(`${primerNombre(p.nombre)}: ${c.checked ? 'puede' : 'ya no puede'} ${c.closest('table').querySelectorAll('thead tr:last-child th')[[...c.closest('tr').querySelectorAll('td')].indexOf(c.closest('td'))]?.textContent.toLowerCase() || 'esto'} ✓`);
  }));
}
