// =====================================================================
//  MACHIN INTERNO · v1
//  Base (acceso, perfiles, equipo) + Merch (inventario, ventas, caja, gastos)
// =====================================================================
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { CONFIG } from './config.js';

const app = document.getElementById('app');
const modal = document.getElementById('modal');
const modalBody = document.getElementById('modal-body');

// ---------- Textos fijos --------------------------------------------
const ROLES = {
  directora: 'Directora general',
  codirector: 'Codirección',
  coordinador: 'Coordinación de prácticas',
  colaborador: 'Colaborador/a',
  practicante: 'Practicante',
};
const PUESTOS = {
  redaccion: { nombre: 'Reportero/a editorial', color: 'lila' },
  redes: { nombre: 'Gestión de redes', color: 'azul' },
  fotografia: { nombre: 'Fotografía', color: 'rojo' },
  video: { nombre: 'Video', color: 'rojo' },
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
function formPerfilHTML(p) {
  const pendiente = p.estado === 'pendiente';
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
    <fieldset class="campo"><legend>¿Qué haces en MACHIN?</legend>
      ${pendiente ? '' : '<small>Para cambiar esto, pídeselo a la dirección.</small>'}
      <div class="opciones">${Object.entries(TIPOS).map(([k, v]) => `
        <label class="opcion"><input type="checkbox" name="tipos" value="${k}" ${p.tipos?.includes(k) ? 'checked' : ''} ${pendiente ? '' : 'disabled'}><span>${v}</span></label>`).join('')}
      </div>
    </fieldset>
    <p class="error" id="error-perfil"></p>
    <button class="btn rojo bloque" type="submit">Guardar perfil</button>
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
  let foto = null;
  form.foto.onchange = async () => {
    const f = form.foto.files[0]; if (!f) return;
    foto = await reducirFoto(f);
    raiz.querySelector('#vista-foto').innerHTML = `<img class="avatar grande" src="${URL.createObjectURL(foto)}" alt="">`;
  };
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
      if (E.perfil.estado === 'pendiente') datos.tipos = [...form.querySelectorAll('[name=tipos]:checked')].map((i) => i.value);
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
const RUTAS = {
  inicio: { titulo: 'Portada', ver: () => true, pintar: vistaInicio },
  vender: { titulo: 'Vender', ver: () => puede('registrar_ventas'), pintar: vistaVender },
  merch: { titulo: 'Merch', ver: () => puede('ver_inventario'), pintar: vistaMerch },
  caja: { titulo: 'Caja', ver: () => puede('ver_ventas') || puede('ver_saldos'), pintar: vistaCaja },
  gastos: { titulo: 'Gastos', ver: () => puede('ver_gastos'), pintar: vistaGastos },
  equipo: { titulo: 'Equipo', ver: () => puede('gestionar_equipo'), pintar: vistaEquipo },
  perfil: { titulo: 'Perfil', ver: () => true, pintar: vistaPerfil },
};

function enrutar() {
  cerrarModal();
  let ruta = (location.hash.replace(/^#\/?/, '') || 'inicio').split('?')[0];
  if (!RUTAS[ruta] || !RUTAS[ruta].ver()) ruta = 'inicio';
  const p = E.perfil;
  app.innerHTML = `
  <header class="cabecera">
    <div class="cabecera-arriba">
      <a href="#/inicio" aria-label="Portada"><img class="logo" src="logo-horizontal.png" alt="Revista MACHIN"></a>
      <a class="yo" href="#/perfil">${esc(primerNombre(p.nombre))} ${avatarHTML(p)}</a>
    </div>
    <div class="folio"><span>Edición interna</span><span>${esc(fechaLarga())}</span></div>
    <nav class="indice" aria-label="Secciones"><ul>
      ${Object.entries(RUTAS).filter(([k, r]) => r.ver() && k !== 'perfil').map(([k, r]) =>
        `<li><a href="#/${k}" class="${k === ruta ? 'activo' : ''}">${r.titulo}</a></li>`).join('')}
    </ul></nav>
  </header>
  <main class="pagina" id="vista"><div class="cargando" style="min-height:40vh"><p>Cargando…</p></div></main>`;
  app.querySelector('.indice a.activo')?.scrollIntoView({ inline: 'center', block: 'nearest' });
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
//  PORTADA
// =====================================================================
async function vistaInicio(v) {
  const p = E.perfil;
  const rol = p.rol === 'practicante' && p.puesto_practica ? PUESTOS[p.puesto_practica] : null;
  let html = `
    <p class="kicker">N.º 001 · Portada</p>
    <h1>Hola, ${esc(primerNombre(p.nombre))}</h1>
    <p style="margin:12px 0 4px" class="acciones">
      <span class="sticker ${rol ? rol.color : ''}">${esc(rol ? rol.nombre : ROLES[p.rol])}</span>
      ${(p.tipos || []).map((t) => `<span class="sticker papel chico">${esc(TIPOS[t])}</span>`).join('')}
    </p>
    <hr class="regla doble">`;

  if (puede('ver_saldos')) {
    const s = await calcularSaldos();
    html += `<div class="titulo-seccion"><h2>Caja de MACHIN</h2><a class="btn-texto" href="#/caja">Ver caja →</a></div>
      <div class="rejilla">
        <div class="tarjeta"><div class="etiqueta-cifra">Efectivo</div><div class="cifra num">${dinero(s.efectivo)}</div></div>
        <div class="tarjeta azul"><div class="etiqueta-cifra">Tarjeta</div><div class="cifra num">${dinero(s.tarjeta)}</div></div>
        <div class="tarjeta negra"><div class="etiqueta-cifra">Total</div><div class="cifra num">${dinero(s.total)}</div></div>
      </div>`;
  }
  if (puede('ver_ventas')) {
    const { data } = await sb.from('ventas').select('total').gte('fecha', inicioDeHoy().toISOString());
    const total = (data || []).reduce((a, x) => a + +x.total, 0);
    html += `<div class="tarjeta roja" style="margin-top:14px"><div class="etiqueta-cifra">Ventas de hoy</div>
      <div class="cifra num">${dinero(total)}</div><div>${(data || []).length} venta(s)</div></div>`;
  }
  if (puede('registrar_ventas')) {
    html += `<a class="btn rojo bloque" style="margin-top:18px;font-size:28px;min-height:64px" href="#/vender">Registrar una venta →</a>`;
  }
  if (puede('ver_inventario')) {
    const productos = await cargarCatalogo();
    const bajos = productos.filter((x) => x.activo).flatMap((x) => x.variantes.filter((va) => va.activo && va.disponibles <= 2 && x.categoria !== 'postcard').map((va) => ({ ...va, prod: x.nombre })));
    const totalPiezas = productos.reduce((a, x) => a + x.variantes.reduce((b, va) => b + Math.max(0, va.disponibles), 0), 0);
    html += `<div class="titulo-seccion"><h2>Merch en existencia</h2><a class="btn-texto" href="#/merch">Inventario →</a></div>
      <div class="tarjeta"><div class="etiqueta-cifra">Piezas disponibles</div><div class="cifra num">${totalPiezas}</div></div>`;
    if (bajos.length) {
      html += `<p class="kicker" style="margin-top:16px">Agotados o por agotarse (${bajos.length})</p>
        <ul class="lista">${bajos.slice(0, 8).map((b) => `<li><span class="crece">${puntoColor(b.color)}<b>${esc(b.prod)}</b> · ${esc(b.etiqueta)}</span>
        <span class="num ${claseStock(b.disponibles)}">${b.disponibles}</span></li>`).join('')}</ul>
        ${bajos.length > 8 ? `<p class="ayuda">Y ${bajos.length - 8} más en Merch.</p>` : ''}`;
    }
  }

  html += `<div class="titulo-seccion"><h2>En esta edición</h2><span class="ayuda">Lo que viene en la app</span></div>
    <div class="sumario"><ul>
      <li><span>Merch: inventario, ventas, caja y gastos</span><span class="pag">Ya</span></li>
      <li><span>Eventos y coberturas</span><span class="pag">Pronto</span></li>
      <li><span>Practicantes y tareas</span><span class="pag">Pronto</span></li>
      <li><span>Calendario de contenido para redes</span><span class="pag">v2</span></li>
    </ul></div>`;
  v.innerHTML = html;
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
    <p class="kicker">Stand MACHIN</p><h1>Vender</h1>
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
  const productos = await cargarCatalogo();
  const editar = puede('editar_inventario');
  const conCostos = puede('ver_costos');
  const mostrarInactivos = sessionStorage.getItem('machin_inactivos') === '1';
  const cats = ['todo', ...new Set(productos.map((p) => p.categoria))];
  if (!cats.includes(E.filtroMerch)) E.filtroMerch = 'todo';

  const visibles = productos.filter((p) => (E.filtroMerch === 'todo' || p.categoria === E.filtroMerch) && (p.activo || mostrarInactivos));
  const total = productos.reduce((a, p) => a + p.variantes.filter((x) => x.activo).reduce((b, x) => b + Math.max(0, x.disponibles), 0), 0);

  v.innerHTML = `
    <p class="kicker">Merch oficial</p><h1>Inventario</h1>
    <p class="entradilla"><b class="num">${total}</b> piezas disponibles en total.</p>
    <div class="acciones" style="margin-bottom:14px">
      ${editar ? '<button class="btn rojo chico" id="nuevo-producto">+ Producto</button>' : ''}
      <button class="btn papel chico" id="exportar">Exportar a Excel</button>
      ${editar ? `<label class="opcion"><input type="checkbox" id="inactivos" ${mostrarInactivos ? 'checked' : ''}><span style="font-size:15px">Ver inactivos</span></label>` : ''}
    </div>
    <div class="filtros">${cats.map((c) => `<button data-cat="${c}" class="${c === E.filtroMerch ? 'activo' : ''}">${c === 'todo' ? 'Todo' : CATEGORIAS[c]}</button>`).join('')}</div>
    ${visibles.map((p) => {
      const vars = p.variantes.filter((x) => x.activo || mostrarInactivos);
      const suma = vars.filter((x) => x.activo).reduce((a, x) => a + Math.max(0, x.disponibles), 0);
      return `<section class="producto">
        <div class="producto-cabeza">
          <div><span class="sticker chico ${p.categoria === 'sticker' ? 'lila' : p.categoria === 'llavero' ? 'azul' : p.categoria === 'postcard' ? 'negro' : ''}">${CATEGORIAS[p.categoria]}</span>
          <h3 style="margin-top:6px">${esc(p.nombre)} ${p.activo ? '' : '<span class="ayuda">(inactivo)</span>'}</h3>
          <span class="ayuda num">${suma} disponibles</span></div>
          ${editar ? `<div class="acciones">
            <button class="btn chico" data-capturar="${p.id}">Capturar piezas</button>
            <button class="btn papel chico" data-precios="${p.id}">Precios${conCostos ? ' y costos' : ''}</button>
            <button class="btn papel chico" data-variante="${p.id}">+ Variante</button></div>` : ''}
        </div>
        <div class="tabla-wrap"><table>
          <thead><tr><th>Variante</th><th class="der">Disp.</th><th class="der">Precio</th>
          ${conCostos ? '<th class="der">Costo</th><th class="der">Ganancia</th>' : ''}</tr></thead>
          <tbody>${vars.map((x) => `<tr style="${x.activo ? '' : 'opacity:.5'}">
            <td>${puntoColor(x.color)}${esc(x.etiqueta)}</td>
            <td class="der num ${claseStock(x.disponibles)}">${x.disponibles}</td>
            <td class="der num">${dinero(x.precio_venta)}</td>
            ${conCostos ? `<td class="der num">${x.costo == null ? '—' : dinero(x.costo)}</td>
              <td class="der num">${x.costo == null ? '—' : dinero(x.precio_venta - x.costo)}</td>` : ''}
          </tr>`).join('') || `<tr><td colspan="5" class="ayuda">Sin variantes.</td></tr>`}</tbody>
        </table></div></section>`;
    }).join('') || '<p class="vacio">No hay productos en esta categoría.</p>'}
    ${editar ? '<button class="btn-texto" id="historial">Ver historial de movimientos de piezas</button>' : ''}`;

  v.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => { E.filtroMerch = b.dataset.cat; recargarVista(); }));
  v.querySelector('#inactivos')?.addEventListener('change', (e) => { sessionStorage.setItem('machin_inactivos', e.target.checked ? '1' : '0'); recargarVista(); });
  v.querySelector('#exportar').onclick = () => exportarExcel('MACHIN inventario', {
    Inventario: productos.flatMap((p) => p.variantes.map((x) => ({
      Producto: p.nombre, Categoria: CATEGORIAS[p.categoria], Variante: x.etiqueta, Disponibles: x.disponibles,
      'Precio de venta': +x.precio_venta,
      ...(conCostos ? { 'Costo de producción': x.costo, 'Ganancia por pieza': x.costo == null ? null : x.precio_venta - x.costo } : {}),
      Activo: x.activo && p.activo ? 'Sí' : 'No',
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

function modalPrecios(p) {
  const conCostos = puede('ver_costos');
  abrirModal(p.nombre, 'Precios y costos', `
    <p class="ayuda">La ganancia se calcula sola: precio de venta menos costo de producción.</p>
    <ul class="lista">${p.variantes.map((x) => `<li style="flex-wrap:wrap">
      <span class="crece" style="min-width:140px">${puntoColor(x.color)}<b>${esc(x.etiqueta)}</b></span>
      <label class="campo" style="margin:0;width:100px"><span>Precio</span><input type="number" min="0" step="0.5" inputmode="decimal" data-precio="${x.id}" value="${x.precio_venta}"></label>
      ${conCostos ? `<label class="campo" style="margin:0;width:100px"><span>Costo</span><input type="number" min="0" step="0.5" inputmode="decimal" data-costo="${x.id}" value="${x.costo ?? ''}"></label>` : ''}
      <label class="opcion" title="Activo"><input type="checkbox" data-activo="${x.id}" ${x.activo ? 'checked' : ''}><span style="font-size:15px">Activo</span></label>
    </li>`).join('')}</ul>
    <label class="opcion" style="display:inline-block;margin-top:12px"><input type="checkbox" id="prod-activo" ${p.activo ? 'checked' : ''}><span style="font-size:15px">Producto activo</span></label>
    <p class="ayuda">Lo inactivo no aparece en Vender, pero conserva su historial.</p>
    <button class="btn rojo bloque" id="guardar" style="margin-top:12px">Guardar</button>`, (m) => {
    m.querySelector('#guardar').onclick = async (ev) => {
      ev.target.disabled = true;
      try {
        for (const x of p.variantes) {
          const precio = parseFloat(m.querySelector(`[data-precio="${x.id}"]`).value) || 0;
          const activo = m.querySelector(`[data-activo="${x.id}"]`).checked;
          if (precio !== +x.precio_venta || activo !== x.activo) {
            const { error } = await sb.from('variantes').update({ precio_venta: precio, activo }).eq('id', x.id);
            if (error) throw error;
          }
        }
        if (conCostos) {
          const costos = p.variantes.map((x) => ({ x, val: m.querySelector(`[data-costo="${x.id}"]`).value }))
            .filter(({ x, val }) => val !== '' && +val !== x.costo)
            .map(({ x, val }) => ({ variante_id: x.id, costo_produccion: parseFloat(val), actualizado_en: new Date().toISOString() }));
          if (costos.length) { const { error } = await sb.from('costos').upsert(costos); if (error) throw error; }
        }
        const activoProd = m.querySelector('#prod-activo').checked;
        if (activoProd !== p.activo) { const { error } = await sb.from('productos').update({ activo: activoProd }).eq('id', p.id); if (error) throw error; }
        cerrarModal(); aviso('Guardado ✓'); recargarVista();
      } catch (e) { ev.target.disabled = false; aviso(errorTexto(e), true); }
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
  f(400, 58, TIT); ctx.fillStyle = '#111'; ctx.fillText('GRACIAS POR APOYAR A LA PRENSA INDEPENDIENTE', W / 2, y, DER - M);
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

// =====================================================================
//  CAJA (ventas, corte, saldos y depósitos) · solo dirección
// =====================================================================
async function vistaCaja(v) {
  const periodo = sessionStorage.getItem('machin_periodo') || 'mes';
  const desde = (() => {
    const d = inicioDeHoy();
    if (periodo === 'hoy') return d;
    if (periodo === '7') { d.setDate(d.getDate() - 6); return d; }
    if (periodo === 'mes') { d.setDate(1); return d; }
    return null;
  })();

  let html = `<p class="kicker">Solo dirección</p><h1>Caja</h1>`;

  if (puede('ver_saldos')) {
    const s = await calcularSaldos();
    html += `<div class="rejilla" style="margin-top:16px">
        <div class="tarjeta"><div class="etiqueta-cifra">Efectivo</div><div class="cifra num">${dinero(s.efectivo)}</div></div>
        <div class="tarjeta azul"><div class="etiqueta-cifra">Tarjeta</div><div class="cifra num">${dinero(s.tarjeta)}</div></div>
        <div class="tarjeta negra"><div class="etiqueta-cifra">Total</div><div class="cifra num">${dinero(s.total)}</div></div>
      </div>
      <div class="acciones" style="margin-top:14px">
        <button class="btn azul chico" id="deposito">Depósito: efectivo → tarjeta</button>
        <button class="btn papel chico" id="mov-caja">Saldo inicial o ajuste</button>
      </div>`;
  }

  if (!puede('ver_ventas')) { v.innerHTML = html; enlazarCaja(v); return; }

  const ventas = await todas(() => {
    let q = sb.from('ventas').select('id, fecha, canal, metodo, total, nota, vendedor:perfiles(nombre), venta_items(cantidad, precio_unitario, variante_id, variante:variantes(etiqueta, producto:productos(nombre)))').order('fecha', { ascending: false });
    if (desde) q = q.gte('fecha', desde.toISOString());
    return q;
  });
  let costos = new Map();
  if (puede('ver_costos')) {
    const { data } = await sb.from('costos').select('*');
    costos = new Map((data || []).map((c) => [c.variante_id, +c.costo_produccion]));
  }
  const canalSel = sessionStorage.getItem('machin_canal_caja') || '';
  const canales = [...new Set(ventas.map((x) => x.canal || 'Sin canal'))];
  const lista = canalSel ? ventas.filter((x) => (x.canal || 'Sin canal') === canalSel) : ventas;

  const ingresos = lista.reduce((a, x) => a + +x.total, 0);
  const piezas = lista.reduce((a, x) => a + x.venta_items.reduce((b, i) => b + i.cantidad, 0), 0);
  let costoVendido = 0, sinCosto = 0;
  lista.forEach((x) => x.venta_items.forEach((i) => { costos.has(i.variante_id) ? (costoVendido += costos.get(i.variante_id) * i.cantidad) : (sinCosto += i.cantidad); }));

  // Corte: por canal → por persona × método
  const corte = {};
  lista.forEach((x) => {
    const c = x.canal || 'Sin canal'; const p = x.vendedor?.nombre || '—';
    corte[c] ??= {}; corte[c][p] ??= { efectivo: 0, tarjeta: 0 };
    corte[c][p][x.metodo] += +x.total;
  });

  html += `
    <div class="titulo-seccion"><h2>Ventas</h2><button class="btn papel chico" id="exportar">Exportar a Excel</button></div>
    <div class="filtros">${[['hoy', 'Hoy'], ['7', '7 días'], ['mes', 'Este mes'], ['todo', 'Todo']].map(([k, t]) => `<button data-periodo="${k}" class="${k === periodo ? 'activo' : ''}">${t}</button>`).join('')}</div>
    ${canales.length > 1 ? `<label class="campo"><span>Evento o canal</span><select id="canal-caja"><option value="">Todos</option>${canales.map((c) => `<option ${c === canalSel ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>` : ''}
    <div class="rejilla">
      <div class="tarjeta roja"><div class="etiqueta-cifra">Ingresos</div><div class="cifra num">${dinero(ingresos)}</div><div>${lista.length} venta(s) · ${piezas} pieza(s)</div></div>
      ${puede('ver_costos') ? `<div class="tarjeta lila"><div class="etiqueta-cifra">Ganancia estimada</div><div class="cifra num">${dinero(ingresos - costoVendido)}</div>
        <div>${sinCosto ? `${sinCosto} pieza(s) sin costo capturado` : 'Ingresos menos costo de producción'}</div></div>` : ''}
    </div>
    <h2>Corte de caja</h2>
    ${Object.keys(corte).length ? Object.entries(corte).map(([c, personas]) => {
      const tot = Object.values(personas).reduce((a, x) => ({ efectivo: a.efectivo + x.efectivo, tarjeta: a.tarjeta + x.tarjeta }), { efectivo: 0, tarjeta: 0 });
      return `<p class="kicker" style="margin-top:14px">${esc(c)}</p><div class="tabla-wrap"><table>
        <thead><tr><th>Persona</th><th class="der">Efectivo</th><th class="der">Tarjeta</th><th class="der">Total</th></tr></thead>
        <tbody>${Object.entries(personas).map(([p, x]) => `<tr><td>${esc(p)}</td><td class="der num">${dinero(x.efectivo)}</td><td class="der num">${dinero(x.tarjeta)}</td><td class="der num">${dinero(x.efectivo + x.tarjeta)}</td></tr>`).join('')}
        <tr class="fila-total"><td>Total</td><td class="der num">${dinero(tot.efectivo)}</td><td class="der num">${dinero(tot.tarjeta)}</td><td class="der num">${dinero(tot.efectivo + tot.tarjeta)}</td></tr></tbody></table></div>`;
    }).join('') : '<p class="vacio">Sin ventas en este periodo.</p>'}
    <h2>Detalle</h2>
    ${lista.length ? `<ul class="lista">${lista.map((x) => `<li>
      <span class="crece">${x.venta_items.map((i) => `${i.cantidad} × ${esc(i.variante?.producto?.nombre)} · ${esc(i.variante?.etiqueta)}`).join('<br>')}
      <br><span class="sub">${fechaCorta(x.fecha)} ${hora(x.fecha)} · ${esc(x.canal || 'Sin canal')} · ${esc(x.vendedor?.nombre || '—')} · ${x.metodo === 'efectivo' ? 'Efectivo' : 'Tarjeta'}${x.nota ? ' · ' + esc(x.nota) : ''}</span></span>
      <span style="text-align:right"><span class="num" style="font-weight:800">${dinero(x.total)}</span><br><button class="btn-texto" data-recibo="${x.id}">Recibo</button> · <button class="btn-texto" data-anular="${x.id}">Anular</button></span></li>`).join('')}</ul>
      <p class="ayuda">Anular una venta la borra y regresa las piezas al inventario.</p>` : ''}`;

  if (puede('ver_saldos')) {
    const { data: mov } = await sb.from('caja_movimientos').select('*').order('fecha', { ascending: false }).limit(50);
    const nombresMov = { saldo_inicial: 'Saldo inicial', deposito: 'Depósito', retiro: 'Retiro', ajuste: 'Ajuste' };
    html += `<h2>Movimientos de caja</h2>${mov?.length ? `<ul class="lista">${mov.map((x) => `<li><span class="crece"><b>${nombresMov[x.tipo]}</b>
      <br><span class="sub">${fechaCorta(x.fecha)}${x.nota ? ' · ' + esc(x.nota) : ''}</span></span>
      <span class="num" style="text-align:right">Efectivo ${dinero(x.efectivo)}<br>Tarjeta ${dinero(x.tarjeta)}</span>
      <button class="btn-texto" data-borrar-mov="${x.id}">Borrar</button></li>`).join('')}</ul>` : '<p class="vacio">Captura el saldo inicial para que los saldos cuadren con el banco.</p>'}`;
  }

  v.innerHTML = html;
  enlazarCaja(v);
  v.querySelectorAll('[data-periodo]').forEach((b) => (b.onclick = () => { sessionStorage.setItem('machin_periodo', b.dataset.periodo); recargarVista(); }));
  v.querySelector('#canal-caja')?.addEventListener('change', (e) => { sessionStorage.setItem('machin_canal_caja', e.target.value); recargarVista(); });
  v.querySelectorAll('[data-recibo]').forEach((b) => (b.onclick = () => modalRecibo(lista.find((x) => x.id === b.dataset.recibo))));
  v.querySelectorAll('[data-anular]').forEach((b) => (b.onclick = async () => {
    if (!confirm('¿Anular esta venta? Se borrará y las piezas regresan al inventario.')) return;
    const { error } = await sb.from('ventas').delete().eq('id', b.dataset.anular);
    if (error) return aviso(errorTexto(error), true);
    aviso('Venta anulada'); recargarVista();
  }));
  v.querySelector('#exportar').onclick = () => exportarExcel('MACHIN ventas', {
    Ventas: lista.flatMap((x) => x.venta_items.map((i) => ({
      Fecha: new Date(x.fecha).toLocaleString('es-MX'), 'Evento o canal': x.canal || 'Sin canal', Vendio: x.vendedor?.nombre || '',
      Metodo: x.metodo, Producto: i.variante?.producto?.nombre, Variante: i.variante?.etiqueta, Cantidad: i.cantidad,
      'Precio unitario': +i.precio_unitario, Subtotal: i.cantidad * i.precio_unitario,
      ...(puede('ver_costos') ? { 'Costo unitario': costos.get(i.variante_id) ?? null } : {}),
    }))),
    Corte: Object.entries(corte).flatMap(([c, ps]) => Object.entries(ps).map(([p, x]) => ({ 'Evento o canal': c, Persona: p, Efectivo: x.efectivo, Tarjeta: x.tarjeta, Total: x.efectivo + x.tarjeta }))),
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

// =====================================================================
//  GASTOS
// =====================================================================
async function vistaGastos(v) {
  const mes = sessionStorage.getItem('machin_mes_gastos') || hoyISO().slice(0, 7);
  const gastos = await todas(() => sb.from('gastos').select('*').order('fecha', { ascending: false }));
  const meses = [...new Set([hoyISO().slice(0, 7), ...gastos.map((g) => g.fecha.slice(0, 7))])].sort().reverse();
  const lista = mes === 'todo' ? gastos : gastos.filter((g) => g.fecha.startsWith(mes));
  const total = lista.reduce((a, g) => a + +g.monto, 0);
  const porCat = {};
  lista.forEach((g) => (porCat[g.categoria] = (porCat[g.categoria] || 0) + +g.monto));
  const editar = puede('registrar_gastos');
  const nombreMes = (m) => (m === 'todo' ? 'Todo' : new Intl.DateTimeFormat('es-MX', { month: 'short', year: '2-digit' }).format(new Date(m + '-15')));

  v.innerHTML = `
    <p class="kicker">Dinero que sale</p><h1>Gastos</h1>
    <div class="acciones" style="margin:14px 0">
      ${editar ? '<button class="btn rojo" id="nuevo">+ Registrar gasto</button>' : ''}
      <button class="btn papel chico" id="exportar">Exportar a Excel</button>
    </div>
    <div class="filtros">${[...meses, 'todo'].map((m) => `<button data-mes="${m}" class="${m === mes ? 'activo' : ''}">${nombreMes(m)}</button>`).join('')}</div>
    <div class="rejilla">
      <div class="tarjeta negra"><div class="etiqueta-cifra">Total del periodo</div><div class="cifra num">${dinero(total)}</div><div>${lista.length} gasto(s)</div></div>
      ${Object.keys(porCat).length ? `<div class="tarjeta"><div class="etiqueta-cifra">Por categoría</div>
        ${Object.entries(porCat).sort((a, b) => b[1] - a[1]).map(([c, m]) => `<div style="display:flex;justify-content:space-between;gap:8px"><span>${esc(c)}</span><b class="num">${dinero(m)}</b></div>`).join('')}</div>` : ''}
    </div>
    <h2>Detalle</h2>
    ${lista.length ? `<ul class="lista">${lista.map((g) => `<li><span class="crece"><b>${esc(g.concepto)}</b>
      <br><span class="sub">${fechaCorta(g.fecha + 'T12:00')} · ${esc(g.categoria)} · ${g.metodo === 'efectivo' ? 'Efectivo' : 'Tarjeta'}${g.nota ? ' · ' + esc(g.nota) : ''}</span></span>
      <span class="num" style="font-weight:800">${dinero(g.monto)}</span>
      ${editar ? `<button class="btn-texto" data-borrar="${g.id}">Borrar</button>` : ''}</li>`).join('')}</ul>` : '<p class="vacio">Sin gastos en este periodo.</p>'}`;

  v.querySelectorAll('[data-mes]').forEach((b) => (b.onclick = () => { sessionStorage.setItem('machin_mes_gastos', b.dataset.mes); recargarVista(); }));
  v.querySelector('#exportar').onclick = () => exportarExcel('MACHIN gastos', {
    Gastos: lista.map((g) => ({ Fecha: g.fecha, Concepto: g.concepto, Categoria: g.categoria, Monto: +g.monto, Metodo: g.metodo, Nota: g.nota || '' })),
  }).catch((e) => aviso(errorTexto(e), true));
  v.querySelectorAll('[data-borrar]').forEach((b) => (b.onclick = async () => {
    if (!confirm('¿Borrar este gasto?')) return;
    const { error } = await sb.from('gastos').delete().eq('id', b.dataset.borrar);
    if (error) return aviso(errorTexto(error), true);
    aviso('Gasto borrado'); recargarVista();
  }));
  v.querySelector('#nuevo')?.addEventListener('click', () => abrirModal('Registrar gasto', 'Gastos', `
    <form id="f">
      <label class="campo"><span>Concepto</span><input type="text" name="concepto" required placeholder="Ej. Verificación de Instagram"></label>
      <div class="dos-col">
        <label class="campo"><span>Monto</span><input type="number" name="monto" min="0" step="0.5" required inputmode="decimal"></label>
        <label class="campo"><span>Fecha</span><input type="date" name="fecha" value="${hoyISO()}" required></label>
      </div>
      <label class="campo"><span>Categoría</span><select name="categoria">${CAT_GASTOS.map((c) => `<option>${c}</option>`).join('')}</select></label>
      <fieldset class="campo"><legend>Se pagó con</legend><div class="opciones">
        <label class="opcion"><input type="radio" name="metodo" value="tarjeta" checked><span>Tarjeta</span></label>
        <label class="opcion"><input type="radio" name="metodo" value="efectivo"><span>Efectivo</span></label></div></fieldset>
      <label class="campo"><span>Nota (opcional)</span><input type="text" name="nota"></label>
      <button class="btn rojo bloque">Guardar gasto</button>
    </form>`, (m) => {
    m.querySelector('#f').onsubmit = async (ev) => {
      ev.preventDefault(); const f = ev.target;
      const { error } = await sb.from('gastos').insert({ concepto: f.concepto.value.trim(), monto: parseFloat(f.monto.value), fecha: f.fecha.value,
        categoria: f.categoria.value, metodo: f.metodo.value, nota: f.nota.value.trim() || null });
      if (error) return aviso(errorTexto(error), true);
      cerrarModal(); aviso('Gasto registrado ✓'); recargarVista();
    };
  }));
}

// =====================================================================
//  EQUIPO (aprobar, roles, permisos, desactivar) · solo directora
// =====================================================================
async function vistaEquipo(v) {
  const { data, error } = await sb.from('perfiles').select('*').order('nombre');
  if (error) throw error;
  const grupos = {
    pendiente: data.filter((p) => p.estado === 'pendiente'),
    activo: data.filter((p) => p.estado === 'activo'),
    desactivado: data.filter((p) => p.estado === 'desactivado'),
  };
  const fila = (p) => {
    const puesto = p.rol === 'practicante' && p.puesto_practica ? PUESTOS[p.puesto_practica] : null;
    return `<li>${avatarHTML(p)}<span class="crece"><b>${esc(p.nombre || p.email)}</b>${p.id === E.sesion.user.id ? ' <span class="ayuda">(tú)</span>' : ''}
      <br><span class="sub">${esc(puesto ? puesto.nombre : ROLES[p.rol])}${p.tipos?.length ? ' · ' + p.tipos.map((t) => TIPOS[t]).join(', ') : ''}${p.instagram ? ' · ' + esc(p.instagram) : ''}</span>
      ${p.estado === 'pendiente' && !p.perfil_completo ? '<br><span class="sub">Aún no completa su perfil</span>' : ''}</span>
      <button class="btn ${p.estado === 'pendiente' ? 'rojo' : 'papel'} chico" data-editar="${p.id}">${p.estado === 'pendiente' ? 'Revisar' : 'Editar'}</button></li>`;
  };
  v.innerHTML = `
    <p class="kicker">Personas en MACHIN</p><h1>Equipo</h1>
    <p class="entradilla">Comparte el link de la app con quien se integre. Cada persona crea su cuenta y su perfil; tú lo apruebas aquí y eliges su rol.</p>
    <div class="acciones"><button class="btn papel chico" id="exportar">Exportar a Excel</button></div>
    <div class="titulo-seccion"><h2>Por aprobar</h2><span class="sticker ${grupos.pendiente.length ? '' : 'papel'} chico">${grupos.pendiente.length}</span></div>
    ${grupos.pendiente.length ? `<ul class="lista">${grupos.pendiente.map(fila).join('')}</ul>` : '<p class="vacio">Nadie esperando aprobación.</p>'}
    <div class="titulo-seccion"><h2>Activos</h2><span class="ayuda">${grupos.activo.length}</span></div>
    <ul class="lista">${grupos.activo.map(fila).join('')}</ul>
    ${grupos.desactivado.length ? `<div class="titulo-seccion"><h2>Desactivados</h2><span class="ayuda">${grupos.desactivado.length}</span></div>
      <ul class="lista" style="opacity:.7">${grupos.desactivado.map(fila).join('')}</ul>` : ''}`;

  v.querySelector('#exportar').onclick = () => exportarExcel('MACHIN equipo', {
    Equipo: data.map((p) => ({ Nombre: p.nombre, Correo: p.email, Instagram: p.instagram || '', Telefono: p.telefono || '',
      Rol: ROLES[p.rol], Puesto: p.puesto_practica ? PUESTOS[p.puesto_practica].nombre : '', Tipos: (p.tipos || []).map((t) => TIPOS[t]).join(', '),
      Estado: p.estado, 'Alta': p.creado_en?.slice(0, 10), 'Aprobado': p.aprobado_en?.slice(0, 10) || '' })),
  }).catch((e) => aviso(errorTexto(e), true));
  v.querySelectorAll('[data-editar]').forEach((b) => (b.onclick = () => modalPersona(data.find((p) => p.id === b.dataset.editar))));
}

function modalPersona(p) {
  const soyYo = p.id === E.sesion.user.id;
  abrirModal(p.nombre || p.email, p.estado === 'pendiente' ? 'Revisar perfil' : 'Editar persona', `
    <div style="display:flex;gap:14px;align-items:center;margin-bottom:14px">${avatarHTML(p, 'grande')}
      <div><div>${esc(p.email)}</div><div>${esc(p.instagram || '')}</div><div>${esc(p.telefono || '')}</div></div></div>
    <form id="f">
      <label class="campo"><span>Rol</span><select name="rol" ${soyYo ? 'disabled' : ''}>
        ${Object.entries(ROLES).filter(([k]) => k !== 'directora' || p.rol === 'directora').map(([k, t]) => `<option value="${k}" ${p.rol === k ? 'selected' : ''}>${t}</option>`).join('')}
      </select></label>
      <label class="campo" id="campo-puesto"><span>Puesto de prácticas</span><select name="puesto"><option value="">—</option>
        ${Object.entries(PUESTOS).map(([k, x]) => `<option value="${k}" ${p.puesto_practica === k ? 'selected' : ''}>${x.nombre}</option>`).join('')}</select></label>
      <fieldset class="campo"><legend>Tipo de colaboración</legend><div class="opciones">
        ${Object.entries(TIPOS).map(([k, t]) => `<label class="opcion"><input type="checkbox" name="tipos" value="${k}" ${p.tipos?.includes(k) ? 'checked' : ''}><span>${t}</span></label>`).join('')}
      </div><small>“Staff de stand” puede registrar ventas y ver piezas y precios. Nada más de dinero.</small></fieldset>
      ${p.rol === 'directora' ? '' : `<fieldset class="campo"><legend>Accesos extra (apagados por defecto)</legend>
        ${Object.entries(PERMISOS).map(([k, t]) => `<label style="display:flex;gap:10px;align-items:center;padding:4px 0"><input type="checkbox" name="permisos" value="${k}" ${p.permisos_extra?.includes(k) ? 'checked' : ''} style="width:20px;height:20px"> ${t}</label>`).join('')}
      </fieldset>`}
      <div class="acciones" style="margin-top:8px">
        <button class="btn rojo" type="submit" name="accion" value="${p.estado === 'activo' ? 'guardar' : 'aprobar'}">${p.estado === 'activo' ? 'Guardar' : p.estado === 'pendiente' ? 'Aprobar' : 'Reactivar'}</button>
        ${!soyYo && p.estado !== 'desactivado' ? `<button class="btn papel" type="submit" name="accion" value="desactivar">${p.estado === 'pendiente' ? 'Rechazar' : 'Desactivar'}</button>` : ''}
      </div>
      ${!soyYo && p.estado === 'activo' ? '<p class="ayuda">Desactivar le quita el acceso al instante y conserva su historial. Recuerda quitarle también el acceso a las carpetas de Drive.</p>' : ''}
    </form>`, (m) => {
    const f = m.querySelector('#f');
    const togglePuesto = () => m.querySelector('#campo-puesto').classList.toggle('oculto', f.rol.value !== 'practicante');
    f.rol.onchange = togglePuesto; togglePuesto();
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const accion = ev.submitter?.value || 'guardar';
      if (accion === 'desactivar' && !confirm(`¿Quitarle el acceso a ${p.nombre || p.email}?`)) return;
      const datos = {
        tipos: [...f.querySelectorAll('[name=tipos]:checked')].map((i) => i.value),
        permisos_extra: [...f.querySelectorAll('[name=permisos]:checked')].map((i) => i.value),
      };
      if (!soyYo) {
        datos.rol = f.rol.value;
        datos.puesto_practica = f.rol.value === 'practicante' ? (f.puesto.value || null) : null;
        datos.estado = accion === 'desactivar' ? 'desactivado' : 'activo';
      }
      const { error } = await sb.from('perfiles').update(datos).eq('id', p.id);
      if (error) return aviso(errorTexto(error), true);
      cerrarModal();
      aviso(accion === 'aprobar' ? 'Perfil aprobado ✓' : accion === 'desactivar' ? 'Acceso desactivado' : 'Cambios guardados ✓');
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
  v.innerHTML = `<p class="kicker">Tu ficha</p><h1>Perfil</h1>
    <p class="acciones" style="margin:10px 0 18px"><span class="sticker">${esc(ROLES[p.rol])}</span><span class="ayuda">${esc(p.email || '')}</span></p>
    <div class="tarjeta" style="max-width:560px">${formPerfilHTML(p)}</div>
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
