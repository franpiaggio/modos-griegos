// La hoja de Información (una escala o un arpegio en posiciones, con la estética del libro) para una tónica y un
// tipo. La usan la sección Información y las vistas previas de los enlaces a figuras de las otras secciones.
import { build, FAMILIES, PREF, noteName } from './theory.js';
import { sheetSvg } from './render.js';
import { prefs } from './ui.js';

const CHORD_WORD = { mayor: 'mayor', menor: 'menor', dim: 'disminuido', aum: 'aumentado' };
export const chordLabel = (c) => CHORD_WORD[c.id] || c.sym;

function title(kind, meta, rn) {
  if (kind === 'arpegio') return ['Arpegio', `${rn} ${chordLabel(meta)}`];
  if (meta.fam === 'mayor') return ['Modo', meta.name];
  if (meta.fam === 'penta') return meta.name.startsWith('Escala ') ? ['Escala', meta.name.slice(7)] : ['Escala', meta.name];
  const isParent = FAMILIES.find((f) => f.id === meta.fam).parent === meta.id;
  return [isParent ? 'Escala' : 'Modo', meta.name];
}

// Datos y opciones de dibujo de la hoja (kind: 'escala' | 'arpegio', root: 0-11, type: id de escala o acorde)
export function sheetOpts(kind, root, type) {
  const data = build(kind, root, type);
  const meta = data.meta;
  const n = prefs.notation;
  const names = PREF.map((p, pc) => noteName(data.spelled.get(pc) || p, n));
  const rn = noteName(data.root, n);
  const tonicColor = prefs.tonic === 'color' ? meta.color : '#1E1E1E';
  const display = kind === 'escala' ? (meta.name.startsWith('Escala ') ? `${meta.name} de ${rn}` : `${rn} ${meta.name}`) : `${rn} ${chordLabel(meta)}`;
  const opts = {
    positions: data.positions, tonicPc: root, tonicColor, labelMode: prefs.labels, names, label: data.label,
    showNeck: prefs.neck === 'on', title: title(kind, meta, rn), rn, meta, display,
    marks: new Map(data.marks.map((m) => [m.pc, m.color])),
    legend: [{ color: tonicColor, text: `Tónica ${rn}` }, ...data.marks.map((m) => ({ color: m.color, text: m.root ? `${m.text} ${names[m.pc]}` : m.text }))],
  };
  return { data, opts };
}

// extra: opciones de dibujo que se suman (circles: las notas de un arpegio en círculos, en las vistas previas)
export const infoSheet = (kind, root, type, extra = {}) => {
  const { opts } = sheetOpts(kind, root, type);
  return { svg: sheetSvg({ ...opts, ...extra }), display: opts.display };
};
// Abre Información en esa escala o ese arpegio (la sección lee la elección de la dirección al cargar)
export const infoHref = (kind, root, type) => `?k=${kind}&r=${root}&t=${type}#/info`;
