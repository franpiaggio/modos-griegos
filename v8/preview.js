// Enlaces a figuras de otra sección (una escala o un arpegio de Información): al tocarlos, la hoja se ve acá mismo.
// Desde ahí se puede ver en pantalla completa (visor.js) o ir a Información para escucharla y cambiar de tónica.
import { esc, ICON } from './ui.js';
import { icon } from './icons.js';
import { infoSheet, infoHref } from './info-sheet.js';
import { layoutLegend } from './render.js';

const EXPAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
const CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

// Botón que muestra la figura acá. it: { kind: 'escala' | 'arpegio', id, r (tónica 0-11), label }
export const pvButton = (it, cls = 'pl-link') => `<button type="button" class="${cls} pv-btn" data-pv="${it.kind}:${it.r || 0}:${esc(it.id)}" aria-expanded="false">${cls === 'pl-link' ? icon('info') : ''}<span>${esc(it.label)}</span><span class="pv-chev">${CHEV}</span></button>`;
// Lugar donde se abre la figura: va dentro del mismo contenedor .pv que los botones
export const pvPanel = () => '<div class="pv-panel" hidden></div>';

// recorta el aire de la hoja (el papel es más alto que lo dibujado)
function crop(svg) {
  const b = svg.getBBox();
  if (!b.width) return;
  const pad = 14;
  svg.setAttribute('viewBox', `${b.x - pad} ${b.y - pad} ${b.width + pad * 2} ${b.height + pad * 2}`);
}
function close(scope) {
  scope.querySelectorAll('[data-pv][aria-expanded="true"]').forEach((x) => x.setAttribute('aria-expanded', 'false'));
  const panel = scope.querySelector('.pv-panel');
  if (panel) { panel.hidden = true; panel.replaceChildren(); }
}

export function bindPreviews(el) {
  el.addEventListener('click', (e) => {
    const full = e.target.closest('[data-pv-full]');
    if (full) { full.closest('.pv-panel').querySelector('.vz-open')?.click(); return; }
    const b = e.target.closest('[data-pv]');
    if (!b || !el.contains(b)) return;
    e.preventDefault();
    const scope = b.closest('.pv') || el;
    const was = b.getAttribute('aria-expanded') === 'true';
    close(scope);
    if (was) return;
    b.setAttribute('aria-expanded', 'true');
    const [kind, r, id] = b.dataset.pv.split(':');
    // en un arpegio todas las notas van en círculos: así no parecen notas de la escala (Pilar 4, inciso 3)
    const { svg, display } = infoSheet(kind, Number(r), id, { circles: kind === 'arpegio' });
    const panel = scope.querySelector('.pv-panel');
    panel.innerHTML = `<figure class="pv-fig">${svg}<figcaption>${esc(display)}<small class="pv-hint">Tocá la hoja para verla en grande</small></figcaption></figure>
      <div class="pv-act">
        <button type="button" class="plain sm" data-pv-full>${EXPAND}<span>Pantalla completa</span></button>
        <a class="plain sm" href="${infoHref(kind, r, id)}" title="Abre la sección Información con esta ${kind === 'arpegio' ? 'figura' : 'escala'}">${icon('info')}<span>Escuchar y cambiar de tónica</span>${ICON.next}</a>
      </div>`;
    panel.hidden = false;
    const s = panel.querySelector('svg');
    crop(s);
    document.fonts.ready.then(() => { layoutLegend(s); crop(s); });
    const top = panel.getBoundingClientRect().top;
    if (top > innerHeight * 0.75) panel.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
}
