// Visor de figuras: cualquier gráfico de la app (mástil, acorde, escala, círculo…) y cada página de una
// hoja original se abre en pantalla completa, se recorre con las flechas y se descarga (PNG, SVG o PDF).
// Se engancha solo: observa la página y le agrega el botón a cada figura nueva.
import { toast } from './ui.js';
import { fontCss, pngBlob, save, printPiece, slug } from './export.js';
import { boxOf as pieceBox } from './render.js';

const EXPAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
const DL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14"/></svg>';
const ICO = {
  prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
  out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>',
  in: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};
// propiedades que vienen de las hojas de estilo y hay que llevar al SVG suelto
const PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin',
  'opacity', 'font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'text-anchor', 'dominant-baseline', 'paint-order', 'visibility', 'display'];

// gráficos de la app (viz) y hojas de Información (sheet) dentro de un figure, y páginas de hojas originales
const FIG = 'svg.viz, svg.sheet';
const isFig = (el) => (el.tagName === 'FIGURE' ? !!el.querySelector(FIG) : el.matches('.hj-orig img'));
const svgOf = (fig) => (fig.tagName === 'FIGURE' ? fig.querySelector(FIG) : null);

// ---------------------------------------------------------------- botón en cada figura
const SEL = 'figure, .hj-orig img';
function decorate(root) {
  [...(root.matches?.(SEL) ? [root] : []), ...root.querySelectorAll(SEL)].forEach((el) => {
    if ('vzf' in el.dataset || el.closest('.vz, .focus, #paper') || !isFig(el)) return;
    el.dataset.vzf = '';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'vz-open';
    b.title = 'Ver en grande y descargar';
    b.setAttribute('aria-label', `Ver en pantalla completa${label(el) ? `: ${label(el)}` : ''}`);
    b.innerHTML = EXPAND;
    if (el.tagName === 'IMG') {
      // la imagen no puede tener hijos: se envuelve para ubicar el botón en su esquina
      const w = document.createElement('span');
      w.className = 'vz-img';
      el.replaceWith(w);
      w.append(el, b);
    } else el.append(b);
  });
}
const captionOf = (fig) => {
  if (fig.tagName === 'IMG') return fig.alt || '';
  const c = fig.querySelector('figcaption');
  if (!c) return '';
  const k = c.cloneNode(true);
  k.querySelectorAll('.pl-legend, .vz-open, .pv-hint').forEach((x) => x.remove());
  return k.textContent.replace(/\s+/g, ' ').trim();
};
const label = (fig) => captionOf(fig) || svgOf(fig)?.getAttribute('aria-label') || '';
// título: el encabezado más cercano antes de la figura, dentro de la misma pantalla
function headingOf(fig) {
  const view = fig.closest('.view') || document.body;
  let best = '';
  view.querySelectorAll('h1, h2, h3, h4, .sh-t').forEach((h) => {
    if (!(h.compareDocumentPosition(fig) & Node.DOCUMENT_POSITION_FOLLOWING) || h.closest('figure')) return;
    // sin el número de sección que lleva adelante el título («1Característica…»)
    const parts = [...h.childNodes].map((n) => n.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (parts.length > 1 && /^[\d·]+$/.test(parts[0])) parts.shift();
    best = parts.join(' ');
  });
  return best;
}

// ---------------------------------------------------------------- SVG suelto (igual a como se ve)
function inlineClone(src) {
  const out = src.cloneNode(true);
  const a = [src, ...src.querySelectorAll('*')];
  const b = [out, ...out.querySelectorAll('*')];
  a.forEach((el, i) => {
    const cs = getComputedStyle(el);
    PROPS.forEach((p) => b[i].style.setProperty(p, cs.getPropertyValue(p)));
  });
  ['width', 'height', 'max-width', 'max-height', 'min-width'].forEach((p) => out.style.removeProperty(p));
  out.removeAttribute('class');
  return out;
}
function boxOf(src) {
  const v = src.viewBox?.baseVal;
  if (v && v.width) return { x: v.x, y: v.y, w: v.width, h: v.height };
  const r = src.getBoundingClientRect();
  return { x: 0, y: 0, w: r.width, h: r.height };
}
// Una hoja de Información entera es alta y angosta: en el visor se recorre por partes (cada posición y el mástil),
// como en el modo foco de esa sección. Cada ítem del visor es { fig, part } (part: índice de posición o 'neck').
function expand(fig) {
  const src = svgOf(fig);
  if (!src?.matches('svg.sheet')) return [{ fig }];
  const parts = [...src.querySelectorAll('.pos')].map((g) => Number(g.dataset.i));
  if (src.querySelector('.neck')) parts.push('neck');
  return parts.length ? parts.map((part) => ({ fig, part })) : [{ fig }];
}
const romanOf = (fig, i) => svgOf(fig).querySelector(`.pos[data-i="${i}"] .rom`)?.textContent || '';
const partLabel = (it) => (it.part == null ? '' : it.part === 'neck' ? 'Mástil completo' : `Posición ${it.part + 1}${romanOf(it.fig, it.part) ? ` · traste ${romanOf(it.fig, it.part)}` : ''}`);
// el SVG a mostrar o descargar, con los estilos copiados
// upright: pantalla vertical (celular): las posiciones se paran y el mástil queda vertical, como en Información
function nodeOf(it, { upright = false } = {}) {
  const svg = inlineClone(svgOf(it.fig));
  if (it.part == null) return svg;
  svg.querySelectorAll(it.part === 'neck' ? '.pos' : `.pos:not([data-i="${it.part}"]), .neck`).forEach((g) => g.remove());
  svg.querySelectorAll(':scope > rect, :scope > .title, :scope > .legend, .hit').forEach((e) => e.remove());
  const [x, y, w, h] = pieceBox(it.part);
  const NS = 'http://www.w3.org/2000/svg';
  if (upright && it.part !== 'neck') {
    // la posición girada 90°, con sus números derechos
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', 'rotate(90)');
    g.append(...svg.childNodes);
    svg.append(g);
    g.querySelectorAll('.pos text').forEach((t) => {
      const fs = parseFloat(t.style.fontSize) || 14;
      const tx = Number(t.getAttribute('x'));
      const ty = Number(t.getAttribute('y')) - fs * 0.36;
      t.setAttribute('transform', `rotate(-90 ${tx} ${ty})`);
    });
    svg.setAttribute('viewBox', `${-(y + h) - 8} ${x - 8} ${h + 16} ${w + 16}`);
    return svg;
  }
  if (it.part !== 'neck' || upright) { svg.setAttribute('viewBox', `${x - 8} ${y - 8} ${w + 16} ${h + 16}`); return svg; }
  // el mástil se acuesta para aprovechar la pantalla: cejuela a la izquierda, 1ra cuerda arriba
  // (sus números ya vienen girados para leerse así)
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('transform', 'rotate(-90)');
  g.append(...svg.childNodes);
  svg.append(g);
  svg.setAttribute('viewBox', `${y - 8} ${-(x + w) - 8} ${h + 16} ${w + 16}`);
  return svg;
}
// leyenda de colores de una hoja de Información (tónica, 3ra mayor…), para acompañar a cada parte
function sheetLegend(fig) {
  const lis = [...(svgOf(fig)?.querySelectorAll('.legend .li') || [])];
  return lis.length ? `<p class="pl-legend">${lis.map((li) => `<span><i style="background:${li.querySelector('circle')?.getAttribute('fill') || '#1E1E1E'}"></i>${li.querySelector('.lg')?.textContent || ''}</span>`).join('')}</p>` : '';
}
async function piece(it) {
  const fig = it.fig;
  const svg = nodeOf(it);
  let { x, y, w, h } = boxOf(svg);
  const NS = 'http://www.w3.org/2000/svg';
  const cap = [captionOf(fig), partLabel(it)].filter(Boolean).join(' · ');
  if (cap) {
    // el epígrafe va debajo, como en la página
    const t = document.createElementNS(NS, 'text');
    const fs = Math.max(12, Math.min(18, w / 34));
    Object.entries({ x: x + w / 2, y: y + h + fs * 1.6, 'text-anchor': 'middle', fill: '#5f5a52', 'font-size': fs, 'font-family': 'Inter, system-ui, sans-serif' }).forEach(([k, v]) => t.setAttribute(k, v));
    t.textContent = cap;
    svg.append(t);
    h += fs * 2.3;
  }
  const pad = Math.round(Math.max(w, h) * 0.04);
  x -= pad; y -= pad; w += pad * 2; h += pad * 2;
  svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
  svg.setAttribute('width', w);
  svg.setAttribute('height', h);
  const style = document.createElementNS(NS, 'style');
  style.textContent = await fontCss().catch(() => '');
  const bg = document.createElementNS(NS, 'rect');
  Object.entries({ x, y, width: w, height: h, fill: '#fff' }).forEach(([k, v]) => bg.setAttribute(k, v));
  svg.prepend(style, bg);
  return { text: new XMLSerializer().serializeToString(svg), w, h };
}

// ---------------------------------------------------------------- visor
let vz = null;
let list = [];
let at = 0;
let fz = 1;
let back = null; // foco a devolver al cerrar
let viaHistory = false;

function build() {
  vz = document.createElement('section');
  vz.className = 'focus vz';
  vz.hidden = true;
  vz.tabIndex = -1;
  vz.setAttribute('role', 'dialog');
  vz.setAttribute('aria-modal', 'true');
  vz.setAttribute('aria-labelledby', 'vzTitle');
  vz.innerHTML = `<div class="focus-top">
      <button class="ib" data-vz="prev" aria-label="Anterior (←)">${ICO.prev}</button>
      <div class="focus-title"><b id="vzTitle"></b><span id="vzSub"></span></div>
      <button class="ib" data-vz="next" aria-label="Siguiente (→)">${ICO.next}</button>
      <div class="zoom fz" role="group" aria-label="Tamaño"><button class="ib sm" data-vz="out" aria-label="Achicar (−)">${ICO.out}</button><button class="ib sm" data-vz="in" aria-label="Agrandar (+)">${ICO.in}</button></div>
      <div class="dl-wrap">
        <button class="ib" data-vz="dl" aria-haspopup="menu" aria-expanded="false" aria-label="Descargar" title="Descargar">${DL}</button>
        <div class="dl-menu" role="menu" hidden>
          <button role="menuitem" data-fmt="png">Imagen PNG <small>alta resolución</small></button>
          <button role="menuitem" data-fmt="svg">SVG <small>vectorial, editable</small></button>
          <button role="menuitem" data-fmt="pdf">PDF <small>para imprimir</small></button>
        </div>
      </div>
      <button class="ib close" data-vz="close" aria-label="Cerrar (Esc)">${ICO.close}</button>
    </div>
    <div class="focus-body vz-body"></div>
    <div class="vz-cap" aria-live="polite"></div>`;
  document.body.append(vz);
  vz.addEventListener('click', onClick);
  // deslizar para pasar de figura en el celular
  let sx = null;
  const body = vz.querySelector('.vz-body');
  body.addEventListener('pointerdown', (e) => { sx = fz === 1 && e.pointerType !== 'mouse' ? [e.clientX, e.clientY] : null; });
  body.addEventListener('pointerup', (e) => {
    if (!sx) return;
    const dx = e.clientX - sx[0];
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.clientY - sx[1]) * 1.5) step(dx < 0 ? 1 : -1);
    sx = null;
  });
}

const visible = (el) => el.getClientRects().length > 0;
function open(fig) {
  if (!vz) build();
  const view = fig.closest('.view') || document.body;
  list = [...view.querySelectorAll('[data-vzf]')].filter(visible).flatMap(expand);
  at = Math.max(0, list.findIndex((it) => it.fig === fig));
  if (!list.length) list = expand(fig);
  back = document.activeElement;
  [...document.body.children].forEach((c) => { if (c !== vz && c.id !== 'toast') c.inert = true; });
  document.documentElement.classList.add('vz-on');
  vz.hidden = false;
  history.pushState({ vz: true }, '', location.href);
  show();
  vz.focus({ preventScroll: true });
}
function close(fromHistory = false) {
  if (!vz || vz.hidden) return;
  vz.hidden = true;
  menu(false);
  vz.querySelector('.vz-body').replaceChildren();
  [...document.body.children].forEach((c) => { c.inert = false; });
  document.documentElement.classList.remove('vz-on');
  if (!fromHistory && history.state?.vz) { viaHistory = true; history.back(); }
  back?.focus?.({ preventScroll: true });
}
function step(d) {
  if (list.length < 2) return;
  at = (at + d + list.length) % list.length;
  show();
}
function zoom(z) {
  fz = Math.min(4, Math.max(1, z));
  const body = vz.querySelector('.vz-body');
  body.style.setProperty('--fz', fz);
  body.classList.toggle('zoomed', fz > 1);
}
function show() {
  const it = list[at];
  const fig = it.fig;
  const body = vz.querySelector('.vz-body');
  const src = svgOf(fig);
  let node;
  if (src) node = nodeOf(it, { upright: body.clientHeight > body.clientWidth * 1.1 });
  else {
    node = new Image();
    node.src = fig.currentSrc || fig.src;
    node.alt = fig.alt;
  }
  body.classList.toggle('is-img', !src);
  body.replaceChildren(node);
  body.scrollTo(0, 0);
  zoom(1);
  const cap = captionOf(fig);
  const head = headingOf(fig);
  // los diagramas de acorde dicen más en su descripción («Do7: tónica en 6ta cuerda») que en el epígrafe
  const al = src?.getAttribute('aria-label') || '';
  const title = (cap && al.includes(cap) ? al : cap) || head || 'Figura';
  vz.querySelector('#vzTitle').textContent = title;
  vz.querySelector('#vzSub').textContent = [partLabel(it) || (head !== title && !title.startsWith(head) ? head : ''), list.length > 1 ? `${at + 1} de ${list.length}` : ''].filter(Boolean).join(' · ');
  // la leyenda de colores (si la hay) acompaña a la figura
  const lg = fig.tagName === 'FIGURE' ? fig.querySelector('figcaption .pl-legend') : null;
  vz.querySelector('.vz-cap').innerHTML = it.part != null ? sheetLegend(fig) : lg ? lg.outerHTML : '';
  // sin otras figuras las flechas se ocultan pero guardan su lugar, así el título queda centrado
  vz.querySelectorAll('[data-vz="prev"], [data-vz="next"]').forEach((b) => (b.style.visibility = list.length < 2 ? 'hidden' : ''));
  vz.querySelector('[data-vz="dl"]').setAttribute('aria-haspopup', src ? 'menu' : 'false');
  vz.querySelector('[data-vz="dl"]').setAttribute('aria-label', src ? 'Descargar' : 'Descargar la página');
}
function menu(show) {
  const m = vz.querySelector('.dl-menu');
  m.hidden = !show;
  vz.querySelector('[data-vz="dl"]').setAttribute('aria-expanded', String(show));
  if (show) m.querySelector('button').focus();
}
const fileName = (it) => slug([it.part == null ? headingOf(it.fig) : '', captionOf(it.fig), partLabel(it)].filter(Boolean).join(' ')) || 'figura';

async function download(fmt) {
  const it = list[at];
  const fig = it.fig;
  menu(false);
  try {
    if (!svgOf(fig)) {
      const src = fig.currentSrc || fig.src;
      save(await (await fetch(src)).blob(), decodeURIComponent(src.split('/').pop()));
      return;
    }
    const p = await piece(it);
    if (fmt === 'svg') save(new Blob([p.text], { type: 'image/svg+xml' }), `${fileName(it)}.svg`);
    else if (fmt === 'pdf') printPiece(p);
    else save(await pngBlob(p, Math.min(8, Math.max(2, 2000 / p.w))), `${fileName(it)}.png`);
  } catch {
    toast('No se pudo descargar. Probá de nuevo.');
  }
}

function onClick(e) {
  const f = e.target.closest('[data-fmt]');
  if (f) return download(f.dataset.fmt);
  const b = e.target.closest('[data-vz]');
  if (!b) { if (!e.target.closest('.dl-wrap')) menu(false); return; }
  const a = b.dataset.vz;
  if (a === 'close') close();
  else if (a === 'prev') step(-1);
  else if (a === 'next') step(1);
  else if (a === 'in') zoom(fz + 0.5);
  else if (a === 'out') zoom(fz - 0.5);
  else if (a === 'dl') {
    if (!svgOf(list[at])) download('png');
    else menu(vz.querySelector('.dl-menu').hidden);
  }
}

// ---------------------------------------------------------------- arranque
export function initVisor() {
  decorate(document.body);
  new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) decorate(n); })))
    .observe(document.body, { childList: true, subtree: true });
  document.addEventListener('click', (e) => {
    if (vz && !vz.hidden) return;
    const b = e.target.closest('.vz-open');
    const fig = b ? (b.closest('.vz-img')?.querySelector('img') || b.closest('figure')) : e.target.closest('figure[data-vzf], img[data-vzf]');
    if (!fig || e.target.closest('a, input, select, label') || (!b && e.target.closest('button'))) return;
    e.preventDefault();
    e.stopPropagation();
    open(fig);
  }, true); // en captura: algunas tarjetas (las hojas) cortan la propagación del clic
  // teclado: mientras el visor está abierto, las teclas son suyas
  window.addEventListener('keydown', (e) => {
    if (!vz || vz.hidden) return;
    const k = e.key;
    if (k === 'Tab') return;
    // el resto de la app no escucha el teclado mientras el visor está abierto
    e.stopImmediatePropagation();
    if (k === 'Escape') { if (!vz.querySelector('.dl-menu').hidden) menu(false); else close(); }
    else if (k === 'ArrowLeft') step(-1);
    else if (k === 'ArrowRight') step(1);
    else if (k === '+' || k === '=') zoom(fz + 0.5);
    else if (k === '-') zoom(fz - 0.5);
    else return;
    e.preventDefault();
  }, true);
  // el botón Atrás del navegador cierra el visor sin cambiar de pantalla
  window.addEventListener('popstate', (e) => {
    if (viaHistory) { viaHistory = false; e.stopImmediatePropagation(); return; }
    if (vz && !vz.hidden) { close(true); e.stopImmediatePropagation(); }
  });
}
