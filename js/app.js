/* Galeria de Machado Turismo: viajes -> fotos, visor, seleccion y descarga en ZIP. */
(() => {
'use strict';

const MAX_ZIP = 60;
const $ = id => document.getElementById(id);
const el = {
  viajes: $('viajes'), resumen: $('resumen'), grilla: $('grilla'), vacio: $('vacio'),
  selTodas: $('sel-todas'), barra: $('barra-sel'), selCuenta: $('sel-cuenta'),
  selLimpiar: $('sel-limpiar'), selZip: $('sel-zip'),
  visor: $('visor'), visorImg: $('visor-img'), visorPos: $('visor-pos'),
  visorSel: $('visor-sel'), visorDl: $('visor-dl'),
};

let viajes = [];          // [{slug, nombre, fotos:[{id, m, f}]}]
let actual = 'todas';     // slug del viaje activo
let vista = [];           // fotos mostradas ahora
let pos = 0;              // foto abierta en el visor
const elegidas = new Set();
const porId = new Map();

const fmt = n => n.toLocaleString('es-UY');

async function iniciar() {
  try {
    const r = await fetch('data/fotos.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    viajes = (await r.json()).viajes || [];
  } catch { viajes = []; }

  for (const v of viajes) for (const f of v.fotos) { f.viaje = v.nombre; porId.set(f.id, f); }
  pintarViajes();
  mostrar(actual);
}

function pintarViajes() {
  el.viajes.replaceChildren();
  if (!viajes.length) return;
  const total = viajes.reduce((n, v) => n + v.fotos.length, 0);
  const lista = [{ slug: 'todas', nombre: 'Todas', n: total }, ...viajes.map(v => ({ slug: v.slug, nombre: v.nombre, n: v.fotos.length }))];
  for (const v of lista) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.role = 'tab'; b.dataset.slug = v.slug;
    b.setAttribute('aria-selected', String(v.slug === actual));
    b.append(v.nombre);
    const s = document.createElement('small'); s.textContent = fmt(v.n); b.append(s);
    b.addEventListener('click', () => mostrar(v.slug));
    el.viajes.append(b);
  }
}

function mostrar(slug) {
  actual = slug;
  for (const b of el.viajes.children) b.setAttribute('aria-selected', String(b.dataset.slug === slug));
  vista = slug === 'todas' ? viajes.flatMap(v => v.fotos) : (viajes.find(v => v.slug === slug)?.fotos || []);
  el.grilla.replaceChildren();
  el.vacio.hidden = vista.length > 0;
  if (!vista.length) {
    el.vacio.textContent = 'Las fotos se están subiendo. ¡Volvé en un ratito!';
    el.resumen.textContent = '';
  } else {
    el.resumen.textContent = `${fmt(vista.length)} ${vista.length === 1 ? 'foto' : 'fotos'}`;
  }
  const frag = document.createDocumentFragment();
  vista.forEach((f, i) => frag.append(celda(f, i)));
  el.grilla.append(frag);
  refrescarSel();
}

function celda(f, i) {
  const b = document.createElement('div');
  b.className = 'foto' + (elegidas.has(f.id) ? ' elegida' : '');
  b.dataset.id = f.id; b.tabIndex = 0; b.setAttribute('role', 'button');
  b.setAttribute('aria-label', `Foto ${i + 1}`);
  const img = document.createElement('img');
  img.loading = 'lazy'; img.decoding = 'async'; img.alt = ''; img.src = f.m;
  const t = document.createElement('button');
  t.type = 'button'; t.className = 'tilde'; t.textContent = '✓'; t.setAttribute('aria-label', 'Seleccionar');
  t.addEventListener('click', e => { e.stopPropagation(); alternar(f.id); });
  b.append(img, t);
  b.addEventListener('click', () => abrir(i));
  b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(i); } });
  return b;
}

function alternar(id) {
  elegidas.has(id) ? elegidas.delete(id) : elegidas.add(id);
  const c = el.grilla.querySelector(`[data-id="${CSS.escape(id)}"]`);
  if (c) c.classList.toggle('elegida', elegidas.has(id));
  refrescarSel();
  if (!el.visor.hidden) pintarVisorSel();
}

function refrescarSel() {
  const n = elegidas.size;
  document.body.classList.toggle('hay-sel', n > 0);
  el.barra.hidden = n === 0;
  if (n) {
    el.selCuenta.textContent = `${fmt(n)} ${n === 1 ? 'seleccionada' : 'seleccionadas'}`;
    el.selZip.disabled = n > MAX_ZIP;
    el.selZip.textContent = n > MAX_ZIP ? `Máximo ${MAX_ZIP} por ZIP` : 'Descargar ZIP';
    el.selZip.style.opacity = n > MAX_ZIP ? '.5' : '';
  }
  const todas = vista.length > 0 && vista.every(p => elegidas.has(p.id));
  el.selTodas.hidden = vista.length === 0 || vista.length > MAX_ZIP;
  el.selTodas.textContent = todas ? 'Quitar selección' : `Seleccionar estas ${fmt(vista.length)}`;
}

el.selTodas.addEventListener('click', () => {
  const todas = vista.every(p => elegidas.has(p.id));
  for (const p of vista) todas ? elegidas.delete(p.id) : elegidas.add(p.id);
  for (const c of el.grilla.children) c.classList.toggle('elegida', elegidas.has(c.dataset.id));
  refrescarSel();
});
el.selLimpiar.addEventListener('click', () => {
  elegidas.clear();
  for (const c of el.grilla.children) c.classList.remove('elegida');
  refrescarSel();
});

/* ---- visor ---- */
function abrir(i) { pos = i; el.visor.hidden = false; document.body.style.overflow = 'hidden'; pintarVisor(); }
function cerrar() { el.visor.hidden = true; document.body.style.overflow = ''; el.visorImg.removeAttribute('src'); }
function pintarVisorSel() { el.visorSel.textContent = elegidas.has(vista[pos].id) ? 'Quitar selección' : 'Seleccionar'; }
function pintarVisor() {
  const f = vista[pos];
  el.visorImg.src = f.f;
  el.visorPos.textContent = `${f.viaje} · ${pos + 1} / ${vista.length}`;
  el.visorDl.href = f.f;
  el.visorDl.setAttribute('download', f.f.split('/').pop());
  pintarVisorSel();
  for (const d of [-1, 1]) { const o = vista[pos + d]; if (o) new Image().src = o.f; }   // precarga las vecinas
}
const ir = d => { pos = (pos + d + vista.length) % vista.length; pintarVisor(); };
$('visor-cerrar').addEventListener('click', cerrar);
$('visor-ant').addEventListener('click', () => ir(-1));
$('visor-sig').addEventListener('click', () => ir(1));
el.visorSel.addEventListener('click', () => alternar(vista[pos].id));
document.addEventListener('keydown', e => {
  if (el.visor.hidden) return;
  if (e.key === 'Escape') cerrar();
  else if (e.key === 'ArrowLeft') ir(-1);
  else if (e.key === 'ArrowRight') ir(1);
});
let x0 = null;
el.visor.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
el.visor.addEventListener('touchend', e => {
  if (x0 === null) return;
  const dx = e.changedTouches[0].clientX - x0; x0 = null;
  if (Math.abs(dx) > 50) ir(dx < 0 ? 1 : -1);
});

/* ---- ZIP (se arma en el navegador, js/zip.js) ---- */
let armando = false;
el.selZip.addEventListener('click', async () => {
  if (!elegidas.size || elegidas.size > MAX_ZIP || armando) return;
  armando = true;
  const ids = [...elegidas];
  const textoBoton = el.selZip.textContent;
  el.selZip.disabled = true;
  try {
    const archivos = [];
    const cola = [...ids];
    let hechas = 0;
    const trabajador = async () => {
      while (cola.length) {
        const id = cola.shift();
        try {
          const f = porId.get(id);
          const r = await fetch(f.f);
          if (!r.ok) throw new Error(String(r.status));
          archivos.push({ nombre: f.f.split('/').pop(), datos: new Uint8Array(await r.arrayBuffer()) });
        } catch { /* esa foto se saltea */ }
        el.selZip.textContent = `Preparando ${++hechas}/${ids.length}…`;
      }
    };
    await Promise.all(Array.from({ length: 4 }, trabajador));
    if (!archivos.length) throw new Error('sin fotos');
    archivos.sort((a, b) => a.nombre.localeCompare(b.nombre));
    const url = URL.createObjectURL(crearZip(archivos));
    const a = document.createElement('a');
    a.href = url; a.download = 'Machado-Turismo-fotos.zip';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch {
    el.selCuenta.textContent = 'No se pudo armar el ZIP. Probá de nuevo.';
  } finally {
    armando = false;
    el.selZip.disabled = false;
    el.selZip.textContent = textoBoton;
    if (elegidas.size) refrescarSel();
  }
});

iniciar();
})();
